import { Download } from "lucide-react";
import { Pill } from "./AppShell";
import type { Certificate } from "@/lib/stubbleswap/records";

export function CertificateCard({ c }: { c: Certificate }) {
  const tone = c.status === "valid" ? "ok" : c.status === "revoked" ? "fire" : "warn";
  return (
    <article className="relative overflow-hidden rounded-lg border bg-card p-6 paper-grain">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">Clean Field Certificate</p><Pill tone={tone}>{c.status.replace("_", " ")}</Pill></div>
      <p className="mt-3 break-all font-mono text-base">{c.ref}</p>
      <p className="text-xl">{c.farmer}</p><p className="text-sm text-muted-foreground">{c.village}</p>
      <dl className="mt-3 grid grid-cols-2 text-sm"><dt className="text-muted-foreground">Issued</dt><dd>{c.issuedOn}</dd><dt className="text-muted-foreground">Valid until</dt><dd>{c.validUntil}</dd></dl>
      <a className="mt-3 block text-xs font-medium text-primary underline" href={`/verify?ref=${c.ref}`}>Verify this certificate</a>
      {c.status === "valid" && <a href={`/api/certificates/${c.ref}/pdf`} className="mt-3 flex items-center gap-1 text-sm font-medium text-primary"><Download className="size-4" /> Download PDF</a>}
    </article>
  );
}
