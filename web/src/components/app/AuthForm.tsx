import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Wheat, Building2, Truck, Check, Handshake, ShieldCheck, Search, MapPin, PackageCheck, Route as RouteIcon, User, Phone, Lock, Home as HomeIcon } from "lucide-react";
import { Logo } from "./Logo";
import { VoiceFill } from "./VoiceFill";
import { Field } from "./Field";
import { Language } from "./Language";
import { useTranslate } from "@/lib/stubbleswap/locale";
import { startWorkspace, type Payload } from "@/lib/stubbleswap/store";
import { post, request, rolePath, type Member } from "@/lib/stubbleswap/api";

type Role = "farmer" | "buyer" | "transporter";
const roles = [
  { id: "farmer" as const, icon: Wheat, label: "Farmer", hint: "I want to sell residue" },
  { id: "buyer" as const, icon: Building2, label: "Buyer", hint: "I want to buy residue" },
  { id: "transporter" as const, icon: Truck, label: "Transporter", hint: "I collect and deliver" },
];
const backendRole = { farmer: "farmer", buyer: "buyer", transporter: "logistics" } as const;

export function AuthForm({ mode, initialRole }: { mode: "signin" | "signup"; initialRole: Role }) {
  const t = useTranslate();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>(initialRole);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [practice, setPractice] = useState(false);
  const up = mode === "signup";
  const [v, setV] = useState({ name: "", contact: "", password: "", village: "" });
  const [spoken, setSpoken] = useState<string[]>([]);
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    setV((previous) => ({ ...previous, [key]: value }));
    setSpoken((previous) => previous.filter((field) => field !== key));
  };
  function fillFromSpeech(fields: Record<string, unknown>) {
    const patch: Partial<typeof v> = {};
    if (typeof fields.name === "string") patch.name = fields.name;
    if (typeof fields.email === "string") patch.contact = fields.email;
    if (role === "farmer" && typeof fields.village === "string") patch.village = fields.village;
    setV((previous) => ({ ...previous, ...patch }));
    setSpoken(Object.keys(patch));
  }
  const submit = async (demo = false) => {
    setPending(true);
    setMessage("");
    try {
      const result = await post<{ signedIn: boolean; workspace?: Payload }>(
        "/api/auth/" + (demo ? "demo" : up ? "register" : "signin"),
        demo ? { role: backendRole[role] } : { email: v.contact.trim(), password: v.password, name: up ? v.name : undefined, role: backendRole[role], village: up && role === "farmer" ? v.village : undefined, demo: practice },
      );
      if (result.signedIn) {
        const target = demo || practice ? rolePath[backendRole[role]] : rolePath[(await request<{role: Member["role"]}>("/api/auth/member")).role];
        const assistant = new URLSearchParams(location.search).get("assistant") === "1";
        startWorkspace(result.workspace ? { ...result.workspace, demo: true } : undefined);
        if (target === "/workspace" || assistant) location.assign(target + (assistant ? "?assistant=1" : ""));
        else await navigate({ to: target });
        return;
      }
      setMessage("Check your inbox to confirm your email, then sign in.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <div data-role={role} className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between gap-3"><Logo /><Language /></div>
        <form className="rise m-auto w-full max-w-md py-10" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <h1 className="text-3xl">{t(up ? "Create your account" : "Welcome back")}</h1>
          <p className="mt-2 text-muted-foreground">{up ? "Choose how you'll use StubbleSwap." : "Sign in to see your offers and pickups."}</p>
          <fieldset className="mt-7"><legend className="text-sm font-medium">{t("I am a")}</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">{roles.map((r) => (
              <button type="button" key={r.id} onClick={() => setRole(r.id)} aria-pressed={role === r.id}
                className={`relative rounded-xl border p-3 text-left transition ${role === r.id ? "border-primary bg-accent ring-3 ring-primary/15" : "bg-card hover:border-foreground/20"}`}>
                {role === r.id && <Check className="absolute top-2 right-2 size-4 text-primary" />}
                <r.icon className="size-5 text-primary" /><p className="mt-2 text-sm font-semibold">{t(r.label)}</p><p className="text-xs text-muted-foreground">{t(r.hint)}</p>
              </button>))}</div></fieldset>
          {up && <div className="mt-5"><VoiceFill key={role} form="signup" onFields={fillFromSpeech}
            example={t(role === "farmer" ? "Say your name, email and village. Type your password below." : role === "buyer" ? "Say your company name and email. Type your password below." : "Say your name and email. Type your password below.")} /></div>}
          <div className="mt-5 space-y-4">
            {up && <Field label={role === "buyer" ? "Company name" : "Full name"} icon={User} required filled={spoken.includes("name")} value={v.name} onChange={set("name")} autoComplete={role === "buyer" ? "organization" : "name"} />}
            <Field label="Email address" icon={Phone} required filled={spoken.includes("contact")} type="email" value={v.contact} onChange={set("contact")} autoComplete="username" />
            <Field label="Password" icon={Lock} required type="password" value={v.password} onChange={set("password")} autoComplete={up ? "new-password" : "current-password"} />
            {up && role === "farmer" && <Field label="Village / district" icon={HomeIcon} filled={spoken.includes("village")} placeholder="e.g. Rampura, Sangrur" value={v.village} onChange={set("village")} />}
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={practice} onChange={(event) => setPractice(event.target.checked)} /> {t("Use a practice account")}</label>
          {message && <p role="status" className="mt-4 rounded-xl border bg-muted p-3 text-sm">{message}</p>}
          <button disabled={pending} className="mt-7 h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110">{pending ? "Please wait…" : up ? t("Sign up") : t("Sign in")}</button>
          <button type="button" disabled={pending} onClick={() => void submit(true)} className="mt-3 h-12 w-full rounded-xl border bg-card font-semibold text-primary transition hover:bg-accent">Try {roles.find((item) => item.id === role)?.label.toLowerCase()} demo</button>
          <p className="mt-5 text-center text-sm text-muted-foreground">{up ? "Already have an account? " : "New to StubbleSwap? "}
            <Link to={up ? "/signin" : "/signup"} search={{ role }} className="font-semibold text-primary">{up ? "Sign in" : "Create one"}</Link></p>
        </form>
      </div>
      <JourneyPanel role={role} />
    </div>
  );
}

const journeys: Record<Role, { title: string; steps: { icon: typeof Wheat; label: string; detail: string }[] }> = {
  farmer: { title: "From your field to a fair payment", steps: [
    { icon: Wheat, label: "List your residue", detail: "Paddy straw · 8 tonnes" },
    { icon: Handshake, label: "Offer received", detail: "₹2,200 / tonne" },
    { icon: Truck, label: "Pickup booked", detail: "Arriving Thursday" },
    { icon: ShieldCheck, label: "Clean Field Certificate", detail: "Issued after collection" },
  ] },
  buyer: { title: "Reliable supply, collected on time", steps: [
    { icon: Search, label: "Matching lots found", detail: "Within 45 km · ≤18% moisture" },
    { icon: Handshake, label: "Offer accepted", detail: "8 tonnes secured" },
    { icon: Truck, label: "Transport assigned", detail: "Pickup tomorrow" },
    { icon: PackageCheck, label: "Delivered & weighed", detail: "Ready for your plant" },
  ] },
  transporter: { title: "Clear jobs, simple routes", steps: [
    { icon: MapPin, label: "New pickup nearby", detail: "Rampura · 12 km" },
    { icon: RouteIcon, label: "Route planned", detail: "3 farms, one trip" },
    { icon: Truck, label: "Loaded & on the way", detail: "8.2 tonnes on board" },
    { icon: PackageCheck, label: "Delivered", detail: "Payment released" },
  ] },
};

function JourneyPanel({ role }: { role: Role }) {
  const j = journeys[role];
  return (
    <div className="relative hidden overflow-hidden border-l bg-muted/40 lg:block">
      <div aria-hidden className="paper-grain absolute inset-0 opacity-70" />
      <div aria-hidden className="hero-orb absolute -top-20 -right-20 size-96 rounded-full" />
      <div className="relative flex h-full flex-col justify-center px-14 py-12">
        <p className="text-sm font-semibold text-primary">How it works for you</p>
        <h2 className="mt-2 max-w-sm text-3xl">{j.title}</h2>
        <ol key={role} className="relative mt-10 max-w-sm space-y-4">
          <span aria-hidden className="absolute top-6 bottom-6 left-[1.6rem] w-px overflow-hidden bg-border"><span className="journey-line block w-full bg-primary" /></span>
          {j.steps.map((st, i) => (
            <li key={st.label} className="journey-step relative flex items-center gap-4 rounded-2xl border bg-card p-3.5 shadow-sm" style={{ animationDelay: `${i * 140}ms` }}>
              <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><st.icon className="size-5" /></span>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{st.label}</span><span className="block truncate text-xs text-muted-foreground">{st.detail}</span></span>
              <Check className="journey-check ml-auto size-4 shrink-0 text-primary" style={{ animationDelay: `${i * 600 + 600}ms` }} />
            </li>))}
        </ol>
      </div>
    </div>
  );
}
