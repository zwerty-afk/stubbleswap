import { createFileRoute } from "@tanstack/react-router";
import { Flame, Search, Layers, Truck, CalendarRange, ClipboardList } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";

export const Route = createFileRoute("/buyer")({ component: () => (
  <AppShell layout="sidebar" role="buyer" nav={[
    { to: "/buyer", label: "Priority procurement", icon: Flame },
    { to: "/buyer/needs", label: "My needs", icon: ClipboardList },
    { to: "/buyer/supply", label: "Matched supply", icon: Search },
    { to: "/buyer/pools", label: "Pooled purchases", icon: Layers },
    { to: "/buyer/pickups", label: "Transport & pickups", icon: Truck },
    { to: "/buyer/planning", label: "Collection planner", icon: CalendarRange },
  ]} />
) });
