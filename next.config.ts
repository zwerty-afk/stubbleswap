import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {"/*": ["./supabase/migrations/**/*.sql", "./node_modules/@electric-sql/pglite*/**/*"]},
  serverExternalPackages: ["@electric-sql/pglite","@electric-sql/pglite-postgis"],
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
