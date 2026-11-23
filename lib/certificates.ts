import {demoAccount} from "./demo-auth";
import {demoCertificate} from "./demo-workspace";
import {z} from "zod";
import {db} from "./supabase";
import {ProviderError} from "./provider";

export async function certificate(id:string) {
  if(!z.uuid().safeParse(id).success) throw new ProviderError("Enter the certificate ID exactly as it appears on the certificate.",400);
  const demo=await demoAccount();
  let data:unknown;
  if(demo)data=await demoCertificate(demo,id);
  else {
    const client=await db();
    const result=await client.rpc("certificate_public",{cert:id}).maybeSingle();
    if(result.error)throw new ProviderError("The certificate registry is unavailable.",503);
    data=result.data;
  }
  if(!data) throw new ProviderError("No certificate was found for that ID.",404);
  return z.object({id:z.uuid(),status:z.enum(["verified","expired","revoked"]),public_summary:z.string(),issued_at:z.union([z.string(),z.date().transform(date=>date.toISOString())]),expires_at:z.union([z.string(),z.date().transform(date=>date.toISOString())])}).parse(data);
}
