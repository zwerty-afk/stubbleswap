import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHead } from "@/components/app/AppShell";
import { CertificateCard } from "@/components/app/CertificateCard";
import { useStore } from "@/lib/stubbleswap/store";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/farmer/certificates")({ head: () => meta("Clean Field Certificates", "Your reviewed Clean Field Certificates."), component: Certs });
function Certs() {
  const certs = useStore((s) => s.certificates);
  return (<>
    <PageHead eyebrow="Certificates" title="Clean Field Certificates">Issued after an administrator reviews your collection and field evidence. Anyone can check one using its reference number on the <Link to="/verify" className="underline">verification page</Link>.</PageHead>
    {!certs.length && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">Certificates will appear here after review.</p>}
    <div className="grid gap-4 md:grid-cols-2">{certs.map((c) => <CertificateCard key={c.ref} c={c} />)}</div>
  </>);
}
