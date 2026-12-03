import assert from "node:assert/strict";
import {test} from "node:test";
import {workspaceLotNames} from "../lib/lot-names.ts";
import {lotClock} from "../lib/lots.ts";
test("wet, uncovered lots receive earlier planning dates and rain alerts",()=>{
 const start="2026-11-01", now=Date.parse("2026-11-10");
 const lot={id:"lot",tonnes:4,moisture:19,lat:20,lon:73,stored_since:start,storage_cover:"open"};
 const exposed=lotClock(lot,12,now)!;
 const covered=lotClock({...lot,storage_cover:"covered"},12,now)!;
 assert.ok(exposed.remaining<covered.remaining);
 assert.ok(exposed.lossPercent>covered.lossPercent);
 assert.equal(exposed.coverTonight,true);
 assert.equal(covered.coverTonight,false);
 assert.equal(lotClock({...lot,stored_since:""},0,now),null);
});


test("lot names use crop, locality and weight across active and historical records", () => {
  const previous = {id:"old", crop:"Rice", place:"Nashik, Maharashtra", tonnes:"5", stored_since:"2026-11-20"};
  const current = {id:"new", crop:"rice", place:"Nashik, Maharashtra", tonnes:5, stored_since:"2026-11-22"};
  assert.deepEqual(workspaceLotNames({supply:[current],lot_details:[previous]}), {
    old:"Paddy straw · Nashik · 5 t · Batch 1",
    new:"Paddy straw · Nashik · 5 t · Batch 2",
  });
  assert.deepEqual(workspaceLotNames({
    fields:[{id:"field",crop:"Wheat",place:"Pune, Maharashtra"}],
    listings:[{id:"listed",field_id:"field",tonnes:6.25}],
  }), {listed:"Wheat straw · Pune · 6.25 t"});
});
