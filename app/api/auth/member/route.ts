import { demoAccount } from "@/lib/demo-auth";
import { failure } from "@/lib/provider";
import { session } from "@/lib/supabase";
import { profile } from "@/lib/workspace";

export async function GET() {
  try {
    const demo = await demoAccount();
    const member = demo || await session().then(({ client, user }) => profile(client, user.id));
    if (!member) throw new Error("Missing workspace profile");
    return Response.json({ role: member.role }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return failure(error);
  }
}
