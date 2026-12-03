import { createFileRoute } from "@tanstack/react-router";
import { LayoutDashboard, Wheat, Handshake, BadgeCheck } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";

export const Route = createFileRoute("/farmer")({ component: () => (
  <AppShell layout="tabs" role="farmer" nav={[
    { to: "/farmer", label: "Home", icon: LayoutDashboard },
    { to: "/farmer/listings", label: "Sell residue", icon: Wheat },
    { to: "/farmer/offers", label: "Offers", icon: Handshake },
    { to: "/farmer/certificates", label: "Certificates", icon: BadgeCheck },
  ]} />
) });
