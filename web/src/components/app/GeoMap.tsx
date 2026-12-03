import {useEffect,useRef,useState} from "react";
import type * as Leaflet from "leaflet";
import boundary from "../../../../lib/india-boundary.json";
import {formatTime as stamp} from "@/lib/stubbleswap/live";
import "leaflet/dist/leaflet.css";
declare const __MAPTILER_KEY__: string;
type Point={lat:number;lon:number};
export type Hotspot=Point & {observedAt:string};

export function GeoMap({observations,point,onPick,compact=false}:{observations:Hotspot[];point?:Point;onPick?:(point:Point)=>void;compact?:boolean}){
  const container=useRef<HTMLDivElement>(null),click=useRef(onPick);
  const [live,setLive]=useState<{L:typeof Leaflet;map:Leaflet.Map}|null>(null);
  const [status,setStatus]=useState("Loading map…");
  useEffect(()=>{click.current=onPick;},[onPick]);
  useEffect(()=>{
    let stopped=false,map:Leaflet.Map|undefined,observer:ResizeObserver|undefined;
    let timeout:ReturnType<typeof setTimeout>|undefined;
    import("leaflet").then(module=>{
      if(stopped||!container.current)return;
      const L=module.default;
      const view=L.map(container.current,{preferCanvas:true,scrollWheelZoom:false,zoomControl:!compact}).setView([22.6,80],compact?4:5);
      map=view;

      const outline=L.geoJSON({
        type:"FeatureCollection",features:boundary.map(geometry=>({type:"Feature",geometry,properties:{}})),
      } as GeoJSON.FeatureCollection,{
        interactive:false,attribution:"India outline · geoBoundaries",
        style:{color:"#b4d3b9",weight:1.3,fillColor:"#57906b",fillOpacity:.45},
      }).addTo(view);
      const streetTile="https://tile.openstreetmap.org/{z}/{x}/{y}.png";

      function loadTiles(url:string,attribution:string,street:boolean){
        const layer=L.tileLayer(url,{attribution,maxNativeZoom:street?19:18});
        let hasTile=false;
        let settled=false;
        function fallback(){
          if(stopped||settled||hasTile)return;
          settled=true;clearTimeout(timeout);layer.remove();
          if(street)setStatus("India outline · map tiles unavailable");
          else loadTiles(streetTile,"© OpenStreetMap contributors",true);
        }
        layer.on("tileload",()=>{
          if(stopped||settled)return;
          hasTile=true;settled=true;clearTimeout(timeout);
          outline.remove();
          setStatus(street?"Street map":"");
        });
        layer.once("load",fallback);
        timeout=setTimeout(fallback,7000);
        layer.addTo(view);
      }

      const key=__MAPTILER_KEY__;
      if(key) loadTiles("https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key="+encodeURIComponent(key),"© MapTiler · satellite imagery",false);
      else loadTiles(streetTile,"© OpenStreetMap contributors",true);

      view.on("click",({latlng})=>{
        if(latlng.lat>=6&&latlng.lat<=38&&latlng.lng>=67&&latlng.lng<=98)click.current?.({lat:latlng.lat,lon:latlng.lng});
      });
      observer=new ResizeObserver(()=>view.invalidateSize());
      observer.observe(container.current);
      setLive({L,map:view});
    }).catch(()=>{if(!stopped)setStatus("Map unavailable. Use location search.");});
    return ()=>{stopped=true;clearTimeout(timeout);observer?.disconnect();map?.remove();};
  },[compact]);

  useEffect(()=>{
    if(!live)return;
    const layer=live.L.layerGroup().addTo(live.map);
    observations.forEach(f=>live.L.circleMarker([f.lat,f.lon],{radius:3,color:"#fff2cc",weight:.7,fillColor:"#e88235",fillOpacity:.9})
      .bindTooltip("VIIRS · "+stamp(f.observedAt)+" IST").addTo(layer));
    return ()=>{layer.remove();};
  },[live,observations]);

  useEffect(()=>{
    if(!live||!point)return;
    live.map.setView([point.lat,point.lon],9);
    const marker=live.L.circleMarker([point.lat,point.lon],{radius:7,color:"#fff",fillColor:"#237248",fillOpacity:1}).addTo(live.map);
    return ()=>{marker.remove();};
  },[live,point]);

  return <div className="relative isolate overflow-hidden rounded-2xl border"><div className="h-[440px] w-full bg-muted" aria-label="India field map" ref={container}/>{status&&<span className="absolute bottom-5 left-3 z-[500] rounded-lg bg-card/90 px-3 py-1 text-xs" role="status">{status}</span>}</div>;
}
