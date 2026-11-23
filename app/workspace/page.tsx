import {demoWorkspace} from "@/lib/demo-workspace";
import {demoAccount} from "@/lib/demo-auth";
import Link from "next/link";
import {redirect} from "next/navigation";
import {session} from "@/lib/supabase";
import {workspace,type WorkspaceData} from "@/lib/workspace";
import {ProviderError} from "@/lib/provider";
import {Workspace} from "@/components/workspace";

export const metadata={title:"Workspace"};
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{assistant?:string}>}) {
  const showAssistant=(await searchParams).assistant==="1";
  const demo=await demoAccount();
  let initial:WorkspaceData;
  try {
    if(demo)initial=await demoWorkspace(demo);
    else {
      const {client,user}=await session();
      initial=await workspace(client,user.id);
    }
  } catch(error) {
    if(error instanceof ProviderError&&error.status===401) redirect(showAssistant?"/sign-in?assistant=1":"/sign-in");
    return <div className="narrow page-space"><section className="panel padded"><h1>Workspace unavailable</h1><p>{error instanceof ProviderError?error.message:"Workspace setup could not be reached."}</p><div className="hero-actions"><Link className="button button-dark" href="/sign-in">Go to sign in</Link><Link className="button button-white" href="/intelligence">Open live map</Link></div></section></div>;
  }
  return <Workspace key={showAssistant?"assistant":"overview"} initial={initial} demo={Boolean(demo)} showAssistant={showAssistant} assistantReady={Boolean(process.env.GEMINI_API_KEY?.trim())}/>;
}
