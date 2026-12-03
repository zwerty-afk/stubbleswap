import { createFileRoute } from "@tanstack/react-router";
import { PublicNav } from "@/components/app/PublicNav";
import { useEffect, useState } from "react";
import { CertificateCard } from "@/components/app/CertificateCard";
import { request } from "@/lib/stubbleswap/api";
import type { Certificate } from "@/lib/stubbleswap/records";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/verify")({ head: () => meta("Verify a certificate", "Check a Clean Field Certificate by its reference number."), component: Verify });
function Verify() {
  const [q, setQ] = useState(() => new URLSearchParams(location.search).get("ref") ?? "");
  const [hit, setHit] = useState<Certificate | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function verify() {
    const ref = q.trim();
    if (!ref) return;
    setBusy(true); setHit(null); setMessage("");
    try {
      const data = await request<{ id: string; status: "verified" | "revoked" | "expired"; public_summary: string; issued_at: string; expires_at: string }>("/api/certificates/" + encodeURIComponent(ref));
      setHit({ ref: data.id, status: data.status === "verified" ? "valid" : data.status, issuedOn: data.issued_at.slice(0, 10),
        validUntil: data.expires_at.slice(0, 10), village: data.public_summary, farmer: "", lotId: "" });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification is unavailable."); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (q) void verify(); }, []);
  return (
    <><PublicNav /><main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-4xl">Verify a Clean Field Certificate</h1>
      <p className="mt-2 text-muted-foreground">Certificates are issued after an administrator reviews collection and field evidence. They are not automatic satellite proof.</p>
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
        <label className="block text-sm">Reference number<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Paste the certificate ID" className="mt-1 block h-11 w-full rounded-md border bg-card px-3 font-mono" /></label>
        <button type="submit" disabled={busy || !q.trim()} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">{busy ? "Checking…" : "Check certificate"}</button>
      </form>
      {message && <p role="alert" className="mt-4 text-sm text-muted-foreground">{message}</p>}
      {hit && <div className="mt-5"><CertificateCard c={hit} /></div>}
    </main></>
  );
}
