import assert from "node:assert/strict";
import {test} from "node:test";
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
