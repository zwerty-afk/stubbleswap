import {SignIn} from "@/components/sign-in";
import {demoEnabled} from "@/lib/demo-auth";
export const metadata={title:"Sign in"};
export default async function Page({searchParams}:{searchParams:Promise<{join?:string;confirmation?:string;assistant?:string}>}) {
  const {join,confirmation,assistant}=await searchParams;
  return <SignIn allowDemo={await demoEnabled()} showAssistant={assistant==="1"} initialRole={["farmer","buyer","logistics"].includes(join ?? "") ? join : undefined} confirmationFailed={confirmation==="failed"}/>;
}
