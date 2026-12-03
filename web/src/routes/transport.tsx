import { createFileRoute } from "@tanstack/react-router";
import { Truck } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";

export const Route = createFileRoute("/transport")({ component: () => (
  <AppShell layout="tabs" role="transporter" nav={[{ to: "/transport", label: "My pickups", icon: Truck }]} />
) });
