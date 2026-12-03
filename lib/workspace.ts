import type { SupabaseClient } from "@supabase/supabase-js";
import { ProviderError } from "./provider";

import { collectionsByRole, type Role } from "./workspace-collections.ts";
export { collectionsByRole, type Role } from "./workspace-collections.ts";
export type Row = Record<string, unknown> & {id:string};
export type WorkspaceData = {member:{id:string;name:string;role:Role};records:Record<string, Row[]>};

export async function profile(client: SupabaseClient, id: string) {
  const {data,error} = await client.from("profiles").select("id,name,role").eq("id",id).maybeSingle();
  if (error || !data || !Object.hasOwn(collectionsByRole,data.role)) throw new ProviderError("Your workspace profile is unavailable. Check the database setup.",503);
  return {id:data.id as string,name:data.name as string,role:data.role as Role};
}

export async function workspace(client: SupabaseClient, id:string): Promise<WorkspaceData> {
  const member = await profile(client,id);
  const tables = collectionsByRole[member.role];
  const details = (member.role==="buyer"||member.role==="logistics") ? client.rpc("workspace_lot_details") : null;
  const [entries, lotDetails] = await Promise.all([Promise.all(tables.map(async (table):Promise<[string,Row[]]> => {
    let query = table==="fields"
      ? client.from("fields").select("id,owner,name,place,crop,acres,harvest_date,lat,lon,created_at")
      : client.from(table).select("*");
    if (table==="requirements" && member.role==="buyer") query = query.eq("owner",id);
    if (table==="requirements" && member.role==="farmer") query = query.gte("deadline",new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));
    const orderColumn=table==="certificates"?"issued_at":"created_at";
    const {data,error} = await query.order(orderColumn,{ascending:false}).limit(200);
    if (error) throw new ProviderError("Workspace records could not be loaded.",502);
    return [table,(data ?? []) as unknown as Row[]];
  })), details]);
  if (lotDetails) {
    if (lotDetails.error) throw new ProviderError("Lot details could not be loaded.",502);
    entries.push(["lot_details",(lotDetails.data ?? []) as Row[]]);
  }
  if (member.role==="buyer") {
    const [supply,providers] = await Promise.all([client.rpc("dispatch_lots"),client.rpc("logistics_directory")]);
    if (supply.error || providers.error) throw new ProviderError("The marketplace could not be loaded.",502);
    entries.push(["supply",(supply.data ?? []) as Row[]],["providers",(providers.data ?? []) as Row[]]);
  }
  return {member,records:Object.fromEntries(entries)};
}
