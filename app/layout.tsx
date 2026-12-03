import {cookies} from "next/headers";
import {demoAccount} from "@/lib/demo-auth";
import {session} from "@/lib/supabase";
import type { Metadata } from "next";
import {Header,Footer} from "@/components/shell";
import {LanguageProvider} from "@/components/language";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata:Metadata={title:{default:"StubbleSwap | A better future for every harvest",template:"%s | StubbleSwap"},icons:{icon:"/ui/stubbleswap.svg"},description:"Sell crop residue, find buyers and track collections across India."};
export default async function RootLayout({children}:{children:React.ReactNode}) {
  const jar=await cookies();
  const demo=jar.has("stubbleswap-demo")&&await demoAccount();
  const hosted=(!demo&&jar.getAll().some(cookie=>cookie.name.startsWith("sb-")))
    ?await session().then(()=>true).catch(()=>false):false;
  return <html lang="en"><body><LanguageProvider><a className="skip" href="#main-content">Skip to content</a><Header signedIn={Boolean(demo)||hosted}/><main id="main-content">{children}</main><Footer/></LanguageProvider></body></html>;
}
