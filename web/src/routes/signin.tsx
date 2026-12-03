import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/app/AuthForm";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/signin")({
  validateSearch: (s: Record<string, unknown>): { role?: "farmer" | "buyer" | "transporter" } => {
    const r = s["role"];
    return r === "farmer" || r === "buyer" || r === "transporter" ? { role: r } : {};
  },
  head: () => meta("Sign in", "Sign in to StubbleSwap as a farmer, buyer or transporter."),
  component: Page,
});
function Page() {
  const { role } = Route.useSearch();
  return <AuthForm mode="signin" initialRole={role ?? "farmer"} />;
}
