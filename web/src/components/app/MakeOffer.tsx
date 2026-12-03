import { useTranslate } from "@/lib/stubbleswap/locale";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { actions, hasActiveOffer, offerExpiry, short, useStore } from "@/lib/stubbleswap/store";
import { formatTime } from "@/lib/stubbleswap/live";
import { inr, type Lot } from "@/lib/stubbleswap/market";

export function MakeOffer({ lot, requirementId, price, variant = "default" }: { lot: Lot; requirementId: string; price: number; variant?: "default" | "outline" }) {
  const t = useTranslate();
  const requirement = useStore((state) => state.requirements.find((q) => q.id === requirementId));
  const active = useStore((state) => state.offers.some((offer) => offer.lotId === lot.id && hasActiveOffer(offer)));
  const [open, setOpen] = useState(false);
  const [p, setP] = useState(String(price));
  const [pending, setPending] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(value) => { if (value) setP(String(price)); if (!pending) setOpen(value); }}>
      <DialogTrigger asChild><Button size="sm" variant={variant} disabled={!requirement || active}>{active ? "Offer active" : t("Make offer")}</Button></DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>Offer for {short(lot.id)} · {lot.farmer}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="space-y-1">Price ₹/t<input value={p} onChange={(e) => setP(e.target.value)} inputMode="decimal" className="h-10 w-full rounded-md border bg-card px-3" /></label>
          <label className="space-y-1">Tonnes<input value={lot.tonnes} readOnly className="h-10 w-full rounded-md border bg-muted px-3" /></label>
        </div>
        <p className="text-sm text-muted-foreground">Total {inr(Number(p) * lot.tonnes || 0)} · whole lot{requirement && " · expires " + formatTime(offerExpiry(requirement.deadline)) + " IST"}</p>
        <DialogFooter><Button disabled={pending || !(Number(p) > 0)} onClick={async () => {
          if (!requirement) return;
          setPending(true);
          const saved = await actions.makeOffer(lot.id, requirement, Number(p));
          if (saved) setOpen(false);
          setPending(false);
        }}>{t("Send offer")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
