import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { credential, ProviderError } from "./provider";

export async function reserveSignupVoice(req: Request) {
  if (!process.env.VERCEL) return "signup:local";

  const ip = req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ?? "";
  const key = credential("SUPABASE_SERVICE_ROLE_KEY");
  const hash = createHmac("sha256", key).update("signup-voice:" + (isIP(ip) ? ip : "unknown")).digest("hex");
  const client = createClient(credential("NEXT_PUBLIC_SUPABASE_URL"), key, { auth: { persistSession: false } });
  const { data, error } = await client.rpc("reserve_signup_voice", { client_hash: hash });
  if (error) throw new ProviderError("Voice fill is temporarily unavailable. You can type your details.");
  if (!data) throw new ProviderError("Voice fill is busy. Try again in a few minutes, or type your details.", 429);
  return "signup:" + hash;
}
