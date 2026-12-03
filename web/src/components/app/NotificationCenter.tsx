import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Handshake, ShieldCheck, Truck } from "lucide-react";
import { formatTime } from "@/lib/stubbleswap/live";
import { inr } from "@/lib/stubbleswap/market";
import { mutate, short, useStore } from "@/lib/stubbleswap/store";
import type { AppRole } from "@/lib/stubbleswap/assistant-context";

const pickupTitles: Record<string, string> = {
  assigned: "Pickup assigned",
  confirmed: "Transporter confirmed pickup",
  declined: "Pickup declined",
  picked_up: "Residue collected",
  delivered: "Delivery recorded",
};

export function NotificationCenter({ role }: { role: AppRole }) {
  const workspace = useStore((value) => value);
  const events = workspace.notifications;
  const unread = events.filter((event) => !event.seen_at).length;
  const [marking, setMarking] = useState(false);
  return <section className="mb-5 rounded-xl border bg-card p-4 sm:p-5" aria-label="Notification inbox">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-semibold"><Bell className="size-4" /> Notifications{unread > 0 && <span className="text-sm font-normal text-muted-foreground">· {unread} unread</span>}</h2>
      {unread > 0 && <button type="button" className="min-h-9 rounded px-2 text-sm font-medium text-primary hover:bg-accent" disabled={marking} onClick={async () => {
        setMarking(true);
        try { await mutate("read-notifications", {}); } finally { setMarking(false); }
      }}>{marking ? "Marking…" : "Mark all as read"}</button>}
    </div>
    {!events.length && <p className="mt-2 text-sm text-muted-foreground">You’re all caught up.</p>}
    <ul className="mt-2 divide-y">{events.slice(0, 20).map((event) => {
      const category = String(event.category);
      const status = String(event.status);
      const subject = String(event.subject);
      const offer = workspace.offers.find((item) => item.id === subject);
      const pickup = workspace.pickups.find((item) => item.id === subject);
      const lastQuote = offer?.rounds.at(-1);
      const certificate = workspace.certificates.find((item) => item.ref === subject);
      const icon = category === "pickup" ? Truck : category === "certificate" ? ShieldCheck : Handshake;
      const Icon = icon;
      const title = category === "offer" ? status === "countered" ? "Counteroffer received" : status === "declined" ? "Offer declined" : "New price offer"
        : category === "agreement" ? "Sale agreement accepted"
        : category === "certificate" ? status === "revoked" ? "Certificate revoked" : "Clean Field Certificate issued"
        : pickupTitles[status] ?? "Pickup updated";
      const detail = lastQuote ? `${inr(lastQuote.pricePerTonne)}/t · ${lastQuote.tonnes} t` :
        pickup ? `${pickup.date} · ${pickup.vehicle ?? pickup.transporter ?? "Transport details pending"}` :
        certificate ? certificate.village : `Reference ${short(subject)}`;
      const destination = role === "transporter" ? "/transport"
        : role === "buyer" ? "/buyer/pickups"
        : category === "pickup" ? "/farmer"
        : category === "certificate" ? "/farmer/certificates" : "/farmer/offers";
      return <li key={event.id}>
        <Link to={destination} className="flex min-h-14 items-start gap-3 rounded-lg px-1 py-3 hover:bg-muted">
          <span className="relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon className="size-4" />
            {!event.seen_at && <span aria-label="Unread" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary" />}</span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{title}</span><span className="block text-xs text-muted-foreground">{detail}</span></span>
          <span className="max-w-24 shrink-0 text-right text-xs text-muted-foreground">{typeof event.created_at === "string" ? formatTime(event.created_at) : ""}</span>
        </Link>
      </li>;
    })}</ul>
  </section>;
}
