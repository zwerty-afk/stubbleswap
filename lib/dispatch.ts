import {lotClock} from './lots.ts';
export type DispatchLot={name:string;tonnes:number;moisture:number;age:number;covered:boolean};
export function dispatchPlan(lots:DispatchLot[],capacity:number,rain:number,now=Date.now()){
  const ranked=lots.map((lot,index)=>{
    const clock=lotClock({id:String(index),lat:0,lon:0,tonnes:lot.tonnes,moisture:lot.moisture,stored_since:new Date(now-lot.age*86400000).toISOString(),storage_cover:lot.covered?'covered':'open'},rain,now)!;
    return {...lot,index,...clock};
  }).sort((a,b)=>a.remaining-b.remaining||b.lossPercent-a.lossPercent||a.index-b.index);
  let space=capacity;
  return ranked.map(lot=>{
    const collect=Math.min(space,lot.tonnes);space-=collect;
    return {...lot,collect,left:lot.tonnes-collect,reason:`${lot.covered?'Covered':'Open'} storage, ${lot.age} days old, ${lot.moisture}% moisture. Estimated ${lot.remaining} days to the planning threshold.`};
  });
}
