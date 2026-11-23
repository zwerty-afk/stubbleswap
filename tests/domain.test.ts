import {test} from "node:test";
import assert from "node:assert/strict";
import {advice,distanceKm,economics,exposure,residue} from "../lib/domain.ts";

test("net earnings account for transport per tonne per km and other costs once",()=>{
  const r=economics({tonnes:10,acres:5,moisture:20,price:2000,distance:30,baling:300,loading:75,labour:25,haulage:10,other:500});
  assert.deepEqual(r,{dryTonnes:8,gross:20000,transport:3000,collection:4500,cost:7500,net:12500,breakEven:750,perAcre:2500});
});
test("empty area or tonnage cannot create invalid ratios",()=>{
  const r=economics({tonnes:0,acres:0,moisture:0,price:0,distance:0,baling:0,loading:0,labour:0,haulage:0,other:0});
  assert.equal(r.breakEven,null);
  assert.equal(r.perAcre,null);
});
test("recoverable residue applies efficiency after crop yield and ratio",()=>{
  assert.deepEqual(residue(20,3,1.5,70),{total:90,recoverable:63});
});
test("straight-line prefilter and exposure score are bounded",()=>{
  assert.equal(distanceKm({lat:19,lon:73},{lat:19,lon:73}),0);
  assert.equal(exposure(500,0,80,0).score,100);
  assert.equal(exposure(0,100,0,4).score,0);
});
test("price advice respects deadlines, costs and comparable bid minimum",()=>{
  const now=Date.parse("2026-11-23T12:00:00Z");
  const deadline="2026-11-27T12:00:00Z";
  assert.equal(advice(1000,500,"2026-11-23T11:00:00Z",[1500],now).action,"Expired");
  assert.equal(advice(800,800,deadline,[],now).action,"Negotiate");
  assert.equal(advice(1100,800,deadline,[1800],now).action,"Review offer");
  assert.equal(advice(1100,800,deadline,[1700,1800,1900,2000,2100],now).action,"Consider waiting");
});
