import type { Transaction } from "@electric-sql/pglite";
import { demoNames } from "./demo-personas.ts";
import { collectionsByRole } from "./workspace-collections.ts";
import type { Row, WorkspaceData } from "./workspace";

export async function queryDemoWorkspace(tx:Transaction,member:WorkspaceData["member"]):Promise<WorkspaceData>{
    const records:WorkspaceData["records"]={};
    for(const table of collectionsByRole[member.role]){
      const columns=table==="fields"?"id,owner,name,place,crop,acres,harvest_date,lat,lon,created_at":"*";
      const buyerOwnsRequirement=table==="requirements"&&member.role==="buyer";
      const filter=buyerOwnsRequirement?"WHERE owner=$1":table==="requirements"&&member.role==="farmer"?"WHERE deadline>=current_date":"";
      const order=table==="certificates"?"issued_at":"created_at";
      records[table]=(await tx.query<Row>(`SELECT ${columns} FROM public.${table} ${filter} ORDER BY ${order} DESC LIMIT 200`,buyerOwnsRequirement?[member.id]:[])).rows;
    }
    if(member.role==="buyer"||member.role==="logistics"){
      records.lot_details=(await tx.query<Row>("SELECT * FROM public.workspace_lot_details()")).rows;
    }
    if(member.role==="buyer"){
      records.supply=(await tx.query<Row>("SELECT * FROM public.dispatch_lots()")).rows;
      records.providers=(await tx.query<Row>("SELECT * FROM public.logistics_directory()")).rows;
    }
    const own=(await tx.query<{name:string}>("SELECT name FROM public.profiles WHERE id=$1",[member.id])).rows[0];
    const name=own?.name??member.name;
    return {member:{...member,name:name==="Demo visitor"?demoNames[member.role]:name},records};
}
