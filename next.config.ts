import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  outputFileTracingIncludes: {"/*": ["./supabase/migrations/**/*.sql", "./demo/templates.json", "./node_modules/@electric-sql/pglite*/**/*"]},
  serverExternalPackages: ["@electric-sql/pglite","@electric-sql/pglite-postgis"],
  async redirects() {
    return [
      { source: "/favicon.ico", destination: "/ui/stubbleswap.svg", permanent: false },
      { source: "/sign-in", destination: "/signin", permanent: false },
      { source: "/workspace/demo", destination: "/signin", permanent: false },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: ["/", "/signin", "/signup", "/verify", "/intelligence", "/farmer/:path*", "/buyer/:path*", "/transport/:path*"]
        .map(source => ({ source, destination: "/ui/index.html" })),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key:"X-Content-Type-Options", value:"nosniff" },
      { key:"Referrer-Policy", value:"strict-origin-when-cross-origin" },
      { key:"X-Frame-Options", value:"DENY" },
      { key:"Permissions-Policy", value:"camera=(), microphone=(self), geolocation=(self)" },
    ] }];
  },
};
export default config;
