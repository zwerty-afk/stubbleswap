import geometries from "./india-boundary.json";
type Polygon = number[][][];

function inRing(x:number,y:number,ring:number[][]) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [xi,yi]=ring[i],[xj,yj]=ring[j];
    if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) inside=!inside;
  }
  return inside;
}
const polygons=geometries.flatMap(g=>g.type==="Polygon"?[g.coordinates as unknown as Polygon]:g.coordinates as unknown as Polygon[]);
export function inIndia(lon:number,lat:number) {
  return polygons.some(([outer,...holes])=>inRing(lon,lat,outer)&&!holes.some(ring=>inRing(lon,lat,ring)));
}
