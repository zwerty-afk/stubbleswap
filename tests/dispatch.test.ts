import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dispatchPlan} from '../lib/dispatch.ts';
const now=Date.parse('2026-11-26T12:00:00Z');
const lots=[{name:'Wet',tonnes:5,moisture:28,age:18,covered:false},{name:'Dry',tonnes:6,moisture:12,age:3,covered:true},{name:'Older',tonnes:4,moisture:18,age:12,covered:false}];
test('urgent lots precede dry protected lots and allocations conserve quantity',()=>{
 const p=dispatchPlan(lots,8,0,now);
 assert.deepEqual(p.map(l=>[l.name,l.collect,l.left]),[['Wet',5,0],['Older',3,1],['Dry',0,6]]);
 assert.equal(p.reduce((s,l)=>s+l.collect,0),8);
 assert.equal(p.reduce((s,l)=>s+l.collect+l.left,0),15);
 assert.ok(p.every(l=>l.collect>=0&&l.left>=0));
});
test('moisture, storage protection and rain change actionable priority',()=>{
 const changed=lots.map((l,i)=>i===0?{...l,covered:true,moisture:12}:l);
 assert.equal(dispatchPlan(changed,8,0,now)[0].name,'Older');
 assert.equal(dispatchPlan(lots,8,5,now).find(l=>l.name==='Wet')!.coverTonight,true);
 assert.equal(dispatchPlan(lots,0,0,now).reduce((s,l)=>s+l.collect,0),0);
 assert.equal(dispatchPlan(lots,30,0,now).reduce((s,l)=>s+l.left,0),0);
});
