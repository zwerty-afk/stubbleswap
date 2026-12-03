import { Link, Outlet, type LinkProps } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { LogOut, Bell } from "lucide-react";

import { SaathiMark } from "./SaathiMark";
import { Logo } from "./Logo";
import { Language } from "./Language";
import { useLocale, useTranslate } from "@/lib/stubbleswap/locale";
import { post, RequestError, rolePath } from "@/lib/stubbleswap/api";
import { mutate, refreshWorkspace, useStore } from "@/lib/stubbleswap/store";
import { toast } from "sonner";
import type { AppRole } from "@/lib/stubbleswap/assistant-context";

const Assistant = lazy(() => import("./Assistant").then(({ Assistant }) => ({ default: Assistant })));

export interface NavItem { to: NonNullable<LinkProps["to"]>; label: string; icon: ComponentType<{ className?: string }> }

/** Farmers and transporters get a simple top bar with big tabs; buyers get a sidebar workspace. */
export function AppShell({ role, nav, layout }: { role: AppRole; nav: NavItem[]; layout: "tabs" | "sidebar" }) {
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).get("assistant") === "1");
  const [alerts, setAlerts] = useState(false);
  const [status, setStatus] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const locale = useLocale();
  const t = useTranslate();
  const member = useStore((s) => s.member);
  const demo = useStore((s) => s.demo);
  const notifications = useStore((s) => s.notifications);
  const roleMatches = member?.role === (role === "transporter" ? "logistics" : role);
  const load = async () => {
    setStatus("");
    setRefreshing(true);
    try { await refreshWorkspace(); }
    catch (error) {
      if (error instanceof RequestError && error.status === 401) {
        location.replace("/signin?role=" + role + (open ? "&assistant=1" : ""));
        return;
      }
      setStatus(error instanceof Error ? error.message : "Your workspace couldn't be loaded.");
    } finally { setRefreshing(false); }
  };
  useEffect(() => {
    void load();
    const refresh = () => { if (!document.hidden) void refreshWorkspace().catch(() => undefined); };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => {
    if (member && !roleMatches) location.replace(rolePath[member.role]);
  }, [member, roleMatches]);
  const signOut = async () => {
    try { await post("/api/auth/signout", {}); location.assign("/"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not sign out."); }
  };
  if (!member || !roleMatches) return (
    <div data-role={role} className="app-canvas min-h-screen p-6">
      <Logo />
      <div className="mx-auto mt-20 max-w-md rounded-2xl border bg-card p-6" role="status">
        <h1 className="text-xl">{status || (refreshing ? "Opening your workspace…" : "Loading workspace…")}</h1>
        {status && <button type="button" className="mt-4 rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={() => void load()}>Try again</button>}
      </div>
    </div>
  );
  const user = member.name;
  const initials = user.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const userMenu = (
    <div className="flex items-center gap-2 sm:gap-3">
      <Language />
      <button type="button" aria-label="Notifications" aria-expanded={alerts} onClick={() => {
        setAlerts(!alerts);
        if (!alerts && notifications.some((n) => n.read_at == null)) void mutate("read-notifications", {});
      }} className="relative grid size-9 shrink-0 place-items-center rounded-lg border bg-card">
        <Bell className="size-4" />{notifications.some((n) => n.read_at == null) && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />}
      </button>
      <div className="hidden items-center gap-2 min-[380px]:flex"><span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">{initials}</span>
        <span className="hidden text-sm font-medium lg:block">{user}</span></div>
      <button type="button" onClick={() => void signOut()} aria-label="Sign out" className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><LogOut className="size-4" /></button>
    </div>
  );
  const body = <div key={role} className="rise mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{demo && <p className="mb-4 rounded-xl border bg-card px-3 py-2 text-xs text-muted-foreground">Demo workspace · Example marketplace records</p>}
    {alerts && <section className="mb-4 rounded-xl border bg-card p-4 text-sm"><h2 className="font-semibold">Notifications</h2>
      {!notifications.length && <p className="mt-2 text-muted-foreground">You’re all caught up.</p>}
      {notifications.map((n) => <p className="mt-2 break-words" key={n.id}>{String(n.message ?? n.title ?? "Workspace update")}</p>)}
    </section>}<Outlet /></div>;

  return (
    <div data-role={role} className="app-canvas min-h-screen">
      {layout === "tabs" ? (
        <>
          <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6"><Logo /><div className="ml-auto">{userMenu}</div></div>
            <nav aria-label="Main" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 sm:px-6">
              {nav.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} activeOptions={{ exact: true }} className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                  activeProps={{ className: "!border-primary !text-primary" }}><Icon className="size-[18px]" /> {t(label)}</Link>
              ))}
            </nav>
          </header>
          {body}
        </>
      ) : (
        <div className="grid min-h-screen lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="sticky top-0 hidden h-screen flex-col bg-ink px-4 py-5 text-ink-foreground lg:flex">
            <Logo light />
            <p className="mt-1 ml-10 text-xs text-ink-muted">Buyer workspace</p>
            <nav aria-label="Main" className="mt-8 space-y-1">
              {nav.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} activeOptions={{ exact: true }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-muted transition hover:bg-ink-foreground/10 hover:text-ink-foreground"
                  activeProps={{ className: "!bg-primary !text-primary-foreground font-semibold shadow-lg shadow-primary/30" }}><Icon className="size-4 shrink-0" /> {t(label)}</Link>
              ))}
            </nav>
          </aside>
          <main className="min-w-0">
            <div className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-md">
              <div className="flex h-16 items-center justify-end gap-4 px-4 sm:px-6"><span className="mr-auto lg:hidden"><Logo /></span>{userMenu}</div>
              <nav aria-label="Workspace" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:hidden">
                {nav.map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} activeOptions={{ exact: true }} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground" activeProps={{ className: "!bg-accent !text-accent-foreground font-semibold" }}><Icon className="size-4" /> {t(label)}</Link>
                ))}
              </nav>
            </div>
            {body}
          </main>
        </div>
      )}

      {!open && (
        <button onClick={() => setOpen(true)} className="fixed right-4 bottom-4 z-30 flex items-center gap-2.5 rounded-full bg-ink py-2 pr-5 pl-2 sm:right-6 sm:bottom-6 text-sm font-semibold text-ink-foreground shadow-xl transition hover:-translate-y-0.5">
          <span className="rounded-full bg-ink-foreground p-1"><SaathiMark className="size-6" /></span> {t("Ask Saathi")}
        </button>
      )}
      {open && (
        <div role="dialog" aria-label="Ask Saathi" className="pop fixed right-4 bottom-4 z-50 h-[min(460px,calc(100dvh-2rem))] w-[min(330px,calc(100vw-2rem))] overflow-hidden rounded-2xl border shadow-2xl sm:right-6 sm:bottom-6">
          <Suspense fallback={<p className="h-full bg-card p-4 text-sm">Opening Saathi…</p>}><Assistant key={member.id} role={role} locale={locale} onClose={() => setOpen(false)} /></Suspense>
        </div>
      )}
    </div>
  );
}

export function PageHead({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  const t = useTranslate();
  return (
    <header className="page-hero relative mb-8 overflow-hidden rounded-3xl border p-6 sm:p-8">
      <div aria-hidden className="hero-orb pointer-events-none absolute -top-24 -right-16 size-72 rounded-full" />
      <div aria-hidden className="hero-orb pointer-events-none absolute -bottom-32 left-1/3 size-64 rounded-full opacity-60 [animation-delay:-4s]" />
      <div className="relative grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          {eyebrow && <p className="inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1 text-xs font-semibold text-primary shadow-sm backdrop-blur"><span className="size-1.5 rounded-full bg-primary" />{t(eyebrow)}</p>}
          <h1 className="mt-3 text-2xl sm:text-3xl lg:text-4xl">{t(title)}</h1>
          {children && <p className="mt-2 max-w-2xl text-muted-foreground">{children}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

export function Pill({ tone = "muted", children }: { tone?: "muted" | "ok" | "warn" | "fire" | "primary"; children: ReactNode }) {
  const c = { muted: "bg-muted text-muted-foreground", ok: "bg-ok text-ok-foreground", warn: "bg-warn text-warn-foreground", fire: "bg-fire text-fire-foreground", primary: "bg-accent text-accent-foreground" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
}

export function StatRow({ stats }: { stats: { label: string; value: string; hint?: string; icon: ComponentType<{ className?: string }> }[] }) {
  const t = useTranslate();
  return (
    <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((st, i) => (
        <div key={st.label} className="stat-tile group relative overflow-hidden rounded-2xl border bg-card p-4 sm:p-5" style={{ animationDelay: `${i * 80}ms` }}>
          <div aria-hidden className="absolute -top-8 -right-8 size-24 rounded-full bg-primary/10 transition duration-500 group-hover:scale-150" />
          <span className="relative grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground"><st.icon className="size-4" /></span>
          <p className="relative mt-3 text-2xl font-bold tabular-nums sm:text-3xl">{st.value}</p>
          <p className="relative text-sm font-medium">{t(st.label)}</p>
          {st.hint && <p className="relative text-xs text-muted-foreground">{st.hint}</p>}
        </div>))}
    </div>
  );
}
