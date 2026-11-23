# StubbleSwap implementation report

The local Next.js production build serves the public site and live India intelligence. The application contains working database logic for the path from field and residue listing to buyer offer, pickup, delivery review and certificate. The local app is connected to the migrated hosted Supabase project. Vercel deployment remains pending.

## Feature status

| Feature | Status | Data source | Verification |
|---|---|---|---|
| Satellite intelligence | Live catalogue browsing implemented. Cloud-screened point-level NDVI and NBR implemented. Field-wide crop classification remains open | Copernicus Sentinel-1 and Sentinel-2 public catalogue, MapTiler satellite basemap | App API returned four records from each Sentinel mission for the Nashik check |
| Residue estimation | User-input calculator implemented. Satellite-derived tonnes and village aggregation remain open | User-provided area, yield, ratio and efficiency | Unit tested |
| Burn-risk radar | Nationwide near-real-time thermal map and local exposure index implemented. Historical village trends and validated risk prediction remain open | NASA FIRMS NOAA-20 VIIRS and OpenWeather | App API returned 1,018 observations at test time and a local score for Nashik |
| Buyer matching | Crop, quantity, moisture, deadline and radius filters with optional road distance and rate inputs | Supabase listings and requirements, OSRM-compatible provider | Marketplace access and offer constraints tested locally. Live OSRM call returned a route in Maharashtra |
| Economic calculator | Implemented with gross sales, collection and haulage costs, break-even price and net proceeds | User inputs | Unit tested |
| Price advisor | Deadline and cost rules with comparable-bid safeguards. Forecast probabilities remain unavailable | Permission-scoped platform bids | Unit tested. Hosted bid history remains empty until members use the platform |
| Clean Field Pledge | Field-backed pledge and advance eligibility rules implemented | Supabase | Local database lifecycle passed |
| Payment workflow | Razorpay Test Mode order and signed webhook code implemented. Payment gateway keys required | Razorpay and Supabase | Database reservation, capture replay and balance calculation passed. Gateway checkout and webhooks need live integration testing with test keys |
| Logistics tracking | Vehicle registration, pickup assignment and status transitions implemented. Delivery evidence is a reference entered by the provider | Supabase | Local database lifecycle passed |
| Clean Field Certificate | Administrator review, issuance, expiry and revocation implemented. Field-level satellite verification remains open | Delivery evidence references and Supabase registry | Local issuance, public privacy filtering and revocation passed |
| PDF and QR verification | Public lookup and active-certificate PDF with QR implemented | Supabase registry and configured app URL | Lookup function tested in PostgreSQL. Browser download and phone QR scan remain unverified |
| AI assistant | Server-side Gemini request code implemented. API key required | Gemini and aggregate workspace counts | Type-checked. No active key was supplied |
| Admin workspace | Recent members, activity, pledges, collections, certificates and national map access | Supabase and live providers | Local database administer/issue/revoke authorization tested. Browser workflow remains unverified |
| Impact analytics | Live count of active certificates implemented. National environmental impact modeling remains open | Supabase certificate registry | Query present. Target project requires schema setup |
| Notifications | In-app inbox writes on offer, agreement, pickup and certificate transitions. Realtime changes refresh the workspace with polling fallback | Supabase | Triggers exercised by the local database lifecycle. Hosted subscriptions and external email delivery remain unverified |

## Verification and deployment

- TypeScript and the production build passed. Seven automated tests passed, including a PostgreSQL and PostGIS integration test covering the marketplace, collection, certificate and financial record transitions with role checks.
- The local app returned live results from MapTiler geocoding in Kerala, OpenWeather and OSRM in Maharashtra, national NASA FIRMS detections, and both Copernicus Sentinel catalogues.
- The hosted Supabase Auth endpoint accepted the supplied publishable key. The public certificate count returned HTTP 200 and the private profiles endpoint denied unauthenticated access. No marketplace records were seeded.
- Playwright tests are included for desktop and mobile. Public flows were retested using installed Chrome. Current browser results are recorded below.
- No AI-generated images, synthetic marketplace data, production seed data or demo users are included. Maps display actual map tiles. The test-only fixtures exist in the isolated test database.

## Release gaps

The hosted application needs a login-enabled Vercel project, rotated private credentials, Auth email setup and an end-to-end smoke test against its deployed origin. The app uses an explicit, labelled Test Mode checkout and has no live fund transfers.

Additional work is required for field polygon editing and satellite raster classification, authenticated imagery processing, a village and crop data programme, historical risk validation, automated evidence ingestion and file uploads, payout and partial refund reconciliation, email delivery, deeper analytics and full translation across supporting and administrative views. Those features are outside the locally verified release.

## Latest verification

Seven unit and database tests and eight desktop/mobile Chrome tests passed. The production build passed. The browser loaded six map tiles in a dedicated check. A live Sentinel-2 read near Nashik returned NDVI 0.763 and NBR 0.595 for an acquisition on 14 November 2026. The lot clock received an actual 24-hour precipitation forecast. Eight migrations are recorded on hosted Supabase, and 14 application tables have row-level security enabled. The final migration backfilled four profiles from existing signup roles. Five other Auth accounts had no recognized StubbleSwap signup role and remain outside the backfill.


## Hosted authentication

Hosted Supabase registration token generation, the app confirmation callback, password login, authenticated workspace loading and logout were tested for farmer, buyer and logistics roles with disposable accounts. Token generation exercised account creation and the profile trigger without sending an email. Public email delivery needs a verified custom SMTP sender and the final application callback URL allowlisted in Supabase Auth.


## Local demo workspace parity

Demo accounts use the hosted role-specific workspace and the same PostgreSQL migrations locally. A four-role integration test verified field and residue listing, pledges, offers, price advice, pickup, delivery, certificate issuance, notifications, and simulated advance and balance payments. Demo accounts do not require email delivery. Gemini output requires the API key.


## Innovation lab and demo scenarios

First workspace access creates a transactional sample scenario for each demo profile. Sample data includes available residue, an open offer, an assigned pickup, a completed collection, a certificate, and a simulated payment. The sample runs exclusively in the local demo database. All four roles were verified by signing out and signing back in. Chrome also verified the homepage entry, changing a rescue scenario cutoff, weighing and revealing two readings, downloading the commitment receipt, and mobile layout.
