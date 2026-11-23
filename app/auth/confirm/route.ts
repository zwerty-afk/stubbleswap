import { applicationOrigin, db } from "@/lib/supabase";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin=applicationOrigin(req);
  const assistant=url.searchParams.get("assistant")==="1";
  const code = url.searchParams.get("code");
  const hash = url.searchParams.get("token_hash");
  if (code || hash) {
    try {
      const client = await db();
      const result = code ? await client.auth.exchangeCodeForSession(code) : await client.auth.verifyOtp({token_hash:hash!,type:"email"});
      if (!result.error) return NextResponse.redirect(new URL(assistant?"/workspace?assistant=1":"/workspace",origin));
    } catch { /* The sign-in page explains the unsuccessful verification. */ }
  }
  return NextResponse.redirect(new URL(assistant?"/sign-in?confirmation=failed&assistant=1":"/sign-in?confirmation=failed",origin));
}
