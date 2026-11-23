export type Lot = {id:string; tonnes:number; moisture:number; lat:number; lon:number; stored_since:string; storage_cover:string};
export function lotClock(lot:Lot,rainMm:number,now=Date.now()) {
  const start=Date.parse(lot.stored_since);
  if (!Number.isFinite(start)||!["open","covered"].includes(lot.storage_cover)) return null;
  const age=Math.max(0,(now-start)/86400000);
  const wetness=Math.max(0,lot.moisture-12)/10;
  const exposed=lot.storage_cover==="open";
  const dailyLoss=Math.min(.02,.001*(1+wetness)*(exposed?1.8:1));
  const weatherLoss=exposed?Math.min(.12,rainMm*.002):0;
  const retained=Math.exp(-dailyLoss*age)*(1-weatherLoss);
  const remaining=Math.max(0,Math.ceil(Math.log(retained/.90)/dailyLoss));
  return {lossPercent:100*(1-retained),remaining,deadline:new Date(now+remaining*86400000).toISOString().slice(0,10),coverTonight:exposed&&rainMm>=2};
}
