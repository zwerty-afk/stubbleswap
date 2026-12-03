import {demoWorkspace} from "@/lib/demo-workspace";
import {demoAccount} from "@/lib/demo-auth";
import Link from "next/link";
import {redirect} from "next/navigation";
import {session} from "@/lib/supabase";
import {profile,workspace,type WorkspaceData} from "@/lib/workspace";
import {ProviderError} from "@/lib/provider";
import {Workspace} from "@/components/workspace";

export const metadata={title:"Workspace"};
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{assistant?:string}>}) {
  const showAssistant=(await searchParams).assistant==="1";
  const demo=await demoAccount();
  const rolePath = { farmer: "/farmer", buyer: "/buyer", logistics: "/transport" } as const;
  const assistantQuery = showAssistant ? "?assistant=1" : "";
  const hosted = demo ? null : await session().catch(() => null);
  if (!demo && !hosted) redirect("/signin" + assistantQuery);
  let initial:WorkspaceData;
  try {
    const member = demo ?? await profile(hosted!.client, hosted!.user.id);
    if (member.role !== "admin") redirect(rolePath[member.role] + assistantQuery);
    initial = demo ? await demoWorkspace(demo) : await workspace(hosted!.client, hosted!.user.id);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT")) throw error;
    return <div className="narrow page-space"><section className="panel padded"><h1>Workspace unavailable</h1><p>{error instanceof ProviderError?error.message:"Workspace setup could not be reached."}</p><Link className="button button-dark" href="/signin">Go to sign in</Link></section></div>;
  }
  return <Workspace key={showAssistant?"assistant":"overview"} initial={initial} demo={Boolean(demo)} showAssistant={showAssistant} assistantReady={Boolean(process.env.GEMINI_API_KEY?.trim())}/>;
}
