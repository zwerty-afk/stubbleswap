import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { request, rolePath, type Member } from "@/lib/stubbleswap/api";
import { useTranslate } from "@/lib/stubbleswap/locale";
import { Logo } from "./Logo";
export function PublicNav() {
  const [role, setRole] = useState<Member["role"] | null>(null);
  const t = useTranslate();
  useEffect(() => {
    const controller = new AbortController();
    void request<{ role: Member["role"] }>("/api/auth/member", { signal: controller.signal }).then(({ role }) => setRole(role)).catch(() => undefined);
    return () => controller.abort();
  }, []);
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6 lg:gap-8">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="/#how" className="hover:text-foreground">How it works</a>
          <a href="/#farmers" className="hover:text-foreground">For farmers</a>
          <a href="/#buyers" className="hover:text-foreground">For buyers</a>
          <a href="/#transporters" className="hover:text-foreground">For transporters</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/intelligence" className="rounded-lg px-2 py-2 text-sm font-medium hover:bg-muted">Live map</Link>
          <Link to="/verify" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground xl:flex"><ShieldCheck className="size-4" /> Check a certificate</Link>
          {role ? <a href={rolePath[role]} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t("My workspace")}</a> : <>
          <Link to="/signin" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted sm:px-4">{t("Sign in")}</Link>
          <Link to="/signup" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-110">{t("Sign up")}</Link></>}
        </div>
      </div>
    </header>
  );
}
