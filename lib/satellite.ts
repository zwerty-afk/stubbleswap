import {fromUrl} from "geotiff";
import proj4 from "proj4";
import {upstream,ProviderError} from "./provider";
import type {Point} from "./domain";

type Asset={href:string;"proj:transform":number[];"raster:bands"?:{scale?:number;offset?:number;nodata?:number}[]};
type Scene={id:string;properties:{datetime:string;"proj:epsg":number;"earthsearch:boa_offset_applied":boolean};assets:Record<string,Asset>};
export async function spectral(point:Point) {
  const url=new URL("https://earth-search.aws.element84.com/v1/search");
  url.search=new URLSearchParams({collections:"sentinel-2-l2a",bbox:[point.lon-.0001,point.lat-.0001,point.lon+.0001,point.lat+.0001].join(","),limit:"4",sortby:"-properties.datetime"}).toString();
  const {features}=await (await upstream(url,{next:{revalidate:1800}})).json() as {features:Scene[]};
  for(const scene of features){
    const zone=scene.properties["proj:epsg"]-32600;
    if(zone<1||zone>60)continue;
    const [x,y]=proj4("EPSG:4326","+proj=utm +zone="+zone+" +datum=WGS84 +units=m",[point.lon,point.lat]);
    async function pixel(name:string){
      const asset=scene.assets[name];
      if(!asset||new URL(asset.href).origin!=="https://sentinel-cogs.s3.us-west-2.amazonaws.com")return null;
      const [dx,,ox,,,oy]=asset["proj:transform"];
      const col=Math.floor((x-ox)/dx),row=Math.floor((oy-y)/dx);
      const signal=AbortSignal.timeout(9000);
      const file=await fromUrl(asset.href,{},signal);
      const img=await file.getImage();
      if(col<0||row<0||col>=img.getWidth()||row>=img.getHeight())return null;
      const samples=await img.readRasters({window:[col,row,col+1,row+1],interleave:true,signal});
      const dn=Number(samples[0]),meta=asset["raster:bands"]?.[0];
      if(dn===(meta?.nodata??0))return null;
      return name==="scl"?dn:dn*(meta?.scale??.0001)+(scene.properties["earthsearch:boa_offset_applied"]?0:meta?.offset??0);
    }
    const quality=await pixel("scl");
    if(quality!==4&&quality!==5)continue;
    const [nir,red,swir]=await Promise.all(["nir","red","swir22"].map(pixel));
    if(nir===null||red===null||swir===null||nir+red<=0||nir+swir<=0)continue;
    return {date:scene.properties.datetime,scene:scene.id,ndvi:(nir-red)/(nir+red),nbr:(nir-swir)/(nir+swir)};
  }
  throw new ProviderError("No clear land pixel in the latest four acquisitions.",404);
}
