import {z} from "zod";
import {credential,failure,ProviderError,upstream} from "@/lib/provider";
import {paymentConfig,paymentDb,verifyGatewaySignature} from "@/lib/payments";

const payment=z.object({id:z.string(),order_id:z.string(),amount:z.number().int().positive(),currency:z.string()});
export async function POST(req:Request) {
  try {
    const raw=await req.text();
    const sign=req.headers.get("x-razorpay-signature") ?? "";
    if(!verifyGatewaySignature(raw,sign,credential("RAZORPAY_WEBHOOK_SECRET"))) throw new ProviderError("Invalid webhook signature.",401);
    const id=req.headers.get("x-razorpay-event-id");
    if(!id||id.length>128) throw new ProviderError("Payment event ID is required.",400);
    const event=z.object({event:z.string(),payload:z.record(z.string(),z.object({entity:z.unknown()}))}).parse(JSON.parse(raw));
    if(!["payment.captured","refund.processed"].includes(event.event)) return Response.json({ok:true});
    let item;
    if(event.event==="payment.captured") {
      item=payment.parse(event.payload.payment?.entity);
    } else {
      const refund=z.object({payment_id:z.string().regex(/^pay_[A-Za-z0-9]+$/),amount:z.number().int().positive()}).parse(event.payload.refund?.entity);
      const {authorization}=paymentConfig();
      const original=await upstream("https://api.razorpay.com/v1/payments/"+refund.payment_id,{headers:{Authorization:authorization}});
      const data=z.object({amount_refunded:z.number().int().nonnegative()}).and(payment).parse(await original.json());
      if(data.amount_refunded!==data.amount) return Response.json({ok:true,partialRefund:true});
      item=data;
    }
    const result=await paymentDb().rpc("record_payment_event",{event_ref:id,order_ref:item.order_id,payment_ref:item.id,event_name:event.event,event_amount:item.amount,event_currency:item.currency});
    if(result.error) throw new ProviderError("The payment event could not be recorded. The gateway can retry.",503);
    return Response.json({ok:true});
  } catch(error) {return failure(error);}
}
