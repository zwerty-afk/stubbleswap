import { createClient } from "@supabase/supabase-js";
import { credential, ProviderError } from "./provider";
import type { DemoState } from "./demo-state";

function storageClient() {
  return createClient(credential("NEXT_PUBLIC_SUPABASE_URL"), credential("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function readDemoState(member: string) {
  const { data, error } = await storageClient().from("demo_snapshots").select("version,snapshot")
    .eq("member_id", member).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new ProviderError("Demo storage is temporarily unavailable. Please retry.");
  return data as { version: number; snapshot: DemoState } | null;
}

export async function saveDemoState(member: string, version: number, snapshot: DemoState) {
  const { data, error } = await storageClient().rpc("save_demo_snapshot", { member, expected: version, payload: snapshot });
  if (error) throw new ProviderError("Could not save your demo workspace. Please retry.");
  return Boolean(data);
}
