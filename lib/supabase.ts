import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { credential, ProviderError } from "./provider";

export async function db() {
  const jar = await cookies();
  return createServerClient(credential("NEXT_PUBLIC_SUPABASE_URL"), credential("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: { getAll: () => jar.getAll(), setAll: values => {
      try { values.forEach(({name,value,options}) => jar.set(name,value,options)); } catch { /* Rendering cannot write cookies. */ }
    } },
  });
}

export async function session() {
  const client = await db();
  const result = await client.auth.getUser();
  if (result.error || !result.data.user) throw new ProviderError("Sign in to continue.", 401);
  return { client, user: result.data.user };
}

export function applicationOrigin(req:Request) {
  const requestUrl=new URL(req.url);
  const host=req.headers.get("host");
  // Next.js can normalize the listening hostname even when the browser used a
  // loopback alias. Use the actual Host on loopback and keep the deployed URL elsewhere.
  if(host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?$/i.test(host)
    && ["localhost","127.0.0.1","[::1]"].includes(requestUrl.hostname)){
    return new URL(requestUrl.protocol+"//"+host).origin;
  }
  return requestUrl.origin;
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || origin !== applicationOrigin(req)) throw new ProviderError("Request origin could not be verified.", 403);
}
