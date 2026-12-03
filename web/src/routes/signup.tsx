import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/app/AuthForm";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/signup")({
  validateSearch: (s: Record<string, unknown>): { role?: "farmer" | "buyer" | "transporter" } => {
    const r = s["role"];
    return r === "farmer" || r === "buyer" || r === "transporter" ? { role: r } : {};
  },
  head: () => meta("Sign up", "Sign up to StubbleSwap as a farmer, buyer or transporter."),
  component: Page,
});
function Page() {
  const { role } = Route.useSearch();
  return <AuthForm mode="signup" initialRole={role ?? "farmer"} />;
}
