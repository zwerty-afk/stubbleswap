import {randomUUID} from "node:crypto";
import type {Transaction} from "@electric-sql/pglite";
import {demoNames} from "./demo-personas.ts";
import type {WorkspaceData} from "./workspace";

export async function seedDemoWorkspace(tx:Transaction,member:WorkspaceData["member"]){
  const seeded=await tx.query("INSERT INTO demo_meta.sample_profiles VALUES ($1) ON CONFLICT DO NOTHING RETURNING id",[member.id]);
  if(!seeded.rows.length)return;

  const sampleNames=demoNames;
  const people={farmer:"",buyer:"",logistics:"",admin:""};
  for(const role of Object.keys(people) as (keyof typeof people)[]){
    const id=member.role===role?member.id:randomUUID();
    people[role]=id;
    await tx.query("INSERT INTO auth.users VALUES ($1,$2::jsonb) ON CONFLICT DO NOTHING",[id,JSON.stringify({name:sampleNames[role],role})]);
  }
  await tx.query("UPDATE public.profiles SET role='admin' WHERE id=$1",[people.admin]);

  async function runAs(actor:string,action:string,payload:unknown){
    await tx.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[actor]);
    const {rows:[result]}=await tx.query<{id:string}>("SELECT public.workflow($1,$2::jsonb) AS id",[action,JSON.stringify(payload)]);
    return result.id;
  }
  const run=(role:keyof typeof people,action:string,payload:unknown)=>runAs(people[role],action,payload);
  const {rows:[dates]}=await tx.query<{stored:string;pickup:string;deadline:string;clearance:string;expires:string}>(
    "SELECT (current_date-9)::text AS stored,(current_date+2)::text AS pickup,(current_date+14)::text AS deadline,(current_date+3)::text AS clearance,to_char((now()+interval '3 days') AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') AS expires"
  );
  const {rows:[vehicle]}=await tx.query<{id:string}>(`
    INSERT INTO public.vehicles(owner,registration,capacity,service_area)
    VALUES ($1::uuid,'DEMO-'||left(($1::uuid)::text,8),12,'Demo · Nashik district') RETURNING id
  `,[people.logistics]);
  const {rows:[requirement]}=await tx.query<{id:string}>(`
    INSERT INTO public.requirements(owner,name,crop,place,lat,lon,tonnes,max_moisture,radius_km,price,deadline)
    VALUES ($1,'Sahyadri Biomass · Boiler fuel','Rice','Nashik, Maharashtra',19.99,73.78,35,22,45,2350,$2) RETURNING id
  `,[people.buyer,dates.deadline]);

  for(const [label,tonnes,moisture,status] of [
    ["North field",5,18,"offered"],["Canal field",6,15,"assigned"],
    ["East field",4,12,"completed"],["Orchard edge",3,16,"available"],["River plot",4,12,"available"],
  ] as const){
    const separateFarmer=status==="available"&&member.role==="buyer";
    const fieldOwner=separateFarmer?randomUUID():people.farmer;
    if(separateFarmer)await tx.query("INSERT INTO auth.users VALUES ($1,$2::jsonb)",[fieldOwner,JSON.stringify({name:label==="Orchard edge"?"Kavita Shinde":"Vijay Pawar",role:"farmer"})]);
    const {rows:[field]}=await tx.query<{id:string}>(`
      INSERT INTO public.fields(owner,name,place,crop,acres,harvest_date,lat,lon)
      VALUES ($1,$2,'Nashik, Maharashtra','Rice',3,$3,$4,$5) RETURNING id
    `,[fieldOwner,label,dates.stored,label==="Orchard edge"?20.034:20.02,label==="River plot"?73.844:73.81]);
    const listing=await runAs(fieldOwner,"list",{field_id:field.id,tonnes,moisture,stored_since:dates.stored,storage_cover:status==="offered"?"open":"covered"});
    if(status==="available")continue;
    await run("farmer","pledge",{field_id:field.id,tonnes,deadline:status==="offered"?dates.clearance:dates.deadline});
    const bid=await run("buyer","offer",{listing_id:listing,requirement_id:requirement.id,price:2350,expires_at:dates.expires});
    if(status==="offered")continue;
    const contract=await run("farmer","accept",{id:bid});
    const pickup=await run("buyer","assign",{contract_id:contract,provider:people.logistics,pickup_date:dates.pickup});
    if(status==="assigned")continue;
    await run("logistics","collection",{id:pickup,state:"confirmed",vehicle_id:vehicle.id});
    await run("logistics","collection",{id:pickup,state:"picked_up"});
    await run("logistics","collection",{id:pickup,state:"delivered",evidence:"Demo delivery receipt"});
    await run("admin","certify",{id:pickup,reviewed:true,field_review_reference:"Demo clean-field inspection"});
    await tx.query(`
      INSERT INTO public.payments(contract_id,buyer,farmer,purpose,amount_paise,order_id,payment_id,state)
      SELECT id,buyer,farmer,'balance',round(amount*100)::bigint,'demo_order_'||id,'demo_payment_'||id,'captured'
      FROM public.contracts WHERE id=$1
    `,[contract]);
  }
}
