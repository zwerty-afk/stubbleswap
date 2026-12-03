import { useTranslate } from "@/lib/stubbleswap/locale";
import { useState } from "react";
import { openCheckout } from "../../../../lib/checkout-client";
import { post } from "@/lib/stubbleswap/api";
import { inr } from "@/lib/stubbleswap/market";
import { refreshWorkspace, short, useStore } from "@/lib/stubbleswap/store";
import { Button } from "@/components/ui/button";
import { Pill } from "./AppShell";

type Purpose = "advance" | "balance";
type Order = { simulated: true; amount: number } | { key: string; orderId: string; amount: number };

export function PaymentPanel() {
  const t = useTranslate();
  const contracts = useStore((s) => s.contracts);
  const payments = useStore((s) => s.payments);
  const canPay = useStore((s) => s.member?.role === "buyer");
  const demo = useStore((s) => s.demo);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  if (!contracts.length) return null;

  async function checkout(contract: string, purpose: Purpose) {
    setPending(true);
    setMessage("");
    try {
      const order = await post<Order>("/api/payments/order", { contract, purpose });
      if ("simulated" in order) {
        setMessage("Demo payment recorded for " + inr(order.amount / 100) + ".");
        setPending(false);
        await refreshWorkspace();
      } else {
        await openCheckout(order, purpose, {
          submitted: () => {
            setMessage("Payment submitted. Waiting for confirmation from Razorpay.");
            setPending(false);
            void refreshWorkspace().catch(() => undefined);
          },
          dismissed: () => setPending(false),
        });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not open payment.");
      setPending(false);
    }
  }

  return <section className="mt-6 rounded-2xl border bg-card p-5">
    <h2 className="text-xl">{t("Pledge payments")}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{demo ? "Demo payments use sample funds." : "Razorpay test checkout."} An eligible pledge can receive a 20% advance, or 25% after pickup confirmation.</p>
    {message && <p className="mt-3 rounded-xl bg-accent p-3 text-sm" role="status">{message}</p>}
    <div className="mt-4 space-y-3">{contracts.map((contract) => {
      const rows = payments.filter((item) => item.contract_id === contract.id);
      return <article className="rounded-xl border p-4" key={contract.id}>
        <h3 className="font-medium">Agreement {short(contract.id)} · {inr(Number(contract.amount))}</h3>
        {rows.map((row) => <p key={row.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="capitalize">{String(row.purpose)}</span>{inr(Number(row.amount_paise) / 100)} <Pill tone={row.state === "captured" ? "ok" : "muted"}>{row.state === "captured" ? "Paid" : String(row.state)}</Pill>
        </p>)}
        {canPay && <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-primary">Payment options</summary>
          <p className="mt-2 text-muted-foreground">The balance requires delivery and a verified clean-field inspection.</p>
          <div className="mt-3 flex flex-wrap gap-2">{(["advance", "balance"] as const).map((purpose) => <Button type="button" key={purpose} size="sm" variant="outline"
            disabled={pending || rows.some((row) => row.purpose === purpose && row.state === "captured")} onClick={() => void checkout(contract.id,purpose)}>
            {purpose === "advance" ? "Test advance" : "Test balance"}
          </Button>)}</div>
        </details>}
      </article>;
    })}</div>
  </section>;
}
