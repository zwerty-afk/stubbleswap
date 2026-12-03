import {randomUUID} from "node:crypto";
import {captureDemoState,restoreDemoState} from "../lib/demo-state.ts";
import {seedDemoWorkspace} from "../lib/demo-seed.ts";
import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {test} from "node:test";
import {PGlite} from "@electric-sql/pglite";
import {postgis} from "@electric-sql/pglite-postgis";

test("PostGIS migrations enforce a private, permission-scoped collection lifecycle",async()=>{
  const pg=new PGlite({extensions:{postgis}});
  const ids={
    farmer:"00000000-0000-4000-8000-000000000001",
    buyer:"00000000-0000-4000-8000-000000000002",
    logistics:"00000000-0000-4000-8000-000000000003",
    admin:"00000000-0000-4000-8000-000000000004",
    other:"00000000-0000-4000-8000-000000000005",
  };
  const day=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
  const authenticate=async actor=>{
    await pg.exec("reset role; set role authenticated;");
    await pg.query("select set_config('request.jwt.claim.sub',$1,false)",[actor]);
  };
  const workflow=async (action,payload)=>(await pg.query("select public.workflow($1,$2::jsonb) as id",[action,JSON.stringify(payload)])).rows[0].id;
  try {
    await pg.exec(`
      create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
      create role anon; create role authenticated; create role service_role;
      create publication supabase_realtime;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      grant usage on schema auth to authenticated;
    `);
    const migrations=new URL("../supabase/migrations/",import.meta.url);
    for(const file of (await readdir(migrations)).filter(file=>file.endsWith(".sql")).sort()) await pg.exec(await readFile(new URL(file,migrations),"utf8"));
    for (const [role,id] of Object.entries(ids)) await pg.query("insert into auth.users values($1,$2::jsonb)",[id,JSON.stringify({name:role,role})]);
    assert.equal((await pg.query("select role from profiles where id=$1",[ids.admin])).rows[0].role,"farmer");
    await pg.query("update profiles set role='admin' where id=$1",[ids.admin]);
    await authenticate(ids.farmer);
    const field=(await pg.query("insert into fields(name,place,crop,acres,harvest_date,lat,lon) values('Test field','Nashik, Maharashtra','Rice',3,$1,19.99,73.78) returning id",[day(0)])).rows[0].id;
    const listing=await workflow("list",{field_id:field,tonnes:5,moisture:13});
    await workflow("pledge",{field_id:field,tonnes:5,deadline:day(6)});
    await authenticate(ids.other);
    assert.equal((await pg.query("select id from fields")).rows.length,0);
    assert.equal((await pg.query("select id from market_supply()")).rows.length,0);
    assert.equal((await pg.query("select id from dispatch_lots()")).rows.length,0);
    await assert.rejects(workflow("list",{field_id:field,tonnes:1,moisture:0}));
    await authenticate(ids.buyer);
    assert.equal((await pg.query("select id from market_supply()")).rows[0].id,listing);
    const dispatchLot=(await pg.query("select id,clearance_deadline::text as clearance_deadline from dispatch_lots()")).rows[0];
    assert.deepEqual(dispatchLot,{id:listing,clearance_deadline:day(6)});
    assert.equal((await pg.query("select id from fields")).rows.length,0);
    const requirement=(await pg.query("insert into requirements(name,place,crop,lat,lon,tonnes,max_moisture,radius_km,price,deadline) values('Test buyer','Nashik, Maharashtra','Rice',19.96,73.70,8,20,45,2000,$1) returning id",[day(7)])).rows[0].id;
    const bid=await workflow("offer",{listing_id:listing,requirement_id:requirement,price:2000,expires_at:new Date(Date.now()+86400000).toISOString()});
    const buyerLot=(await pg.query("select id,crop,place,pickup_contract_id from workspace_lot_details()")).rows[0];
    assert.deepEqual(buyerLot,{id:listing,crop:"Rice",place:"Nashik, Maharashtra",pickup_contract_id:null});
    await assert.rejects(workflow("accept",{id:bid}),/recipient/);
    await authenticate(ids.farmer);
    await assert.rejects(workflow("certify",{id:bid,reviewed:true}),/Administrator/);
    const counter=await workflow("counter",{id:bid,price:2100});
    await authenticate(ids.buyer);
    const contract=await workflow("accept",{id:counter});
    const advance=(await pg.query("select amount_paise,purpose from reserve_payment($1,'advance')",[contract])).rows[0];
    assert.equal(Number(advance.amount_paise),210000);
    await assert.rejects(pg.query("select reserve_payment($1,'balance')",[contract]),/Record delivery/);
    await authenticate(ids.logistics);
    const vehicle=(await pg.query("insert into vehicles(registration,capacity,service_area) values('TEST-01',8,'Nashik') returning id")).rows[0].id;
    await authenticate(ids.buyer);
    const pickup=await workflow("assign",{contract_id:contract,provider:ids.logistics,pickup_date:day(4)});
    await authenticate(ids.other);
    assert.equal((await pg.query("select id from workspace_lot_details()")).rows.length,0);
    await assert.rejects(workflow("collection",{id:pickup,state:"confirmed",vehicle_id:vehicle}));
    await authenticate(ids.logistics);
    assert.deepEqual((await pg.query("select id,pickup_contract_id from workspace_lot_details()")).rows,[{id:listing,pickup_contract_id:contract}]);
    await workflow("collection",{id:pickup,state:"confirmed",vehicle_id:vehicle});
    await assert.rejects(workflow("collection",{id:pickup,state:"delivered",evidence:"Test delivery receipt"}),/cannot move/);
    await workflow("collection",{id:pickup,state:"picked_up"});
    await workflow("collection",{id:pickup,state:"delivered",evidence:"Test delivery receipt"});
    await authenticate(ids.admin);
    await assert.rejects(workflow("certify",{id:pickup,reviewed:true}),/inspection/);
    const cert=await workflow("certify",{id:pickup,reviewed:true,field_review_reference:"Reviewed inspection evidence"});
    await pg.exec("reset role; set role anon;");
    const publicRecord=(await pg.query("select * from certificate_public($1)",[cert])).rows[0];
    assert.equal(publicRecord.status,"verified");
    assert.deepEqual(Object.keys(publicRecord).sort(),["expires_at","id","issued_at","public_summary","status"]);
    await assert.rejects(pg.query("select * from certificates"));
    await assert.rejects(pg.query("select * from dispatch_lots()"));
    await assert.rejects(pg.query("select * from workspace_lot_details()"));
    await pg.exec("reset role;");
    await pg.query("update payments set order_id='order_sql_test',state='created' where contract_id=$1",[contract]);
    await pg.exec("set role service_role;");
    const capture="select record_payment_event('sql_event','order_sql_test','pay_sql_test','payment.captured',210000,'INR')";
    await pg.exec(capture);
    await pg.exec(capture);
    await authenticate(ids.buyer);
    const balance=(await pg.query("select amount_paise from reserve_payment($1,'balance')",[contract])).rows[0];
    assert.equal(Number(balance.amount_paise),840000);
    await authenticate(ids.admin);
    await workflow("revoke",{id:cert});
    await pg.exec("reset role; set role anon;");
    assert.equal((await pg.query("select status from certificate_public($1)",[cert])).rows[0].status,"revoked");
    await pg.exec("reset role; create schema demo_meta; create table demo_meta.sample_profiles(id uuid primary key)");
    await pg.exec("reset role; set role anon");
    await assert.rejects(pg.query("select reserve_signup_voice($1)",["a".repeat(64)]));
    await pg.exec("reset role; set role service_role");
    for(let attempt=0;attempt<6;attempt++){
      assert.equal((await pg.query("select reserve_signup_voice($1) as allowed",["a".repeat(64)])).rows[0].allowed,true);
    }
    assert.equal((await pg.query("select reserve_signup_voice($1) as allowed",["a".repeat(64)])).rows[0].allowed,false);
    assert.equal((await pg.query("select reserve_signup_voice($1) as allowed",["b".repeat(64)])).rows[0].allowed,true);
    await pg.exec("reset role");
    await assert.rejects(pg.exec("set role anon; select snapshot from public.demo_snapshots"));
    await pg.exec("reset role");
    const demoMember=randomUUID();
    await pg.transaction(tx=>seedDemoWorkspace(tx,{id:demoMember,name:"Snapshot visitor",role:"farmer"}));
    const snapshot=await pg.transaction(captureDemoState);
    await pg.exec("set role service_role");
    assert.equal((await pg.query("select save_demo_snapshot($1,0,$2::jsonb) as saved",[demoMember,JSON.stringify(snapshot)])).rows[0].saved,true);
    assert.equal((await pg.query("select save_demo_snapshot($1,0,$2::jsonb) as saved",[demoMember,JSON.stringify(snapshot)])).rows[0].saved,false);
    await pg.exec("reset role");
    await pg.transaction(tx=>restoreDemoState(tx,snapshot));
    const restored=await pg.transaction(captureDemoState);
    for(const [table,records] of Object.entries(snapshot)){
      assert.deepEqual(restored[table].map(record=>JSON.stringify(record)).sort(),records.map(record=>JSON.stringify(record)).sort(),table);
    }

    for(const role of ["farmer","buyer","logistics","admin"]){
      const person={id:randomUUID(),name:"Seed smoke test",role};
      await pg.transaction(tx=>seedDemoWorkspace(tx,person));
      await pg.transaction(tx=>seedDemoWorkspace(tx,person));
      await authenticate(person.id);
      const records=await pg.query("select count(*)::int as count from collections where $1 in (farmer,buyer,provider)",[person.id]);
      assert.equal(records.rows[0].count,role==="admin"?0:2);
      if(role==="admin")assert.ok((await pg.query("select id from certificates")).rows.length>0);
      await pg.exec("reset role");
    }
  } finally {await pg.close();}
});
