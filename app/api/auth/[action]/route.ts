import { z } from "zod";
import { applicationOrigin, db, sameOrigin } from "@/lib/supabase";
import { demoSignIn, demoSignOut, startDemo } from "@/lib/demo-auth";
import { failure, ProviderError } from "@/lib/provider";

const account = z.object({email:z.email(),password:z.string().min(1).max(128),name:z.string().trim().min(2).max(100).optional(),role:z.enum(["farmer","buyer","logistics","admin"]).optional(),assistant:z.boolean().optional(),village:z.string().trim().max(160).optional(),demo:z.boolean().optional()});
export async function POST(req: Request, ctx: {params: Promise<{action:string}>}) {
  try {
    sameOrigin(req);
    const {action} = await ctx.params;
    if (action === "signout") {
      if(await demoSignOut())return Response.json({ok:true});
      const client=await db();
      const {error} = await client.auth.signOut({scope:"local"});
      if (error) throw new ProviderError("Could not sign out. Please retry.", 502);
      return Response.json({ok:true});
    }
    if(action==="demo"){
      const input=z.object({role:z.enum(["farmer","buyer","logistics","admin"])}).safeParse(await req.json().catch(()=>null));
      if(!input.success)throw new ProviderError("Choose a demo role.",400);
      const member=await startDemo(input.data.role);
      const workspace=member?await import("@/lib/demo-template").then(({getHostedDemo})=>getHostedDemo(member)).then(({snapshot})=>snapshot.workspace).catch(()=>undefined):undefined;
      return Response.json({signedIn:true,demo:true,workspace},{headers:{"Cache-Control":"no-store"}});
    }
    const input = account.safeParse(await req.json().catch(() => ({})));
    if (!input.success) throw new ProviderError("Enter a valid email and password.",400);
    if(action!=="register"&&action!=="signin")throw new ProviderError("Invalid account request.",400);
    if(input.data.demo){
      await demoSignIn(input.data,action==="register");
      return Response.json({signedIn:true,demo:true});
    }
    const client=await db();
    const {email,password,name,role,assistant,village} = input.data;
    if (action === "register") {
      if (!name || !role || role==="admin" || password.length < 8) throw new ProviderError("Enter your name and role, and choose a password of at least eight characters.",400);
      const confirmUrl=new URL("/auth/confirm",applicationOrigin(req));
      if(assistant)confirmUrl.searchParams.set("assistant","1");
      const {data,error} = await client.auth.signUp({email,password,options:{data:{name,role,village},emailRedirectTo:confirmUrl.href}});
      if(error){
        if(error.code==="email_address_not_authorized") {
          throw new ProviderError("Public signup is waiting for confirmation email setup. Existing verified accounts can still log in.",503);
        }
        if(error.status===429)throw new ProviderError("Too many attempts. Wait a little while and try again.",429);
        if(error.code==="weak_password"||error.code==="email_address_invalid")throw new ProviderError("Use a valid email address and a stronger password.",400);
        throw new ProviderError("Registration is temporarily unavailable. Please try again shortly.",503);
      }
      if(data.session)await demoSignOut();
      return Response.json({signedIn:!!data.session});
    }
    const {error} = await client.auth.signInWithPassword({email,password});
    if(error){
      if(error.code==="email_not_confirmed")throw new ProviderError("Confirm your email using the link in your inbox, then log in.",401);
      if(error.status===429)throw new ProviderError("Too many attempts. Wait a little while and try again.",429);
      if(error.status && error.status>=500)throw new ProviderError("Login is temporarily unavailable. Please try again shortly.",503);
      throw new ProviderError("Check your email and password.",401);
    }
    await demoSignOut();
    return Response.json({signedIn:true});
  } catch(error) { return failure(error); }
}
