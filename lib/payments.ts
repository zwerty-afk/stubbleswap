import {createClient} from "@supabase/supabase-js";
import {createHmac,timingSafeEqual} from "node:crypto";
import {credential,ProviderError} from "./provider";

export function paymentConfig() {
  const id=credential("RAZORPAY_KEY_ID");
  if(!id.startsWith("rzp_test_")) throw new ProviderError("Only Razorpay Test Mode is supported; configure a test key.");
  const secret=credential("RAZORPAY_KEY_SECRET");
  return {id,authorization:"Basic "+Buffer.from(id+":"+secret).toString("base64")};
}
export function paymentDb() {
  return createClient(credential("NEXT_PUBLIC_SUPABASE_URL"),credential("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
}
export function verifyGatewaySignature(raw:string,received:string,key:string) {
  if(!/^[0-9a-f]{64}$/i.test(received)) return false;
  const expected=createHmac("sha256",key).update(raw).digest();
  return timingSafeEqual(Buffer.from(received,"hex"),expected);
}
