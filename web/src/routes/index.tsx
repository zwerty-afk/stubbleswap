import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, Camera, CalendarClock, CloudRain, Wheat, Building2, Truck, ShieldCheck, Handshake, Check, Layers, Mic, Satellite, Wallet } from "lucide-react";
import { PublicNav } from "@/components/app/PublicNav";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/")({ head: () => meta("Sell and buy crop residue", "StubbleSwap helps farmers sell crop residue and helps buyers collect it on time."), component: Home });

const steps = [
  { icon: Wheat, title: "List your residue", body: "Tell us the crop, rough quantity and where it's stored. Takes about two minutes." },
  { icon: Handshake, title: "Get fair offers", body: "Buyers nearby send offers. Accept, ask for a better price, or say no." },
  { icon: Truck, title: "We arrange pickup", body: "Track the truck from booking to delivery, just like a parcel." },
  { icon: ShieldCheck, title: "Get your certificate", body: "After collection is checked, receive a Clean Field Certificate." },
];

const showcases = [
  { icon: Mic, title: "Speak with Saathi", detail: "Ask in your language and hear an answer based on your own offers, pickups and weather.", role: "farmer" },
  { icon: Satellite, title: "Satellite-informed priority", detail: "Sort collection by clearance dates and spoilage, with nearby NASA thermal detections for context.", role: "buyer" },
  { icon: CloudRain, title: "Lower-rain pickup windows", detail: "See a window for loading from the live forecast at your location or saved field.", role: "transporter" },
  { icon: CalendarClock, title: "Spoilage-aware lot clock", detail: "Estimate when a stack may lose value and see whether a rain forecast calls for cover.", role: "farmer" },
  { icon: Layers, title: "Fair-share truckloads", detail: "Group nearby small lots and split the budget by the dry residue each farmer contributes.", role: "buyer" },
  { icon: Camera, title: "Residue photo check", detail: "Flag visible contamination or discoloration before a buyer sends a truck.", role: "farmer" },
  { icon: ShieldCheck, title: "Verifiable field evidence", detail: "Check a downloadable certificate tied to delivery evidence and a reviewed field inspection.", role: "farmer" },
  { icon: Wallet, title: "Pledge-backed advances", detail: "Try an advance linked to a clean-field pledge, with the balance gated by verified delivery and inspection.", role: "buyer" },
] as const;

function Home() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_70%_20%,var(--accent),transparent)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="rise">
            <h1 className="text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">Sell your crop residue. <span className="text-primary">Don't burn it.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">StubbleSwap connects farmers with buyers who need straw and stalks — with fair prices, pickup from your field and payment you can track.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" search={{ role: "farmer" }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5">I'm a farmer <ArrowRight className="size-4" /></Link>
              <Link to="/signup" search={{ role: "buyer" }} className="inline-flex items-center gap-2 rounded-xl border bg-card px-6 py-3.5 font-semibold transition hover:-translate-y-0.5">I'm a buyer</Link>
              <Link to="/signup" search={{ role: "transporter" }} className="inline-flex items-center gap-2 rounded-xl border bg-card px-6 py-3.5 font-semibold transition hover:-translate-y-0.5">I'm a transporter</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["Pickup from your field", "Payments you can track", "Verified buyers"].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-primary" /> {t}</li>)}
            </ul>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section id="how" className="border-y bg-card">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-3xl">How it works</h2>
          <p className="mt-2 text-muted-foreground">From field to factory in four simple steps.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="rise rounded-2xl border bg-background p-6 transition hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${i * 90}ms` }}>
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground"><s.icon className="size-5" /></span>
                <h3 className="mt-5 text-lg">{s.title}</h3><p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </div>))}
          </div>
        </div>
      </section>

      <section id="innovations" className="border-b bg-ink text-ink-foreground">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-3xl">Explore StubbleSwap</h2>
          <div className="mt-5 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
            {showcases.map(({ icon: Icon, title, detail, role }) => (
              <Link key={title} to="/signin" search={{ role }} className="group flex gap-3 rounded-xl py-5 transition hover:text-ember">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink-foreground/10 text-ember"><Icon className="size-5" /></span>
                <span><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-sm text-ink-muted">{detail}</span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6"><h2 className="text-3xl">Built for everyone in the supply chain</h2><p className="mt-2 text-muted-foreground">One platform, a different workspace for each of you.</p></section>
      <section className="mx-auto grid max-w-6xl gap-6 px-4 pt-10 pb-20 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
        <Audience id="farmers" role="farmer" icon={Wheat} title="For farmers" points={["See every offer and its deadline in one place", "Join neighbours to fill a truck when your lot is small", "Get reminders before rain or your clearing date"]} cta="Start selling" />
        <Audience id="buyers" role="buyer" icon={Building2} title="For buyers" points={["Find residue that meets your moisture and distance needs", "See which lots need collecting first, and why", "Book transport and follow every pickup live"]} cta="Start buying" />
        <Audience id="transporters" role="transporter" icon={Truck} title="For transporters" points={["Get pickup jobs near your route", "Combine several farms into one full trip", "Mark loaded and delivered with one tap"]} cta="Start driving" />
      </section>

      <footer className="border-t"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <span>© 2026 StubbleSwap</span>
        <div className="flex gap-5"><Link to="/verify" className="hover:text-foreground">Check a certificate</Link></div>
      </div></footer>
    </div>
  );
}

function Audience({ id, role, icon: Icon, title, points, cta }: { id: string; role: "farmer" | "buyer" | "transporter"; icon: typeof Wheat; title: string; points: string[]; cta: string }) {
  return (
    <div id={id} data-role={role} className="group flex scroll-mt-24 flex-col items-start rounded-3xl border bg-card p-8 transition duration-300 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/15">
      <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground transition duration-300 group-hover:scale-110 group-hover:rotate-6"><Icon className="size-6" /></span>
      <h2 className="mt-5 text-2xl">{title}</h2>
      <ul className="mt-4 grid w-full flex-1 gap-2.5 lg:auto-rows-fr">{points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-5 shrink-0 text-primary" />{p}</li>)}</ul>
      <Link to="/signup" search={{ role }} className="mt-6 inline-flex items-center gap-2 font-semibold text-primary">{cta} <ArrowRight className="size-4 transition group-hover:translate-x-1" /></Link>
    </div>
  );
}

function useCountUp(target: number, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function HeroPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const price = useCountUp(2200);
  const [accepted, setAccepted] = useState(false);
  function onMove(e: PointerEvent) {
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -12, y: ((e.clientX - r.left) / r.width - 0.5) * 14 });
  }
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={() => setTilt({ x: 0, y: 0 })} className="rise relative [perspective:1200px]" style={{ animationDelay: "150ms" }}>
      <div className="transition-transform duration-300 ease-out [transform-style:preserve-3d]" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}>
        <div className="float relative overflow-hidden rounded-2xl border bg-card p-5 shadow-2xl shadow-primary/15 [transform:translateZ(40px)]">
          <div aria-hidden className="sheen pointer-events-none absolute inset-0" />
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex size-2.5 rounded-full bg-primary" /></span>Example offer</p>
            <span className="rounded-full bg-warn px-2.5 py-0.5 text-xs font-medium text-warn-foreground">Expires in 2 days</span>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Malwa BioEnergy · Paddy straw · 4 tonnes</p>
          <p className="mt-1 text-4xl font-bold tabular-nums">₹{price.toLocaleString("en-IN")}<span className="text-base font-medium text-muted-foreground"> / tonne</span></p>
          <p className="text-sm text-muted-foreground">You'd get about ₹{(price * 4).toLocaleString("en-IN")}</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAccepted(true)} className="rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground transition hover:brightness-110 active:scale-95">{accepted ? <span className="inline-flex items-center gap-1.5"><Check className="size-4" /> Accepted</span> : "Accept"}</button>
            <button type="button" onClick={() => setAccepted(false)} className="rounded-xl border py-2.5 text-center text-sm font-semibold transition hover:bg-muted active:scale-95">Ask for more</button>
          </div>
        </div>
        <div className="float-slow absolute -bottom-20 -left-6 hidden w-64 rounded-2xl border bg-card p-4 shadow-xl lg:block [transform:translateZ(80px)]">
          <p className="flex items-center gap-2 text-sm font-semibold"><Truck className="size-4 text-primary" /> Pickup on the way</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><span className="progress block h-full rounded-full bg-primary" /></div>
          <p className="mt-2 text-xs text-muted-foreground">Confirmed · arriving Thursday</p>
        </div>
        <div className="float-slow absolute -top-5 -right-3 hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs shadow-lg lg:flex [transform:translateZ(60px)]"><Satellite className="size-3.5 text-primary" /> Live weather & field data</div>
      </div>
    </div>
  );
}
