import { mkdir, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import {seedDemoWorkspace} from "./demo-seed";
import { demoDataDirectory } from "./demo-auth";
import { ProviderError } from "./provider";
import { captureDemoState, restoreDemoState } from "./demo-state";
import { readDemoState, saveDemoState } from "./demo-storage";
import { collectionsByRole, type WorkspaceData, type Row } from "./workspace";

type Member=WorkspaceData["member"];
let opening:Promise<PGlite>|undefined;

async function open(){
  const hosted=Boolean(process.env.VERCEL);
  if(!hosted)await mkdir(demoDataDirectory(),{recursive:true});
  const pg=await PGlite.create(hosted ? "memory://" : join(demoDataDirectory(),"workspace"),{extensions:{postgis}});
  try {
    await pg.exec(`
      CREATE SCHEMA IF NOT EXISTS demo_meta;
      CREATE TABLE IF NOT EXISTS demo_meta.migrations (name text primary key);
      CREATE TABLE IF NOT EXISTS demo_meta.sample_profiles (id uuid primary key);
    `);
    const {rows}=await pg.query<{name:string}>("SELECT name FROM demo_meta.migrations");
    if(rows.length===0){
      await pg.transaction(async tx=>{
        await tx.exec(`
          CREATE SCHEMA auth;
          CREATE TABLE auth.users(id uuid PRIMARY KEY,raw_user_meta_data jsonb);
          CREATE ROLE anon;
          CREATE ROLE authenticated;
          CREATE ROLE service_role;
          CREATE PUBLICATION supabase_realtime;
          CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
            SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
          $$;
          GRANT USAGE ON SCHEMA auth TO authenticated;
        `);
        await tx.query("INSERT INTO demo_meta.migrations VALUES ('auth')");
      });
    }
    const folder=join(process.cwd(),"supabase","migrations");
    const applied=new Set(rows.map(row=>row.name));
    for(const file of (await readdir(folder)).filter(name=>name.endsWith(".sql")).sort()){
      if(applied.has(file))continue;
      const sql=await readFile(join(folder,file),"utf8");
      await pg.transaction(async tx=>{
        await tx.exec(sql.replace(/^begin;\s*/i,"").replace(/\s*commit;\s*$/i,""));
        await tx.query("INSERT INTO demo_meta.migrations VALUES ($1)",[file]);
      });
    }
    return pg;
  }catch(error){
    console.error("Demo workspace initialization failed",error);
    await pg.close();
    throw error;
  }
}

async function withMember<T>(member:Member,run:(tx:Transaction)=>Promise<T>,write=false){
  opening??=open().catch(error=>{opening=undefined;throw error;});
  const pg=await opening;
  const hosted=Boolean(process.env.VERCEL);
  for(let attempt=0;attempt<4;attempt++){
    const saved=hosted ? await readDemoState(member.id) : null;
    const { result, snapshot }=await pg.transaction(async tx=>{
      if(hosted)await restoreDemoState(tx,saved?.snapshot);
      await tx.query("INSERT INTO auth.users VALUES ($1,$2::jsonb) ON CONFLICT DO NOTHING",[member.id,JSON.stringify(member)]);
      if(member.role==="admin")await tx.query("UPDATE public.profiles SET role='admin' WHERE id=$1",[member.id]);
      await seedDemoWorkspace(tx,member);
      await tx.exec("SET LOCAL ROLE authenticated");
      await tx.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[member.id]);
      const result=await run(tx);
      await tx.exec("RESET ROLE");
      const snapshot=hosted&&(write||!saved) ? await captureDemoState(tx) : null;
      return {result,snapshot};
    });
    if(!snapshot||await saveDemoState(member.id,saved?.version??0,snapshot))return result;
  }
  throw new ProviderError("Your demo workspace changed during this request. Please retry.",409);
}

export function demoWorkspace(member:Member):Promise<WorkspaceData>{
  return withMember(member,async tx=>{
    const records:WorkspaceData["records"]={};
    for(const table of collectionsByRole[member.role]){
      const columns=table==="fields"?"id,owner,name,place,crop,acres,harvest_date,lat,lon,created_at":"*";
      const buyerOwnsRequirement=table==="requirements"&&member.role==="buyer";
      const filter=buyerOwnsRequirement?"WHERE owner=$1":table==="requirements"&&member.role==="farmer"?"WHERE deadline>=current_date":"";
      const order=table==="certificates"?"issued_at":"created_at";
      records[table]=(await tx.query<Row>(`SELECT ${columns} FROM public.${table} ${filter} ORDER BY ${order} DESC LIMIT 200`,buyerOwnsRequirement?[member.id]:[])).rows;
    }
    if(member.role==="buyer"){
      records.supply=(await tx.query<Row>("SELECT * FROM public.dispatch_lots()")).rows;
      records.providers=(await tx.query<Row>("SELECT * FROM public.logistics_directory()")).rows;
    }
    const own=(await tx.query<{name:string}>("SELECT name FROM public.profiles WHERE id=$1",[member.id])).rows[0];
    return {member:{...member,name:own?.name??member.name},records};
  });
}

const inputColumns={
  fields:["name","place","crop","acres","harvest_date","lat","lon"],
  requirements:["name","crop","place","lat","lon","tonnes","max_moisture","radius_km","price","deadline"],
  vehicles:["registration","capacity","service_area"],
} as const;
export function demoInsert(member:Member,table:keyof typeof inputColumns,input:Record<string,unknown>){
  const columns=inputColumns[table];
  return withMember(member,async tx=>{
    const parameters=columns.map((_,index)=>"$"+(index+1)).join(",");
    const {rows}=await tx.query<{id:string}>(`INSERT INTO public.${table} (${columns.join(",")}) VALUES (${parameters}) RETURNING id`,columns.map(column=>input[column]));
    return rows[0].id;
  },true);
}

export function demoWorkflow(member:Member,action:string,input:unknown){
  return withMember(member,async tx=>{
    const payload=JSON.stringify(input);
    if(action==="read-notifications"){
      await tx.query("SELECT public.mark_notifications_read()");
      return null;
    }
    const result=action==="pool"
      ?await tx.query<{id:string}>("SELECT public.offer_pool($1::jsonb) as id",[payload])
      :await tx.query<{id:string}>("SELECT public.workflow($1,$2::jsonb) as id",[action,payload]);
    return result.rows[0].id;
  },true);
}

export function demoBidHistory(member:Member,id:string){
  return withMember(member,async tx=>{
    const {rows:[bid]}=await tx.query<{listing_id:string;buyer:string;price:string;expires_at:string}>(
      "SELECT listing_id,buyer,price,expires_at FROM public.bids WHERE id=$1 AND farmer=$2",[id,member.id]);
    if(!bid)throw new ProviderError("Offer not found.",404);
    const {rows}=await tx.query<{price:string;buyer:string}>(`
      SELECT price,buyer FROM public.bids WHERE listing_id=$1 AND farmer=$2
      AND state='declined' AND id<>$3 AND buyer<>$4
      AND created_at>=now()-interval '30 days' ORDER BY created_at DESC LIMIT 100
    `,[bid.listing_id,member.id,id,bid.buyer]);
    return {bid,history:rows};
  });
}

export function demoPayment(member:Member,contract:string,purpose:string){
  return withMember(member,async tx=>{
    const {rows:[payment]}=await tx.query<{id:string;amount_paise:string}>(
      "SELECT * FROM public.reserve_payment($1,$2)",[contract,purpose]);
    const order="demo_order_"+randomUUID();
    await tx.exec("RESET ROLE");
    await tx.query("UPDATE public.payments SET order_id=$1,state='created' WHERE id=$2",[order,payment.id]);
    await tx.query("SELECT public.record_payment_event($1,$2,$3,'payment.captured',$4,'INR')",
      [randomUUID(),order,"demo_payment_"+randomUUID(),payment.amount_paise]);
    return Number(payment.amount_paise);
  },true);
}

export function demoCertificate(member:Member,id:string){
  return withMember(member,async tx=>{
    const {rows:[certificate]}=await tx.query<Record<string,unknown>>("SELECT * FROM public.certificate_public($1)",[id]);
    return certificate??null;
  });
}
