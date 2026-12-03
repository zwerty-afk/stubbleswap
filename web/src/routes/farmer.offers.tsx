import { useTranslate } from "@/lib/stubbleswap/locale";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PaymentPanel } from "@/components/app/PaymentPanel";
import { PageHead, Pill } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { actions, short, useStore } from "@/lib/stubbleswap/store";
import { inr } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/farmer/offers")({ head: () => meta("Offers & agreements", "Accept, counter or decline buyer offers; accepted terms become agreements."), component: Offers });

function Offers() {
  const t = useTranslate();
  const offers = useStore((s) => s.offers);
  const [counter, setCounter] = useState<Record<string, string>>({});
  const open = offers.filter((o) => o.status === "pending" || o.status === "countered");
  const agreements = offers.filter((o) => o.status === "accepted");
  return (
    <>
      <PageHead eyebrow="Offers & agreements" title="Negotiate on your terms">Every offer has an expiry. Accept, counter with your price, or decline. Accepted terms become a sale agreement.</PageHead>
      <div className="space-y-4">{open.map((o) => { const last = o.rounds[o.rounds.length - 1]!; const yours = last.by === "farmer"; return (
        <article key={o.id} className="rounded-lg border bg-card p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div><p className="text-sm text-muted-foreground">{short(o.id)} · {short(o.lotId)} · {o.terms}</p><h2 className="text-2xl">{o.buyer}</h2>{o.poolId && <Pill tone="primary">Pooled offer</Pill>}</div>
            <Pill tone={o.expiresInDays <= 1 ? "fire" : "warn"}>Expires in {o.expiresInDays} day{o.expiresInDays === 1 ? "" : "s"}</Pill>
          </div>
          <ol className="mt-4 space-y-1.5 border-l-2 pl-4 text-sm">{o.rounds.map((r, i) => <li key={i}><b>{r.by === "buyer" ? o.buyer : "You"}</b> {i === 0 ? "offered" : "countered"} {inr(r.pricePerTonne)}/t for {r.tonnes} t</li>)}</ol>
          {yours ? <p className="mt-4 text-sm text-muted-foreground">Waiting for {o.buyer} to reply to your counter.</p> : (
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <Button onClick={() => actions.respond(o.id, "accept")}>{t("Accept")} {inr(last.pricePerTonne * last.tonnes)}</Button>
              <label className="text-sm">Counter price ₹/t<input aria-label={`Counter price for ${o.id}`} inputMode="numeric" value={counter[o.id] ?? ""} onChange={(e) => setCounter({ ...counter, [o.id]: e.target.value })} className="mt-1 block h-9 w-32 rounded-md border bg-card px-3" /></label>
              <Button variant="outline" disabled={!Number(counter[o.id])} onClick={() => actions.respond(o.id, "counter", Number(counter[o.id]))}>{t("Send counter")}</Button>
              <Button variant="ghost" onClick={() => actions.respond(o.id, "decline")}>{t("Decline")}</Button>
            </div>)}
        </article>); })}
        {open.length === 0 && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">No open offers.</p>}
      </div>
      <h2 className="mt-10 mb-3 text-2xl">{t("Agreements")}</h2>
      <div className="grid gap-4 md:grid-cols-2">{agreements.map((o) => { const r = o.rounds[o.rounds.length - 1]!; return (
        <article key={o.id} className="rounded-lg border-2 border-primary/30 bg-card p-5"><p className="text-xs tracking-widest text-primary uppercase">Sale agreement · {short(o.id)}</p>
          <p className="mt-2 text-xl">{o.buyer}</p><dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm"><dt className="text-muted-foreground">Lot</dt><dd>{short(o.lotId)}</dd><dt className="text-muted-foreground">Price</dt><dd>{inr(r.pricePerTonne)}/t</dd><dt className="text-muted-foreground">Quantity</dt><dd>{r.tonnes} t</dd><dt className="text-muted-foreground">Terms</dt><dd>{o.terms}</dd></dl></article>); })}</div>
    <PaymentPanel />
    </>
  );
}
