import {demoAccount} from "@/lib/demo-auth";
import {demoPayment} from "@/lib/demo-workspace";
import {z} from "zod";
import {sameOrigin,session} from "@/lib/supabase";
import {credential,failure,ProviderError,upstream} from "@/lib/provider";
import {paymentConfig,paymentDb} from "@/lib/payments";

const schema=z.object({contract:z.uuid(),purpose:z.enum(["advance","balance"])});
const order=z.object({id:z.string().startsWith("order_"),amount:z.number().int(),currency:z.literal("INR")});
export async function POST(req:Request) {
  try {
    sameOrigin(req);

    const input=schema.safeParse(await req.json().catch(()=>null));
    if(!input.success) throw new ProviderError("Choose a valid payment stage.",400);
    const demo=await demoAccount();
    if(demo){
      try {return Response.json({simulated:true,amount:await demoPayment(demo,input.data.contract,input.data.purpose)});}
      catch(error){throw new ProviderError(error instanceof Error&&"code" in error&&error.code==="P0001"?error.message:"An eligible demo buyer agreement is required.",409);}
    }
    const {client}=await session();
    const {id,authorization}=paymentConfig();
    credential("RAZORPAY_WEBHOOK_SECRET");
    const admin=paymentDb();
    const result=await client.rpc("reserve_payment",{contract_ref:input.data.contract,payment_purpose:input.data.purpose});
    if(result.error || !result.data) throw new ProviderError(result.error?.code==="P0001"?result.error.message:"An eligible buyer agreement is required.",409);
    const item=result.data;
    if(item.state==="created"&&item.order_id) return Response.json({key:id,orderId:item.order_id,amount:Number(item.amount_paise)});
    // An ambiguous provider failure leaves the reservation for reconciliation, avoiding duplicate charges.
    const response=await upstream("https://api.razorpay.com/v1/orders",{method:"POST",headers:{Authorization:authorization,"content-type":"application/json"},
      body:JSON.stringify({amount:Number(item.amount_paise),currency:"INR",receipt:item.id})});
    const created=order.parse(await response.json());
    if(created.amount!==Number(item.amount_paise)) throw new ProviderError("The payment amount could not be verified.",502);
    const persisted=await admin.from("payments").update({order_id:created.id,state:"created"}).eq("id",item.id).eq("state","creating").select("id").single();
    if(persisted.error) throw new ProviderError("The payment order needs reconciliation before it can open.",502);
    return Response.json({key:id,orderId:created.id,amount:created.amount});
  } catch(error) {return failure(error);}
}
