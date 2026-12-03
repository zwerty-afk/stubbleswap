import { Check } from "lucide-react";
import { pickupSteps, type PickupStep } from "@/lib/stubbleswap/market";
const labels: Record<PickupStep, string> = { assigned: "Assigned", confirmed: "Confirmed", picked_up: "Picked up", delivered: "Delivered", declined: "Declined" };
export function Timeline({ step }: { step: PickupStep }) {
  if (step === "declined") return <p className="text-sm text-muted-foreground">Pickup declined</p>;
  const at = pickupSteps.indexOf(step);
  return (
    <ol className="grid grid-cols-4" aria-label={`Pickup status: ${labels[step]}`}>
      {pickupSteps.map((s, i) => (
        <li key={s} className="relative flex flex-col items-start gap-1.5">
          <div className="flex w-full items-center">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 text-[10px] ${i <= at ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{i <= at ? <Check className="size-3" /> : i + 1}</span>
            {i < 3 && <span className={`h-0.5 flex-1 ${i < at ? "bg-primary" : "bg-border"}`} />}
          </div>
          <span className={`text-xs ${i === at ? "font-medium" : "text-muted-foreground"}`}>{labels[s]}</span>
        </li>
      ))}
    </ol>
  );
}
