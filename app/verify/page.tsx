import {Verify} from "@/components/verify";
export const metadata={title:"Verify a certificate"};
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}) {
  const {id}=await searchParams;
  return <Verify initialId={typeof id==="string"?id.slice(0,72):""}/>;
}
