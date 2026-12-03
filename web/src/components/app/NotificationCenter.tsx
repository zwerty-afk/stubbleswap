import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Handshake, ShieldCheck, Truck, X } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const inboxId = useId();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      bell.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <div ref={container} className="relative shrink-0">
    <button ref={bell} type="button" aria-label="Notifications" aria-controls={open ? inboxId : undefined} aria-expanded={open}
      onClick={() => setOpen((visible) => !visible)} className="relative grid size-9 place-items-center rounded-lg border bg-card hover:bg-accent">
      <Bell className="size-4" />
      {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />}
    </button>
    {open && <section id={inboxId} aria-label="Notification inbox"
      className="fixed inset-x-3 top-14 z-10 flex max-h-[min(19rem,45dvh)] flex-col overflow-hidden rounded-xl border bg-card shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-88">
    <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold">Notifications</h2>
        {unread > 0 && <p className="text-xs text-muted-foreground">{unread} unread</p>}
      </div>
      {unread > 0 && <button type="button" className="min-h-9 rounded px-2 text-xs font-medium text-primary hover:bg-accent" disabled={marking} onClick={async () => {
        setMarking(true);
        try { await mutate("read-notifications", {}); } finally { setMarking(false); }
      }}>{marking ? "Marking…" : "Mark all as read"}</button>}
      <button type="button" aria-label="Close notifications" onClick={() => { setOpen(false); bell.current?.focus(); }}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
    </div>
    {!events.length && <p className="px-3 py-4 text-sm text-muted-foreground">You’re all caught up.</p>}
    <ul className="min-h-0 divide-y overflow-y-auto overscroll-contain px-2">{events.slice(0, 20).map((event) => {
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
        <Link to={destination} onClick={() => setOpen(false)} className="flex min-h-14 items-start gap-2 rounded-lg px-1.5 py-2.5 hover:bg-muted">
          <span className="relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon className="size-4" />
            {!event.seen_at && <span aria-label="Unread" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary" />}</span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{title}</span><span className="block text-xs text-muted-foreground">{detail}</span></span>
          <span className="max-w-24 shrink-0 text-right text-xs text-muted-foreground">{typeof event.created_at === "string" ? formatTime(event.created_at) : ""}</span>
        </Link>
      </li>;
    })}</ul>
    </section>}
  </div>;
}
