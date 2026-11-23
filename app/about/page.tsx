import Link from "next/link";
import {Sprout} from "lucide-react";
import {db} from "@/lib/supabase";
export const metadata={title:"About"};
export const dynamic="force-dynamic";
export default async function Page(){
  let active:number|null=null;
  try {
    const {data,error}=await (await db()).rpc("verified_collection_count");
    if(!error && data!==null) active=Number(data);
  } catch { /* Keep the public page available when the registry is offline. */ }
  return <div className="container page-space"><div className="page-heading"><div><div className="section-eyebrow"><Sprout size={18}/> Our mission</div><h1>Give crop residue a second life.</h1><p>StubbleSwap connects farmers, biomass buyers and transport providers across India.</p></div></div>
  <div className="panel padded info-block"><h2>From field to industry</h2><p>Farmers list residue and review offers. Buyers publish requirements for crop type, quantity, moisture, price and pickup radius. A transport provider can then handle the collection.</p></div>
  <div className="panel padded info-block"><h2>Track verified collections</h2><div className="stat-number">{active===null?"—":active.toLocaleString("en-IN")}</div><p className="muted">{active===null?"The certificate registry is unavailable.":"Collections with active certificates."}</p></div>
  <div className="panel padded info-block"><h2>Explore field conditions</h2><p>The live map combines NASA thermal detections, Copernicus catalogue records and current weather. Farmers can use the earnings calculator with their own buyer prices and collection costs.</p><div className="hero-actions"><Link href="/intelligence" className="button button-dark">Open live map</Link></div></div></div>;
}
