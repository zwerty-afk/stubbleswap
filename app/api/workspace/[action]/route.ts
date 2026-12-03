import {demoAccount} from "@/lib/demo-auth";
import {demoBidHistory,demoInsert,demoWorkflow,demoWorkspace} from "@/lib/demo-workspace";
import {z} from "zod";
import {sameOrigin,session} from "@/lib/supabase";
import {failure,ProviderError} from "@/lib/provider";
import { profile, workspace } from "@/lib/workspace";
import { tableSchemas,workflowSchemas } from "@/lib/validation";
import { voiceLanguage, sarvamAnswer } from "@/lib/sarvam";
import { voiceLanguages } from "@/lib/sarvam-languages";
import { saathiInstructions, workspaceFacts } from "@/lib/saathi";
import { advice } from "@/lib/domain";

export async function GET(_req:Request,ctx:{params:Promise<{action:string}>}) {
  try {
    const {action}=await ctx.params;
    if(action!=="data" && action!=="lot-clock") throw new ProviderError("Unknown workspace request.",404);
    const demo=await demoAccount();
    const current=demo ? await demoWorkspace(demo) : await session().then(({client,user})=>workspace(client,user.id));
    const headers={"Cache-Control":"private, no-store"};
    if(action==="data")return Response.json({...current,demo:Boolean(demo)},{headers});
    if(current.member.role!=="farmer")throw new ProviderError("This view is available to farmers.",403);
    const {lotClock}=await import("@/lib/lots");
    const {rainForecast}=await import("@/lib/forecast");
    const fieldById = new Map(current.records.fields.map(field=>[field.id,field]));
    const forecasts = new Map<string,ReturnType<typeof rainForecast>>();
    const results = await Promise.all(current.records.listings.filter(lot=>lot.state==="open").slice(0,12).map(async lot=>{
      const field=fieldById.get(String(lot.field_id));
      if(!field)return [];
      const lat=Math.round(Number(field.lat)*10)/10, lon=Math.round(Number(field.lon)*10)/10;
      const key=lat+","+lon;
      if(!forecasts.has(key) && forecasts.size<6)forecasts.set(key,rainForecast({lat,lon}));
      const rain=await forecasts.get(key)?.catch(()=>null);
      if(!rain)return [];
      const clock=lotClock({id:lot.id,lat,lon,tonnes:Number(lot.tonnes),moisture:Number(lot.moisture),
        stored_since:lot.stored_since instanceof Date?lot.stored_since.toISOString():String(lot.stored_since),storage_cover:String(lot.storage_cover)},rain.mm);
      const knownPrice=current.records.bids.find(bid=>bid.listing_id===lot.id && bid.state==="open" && Date.parse(String(bid.expires_at))>Date.now());
      return clock ? [[lot.id,{...clock,salePrice:knownPrice?Number(knownPrice.price)*(1-clock.lossPercent/100):undefined}]] : [];
    }));
    return Response.json(Object.fromEntries(results.flat()),{headers});
  } catch(error) {
    if (!(error instanceof ProviderError)) console.error("Workspace read failed", error instanceof Error ? error.message : error);
    return failure(error);
  }
}

export async function POST(req:Request,ctx:{params:Promise<{action:string}>}) {
  try {
    sameOrigin(req);
    const {action}=await ctx.params;
    const demo=await demoAccount();
    const hosted=demo?null:await session();
    const raw=await req.json().catch(() => null);
    if(action==="read-notifications") {
      if(demo){await demoWorkflow(demo,action,null);return Response.json({ok:true});}
      const result=await hosted!.client.rpc("mark_notifications_read");
      if(result.error) throw new ProviderError("Could not update notifications.",502);
      return Response.json({ok:true});
    }
    if(action==="priority"){
      const input=z.object({requirementId:z.uuid()}).safeParse(raw);
      if(!input.success)throw new ProviderError("Choose a procurement requirement.",400);
      const member=demo??await profile(hosted!.client,hosted!.user.id);
      if(member.role!=="buyer")throw new ProviderError("This view is available to buyers.",403);
      const current=demo?await demoWorkspace(demo):await workspace(hosted!.client,member.id);
      const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
      const requirement=current.records.requirements.find(row=>row.id===input.data.requirementId&&(row.deadline instanceof Date?row.deadline.toISOString():String(row.deadline)).slice(0,10)>=today);
      if(!requirement)throw new ProviderError("This requirement is no longer available.",404);
      const {buyerPriority}=await import("@/lib/buyer-priority");
      return Response.json({signals:await buyerPriority(requirement,current.records.supply)},{headers:{"Cache-Control":"private, no-store"}});
    }
    if(action==="pool"){
      const input=z.object({requirement_id:z.uuid(),expires_at:z.iso.datetime(),offers:z.array(z.object({listing_id:z.uuid(),price:z.number().positive().max(1000000)})).min(2).max(200)}).safeParse(raw);
      if(!input.success)throw new ProviderError("Check the proposed load and offer expiry.",400);
      if(demo)return Response.json({id:await demoWorkflow(demo,action,input.data)});
      const result=await hosted!.client.rpc("offer_pool",{p:input.data});
      if(result.error)throw new ProviderError(result.error.code==="P0001"?result.error.message:"These lots could not all be offered. Refresh the available supply.",409);
      return Response.json({id:result.data});
    }
    if(action==="advisor") {
      const input=z.object({id:z.uuid(),cost:z.number().min(0).max(1000000)}).safeParse(raw);
      if(!input.success) throw new ProviderError("Select an offer and enter your costs per tonne.",400);
      if(demo){
        const {bid,history}=await demoBidHistory(demo,input.data.id);
        const prices=Array.from(new Map(history.reverse().map(row=>[row.buyer,Number(row.price)])).values());
        return Response.json(advice(Number(bid.price),input.data.cost,new Date(bid.expires_at).toISOString(),prices));
      }
      const {client,user}=hosted!;
      const {data,error}=await client.from("bids").select("*").eq("id",input.data.id).eq("farmer",user.id).maybeSingle();
      if(error || !data) throw new ProviderError("Offer not found.",404);
      const history=await client.from("bids").select("price,buyer").eq("listing_id",data.listing_id).eq("farmer",user.id)
        .eq("state","declined").neq("id",data.id).neq("buyer",data.buyer).gte("created_at",new Date(Date.now()-30*86400000).toISOString()).order("created_at",{ascending:false}).limit(100);
      if(history.error) throw new ProviderError("Offer history could not be loaded.",502);
      const prices=Array.from(new Map((history.data ?? []).reverse().map(row=>[row.buyer,Number(row.price)])).values());
      return Response.json(advice(Number(data.price),input.data.cost,data.expires_at,prices));
    }
    if(action==="assistant") {
      const input=z.object({
        question:z.string().trim().min(2).max(1000),
        language:voiceLanguage,
        position:z.object({lat:z.number().min(6).max(38),lon:z.number().min(67).max(98)}).optional(),
        previous:z.array(z.object({role:z.enum(["user","assistant"]),content:z.string().max(600)})).max(4).optional(),
      }).safeParse(raw);
      if(!input.success) throw new ProviderError("Enter a question of up to 1,000 characters.",400);
      const current=demo?await demoWorkspace(demo):await workspace(hosted!.client,hosted!.user.id);
      const records=workspaceFacts(current);
      const field=current.records.fields?.[0];
      const fieldLocation=field?{lat:Number(field.lat),lon:Number(field.lon)}:null;
      const position=input.data.position??fieldLocation;
      const requirement=current.records.requirements?.find(item=>Date.parse(String(item.deadline))+86400000>Date.now());
      const wantsPriority=/priority|first|urgent|rain|fire|spoila|collect|heat|पहले|बारिश|आग|ਪਹਿਲਾਂ|ਮੀਂਹ|ਅੱਗ|पाऊस|आधी/.test(input.data.question.toLowerCase());
      const [forecast,priority]=await Promise.all([
        position?(await import("@/lib/forecast")).rainForecast(position).then(data=>({
          location:input.data.position?"Current device location":field?.place, totalRainMm:data.mm, window:data.window, source:data.source, through:data.to,
        })).catch(()=>null):null,
        current.member.role==="buyer"&&requirement&&wantsPriority
          ?(await import("@/lib/buyer-priority")).buyerPriority(requirement,current.records.supply).catch(()=>null)
          :null,
      ]);
      const answer=await sarvamAnswer(current.member.id,{
        question:input.data.question,previous:input.data.previous,language:voiceLanguages[input.data.language].name,
        role:current.member.role,demo:Boolean(demo),records,forecast,priority,
      },saathiInstructions);
      return Response.json({answer});
    }
    if(Object.hasOwn(tableSchemas,action)) {
      const table=action as keyof typeof tableSchemas;
      const input=tableSchemas[table].safeParse(raw);
      if(!input.success) throw new ProviderError("Check the required fields and enter valid values.",400);
      const member=demo??await profile(hosted!.client,hosted!.user.id);
      if(member.role!==({fields:"farmer",requirements:"buyer",vehicles:"logistics"} as const)[table]) throw new ProviderError("You don’t have access to this action.",403);
      if(demo)return Response.json({id:await demoInsert(demo,table,input.data)},{status:201});
      const {data,error}=await hosted!.client.from(table).insert({...input.data} as Record<string, string|number>).select("id").single();
      if(error) throw new ProviderError("This record could not be saved. Check the details and any existing records.",409);
      return Response.json({id:data.id},{status:201});
    }
    if(Object.hasOwn(workflowSchemas,action)) {
      const input=workflowSchemas[action as keyof typeof workflowSchemas].safeParse(raw);
      if(!input.success) throw new ProviderError("Check the required fields and enter valid values.",400);
      if(demo)return Response.json({id:await demoWorkflow(demo,action,input.data)});
      const {data,error}=await hosted!.client.rpc("workflow",{action,p:input.data});
      if(error) throw new ProviderError(error.code==="P0001" ? error.message : "This record could not be changed. Refresh and check its current status.",409);
      return Response.json({id:data});
    }
    throw new ProviderError("Unknown workspace request.",404);
  } catch(error) {
    if(error instanceof Error && "code" in error && typeof error.code==="string"){
      if(error.code==="P0001")return failure(new ProviderError(error.message,409));
      if(["23505","23514","23503","P0002"].includes(error.code))return failure(new ProviderError("This record could not be changed. Check the details and current status.",409));
    }
    return failure(error);
  }
}
