# StubbleSwap

StubbleSwap helps farmers across India list crop residue, compare offers, follow pickups and receive a certificate after delivery evidence is reviewed.

The Next.js application has English, Hindi and Punjabi public entry points and core farmer controls. Suppliers, buyers, transport providers and administrators work in separate Supabase-backed views. Real accounts start with empty workspaces. Optional demo accounts use an isolated database with sample records.

## Run locally

1. Use Node.js 22.13 or higher. Run `npm ci` from this directory.
2. Copy `.env.example` to `.env.local` and fill the relevant values locally.
3. Apply the Supabase migrations and configure Auth as described below.
4. Run `npm run dev` and open the address printed by Next.js. For a production-mode check, run `npm run build && npm start`.

The landing page, account screens and role workspaces are in `web/src`. The build compiles them into the same deployment as the Next.js API routes. Use `npm run build:ui` after editing the UI while Next.js is running.

The public calculator works without credentials. MapTiler supplies nationwide location search and satellite tiles. Leaflet renders them without a GPU and switches to OpenStreetMap if tiles fail. The bundled India outline remains selectable when both tile providers are unavailable. NASA FIRMS and OpenWeather have separate unavailable states. The Copernicus catalogue is public. Missing credentials and network errors leave unavailable features without fabricated data.

## Demo login

Enable demos with `STUBBLE_DEMO_AUTH=1`. On Vercel, also set `DEMO_SESSION_SECRET` to a random server secret and configure `SUPABASE_SERVICE_ROLE_KEY` for private demo storage. Choose a role under **Try a demo** on the sign-in or account creation screen. The workspace opens without an email or password. Demo records and payments are isolated from real accounts. Local demo records persist in `.demo-auth/`. Hosted demo records survive reloads and expire a day after the last save.

## Supabase setup

Use a development database for first-time validation. The project uses Supabase Auth, Realtime and PostgreSQL with the PostGIS extension in the `extensions` schema. Run the eight migrations in `supabase/migrations` in order using `supabase link --project-ref YOUR_PROJECT_REF` and `supabase db push`. Alternatively, run each migration once in order in the Supabase SQL editor. A Supabase API key alone does not grant SQL migration access. [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations)

Set the Auth Site URL and allow `https://YOUR_APP/auth/confirm` and your local callback, such as `http://127.0.0.1:3815/auth/confirm` for the preview. For confirmation across browsers or devices, set the confirmation email link in the Supabase template to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}`. Configure a verified custom SMTP sender before public registration. Supabase’s built-in mailer only sends to project team addresses. Supabase Auth can use Resend as that SMTP provider. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

New accounts may register as farmer, buyer or transport provider. To make a verified account an administrator, use a privileged SQL session:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR_VERIFIED_AUTH_USER_UUID'::uuid;
```

The profile trigger creates profiles for accounts registered after migration. The existing-profile migration backfills profiles for existing accounts that already have a farmer, buyer, or logistics role in their signup metadata. Check whether PostGIS was already installed elsewhere before applying the first migration. No demo users are created.

## AI assistant

Open **Ask Saathi** from a workspace. Set `SARVAM_API_KEY` in your server environment. Saathi uses DeepSeek V4.1 Flash via Sarvam by default and accepts written or spoken questions in 11 languages. It grounds answers in selected workspace records, available weather, and the last few turns. Recordings use Saaras and spoken replies use Bulbul. [Sarvam models](https://docs.sarvam.ai/api/getting-started/models)

## Voice fill and priority procurement

Choose **Or fill by voice** on a farmer field or listing form, or on the buyer requirement form. Saaras transcribes the recording, then Saathi suggests form values. Review the fields and select the location before saving.

In the buyer workspace, select a requirement in **Priority procurement**. Compatible lots are ordered by clearance date and estimated storage window. The card shows sources and available observation times. Thermal detections are regional context.

## Environment variables

| Variables | Purpose |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical app origin used in verification QR codes |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project and publishable client key |
| `NEXT_PUBLIC_MAPTILER_KEY` | Browser satellite tiles and server-side place search |
| `NASA_FIRMS_MAP_KEY` | NOAA-20 VIIRS near-real-time thermal detections with a NOAA-21 fallback and a labelled two-day window when today’s products are empty |
| `WEATHER_API_KEY` | OpenWeather current conditions and rain forecasts |
| `SARVAM_API_KEY`, `SARVAM_CHAT_MODEL` | Server-side chat, transcription and spoken replies, with an optional model override |
| `ROUTING_BASE_URL` | An HTTPS OSRM instance with India road coverage, including any base path |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Residue photo assessment and optional Gemini model override |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay Test Mode checkout and signed webhooks |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only demo snapshots and gateway payment updates |
| `COPERNICUS_CLIENT_ID`, `COPERNICUS_CLIENT_SECRET` | Reserved for future authenticated raster processing. Public catalogue search does not use them |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CRON_SECRET` | Reserved for a future background delivery pipeline. Auth email can be configured via Supabase SMTP now |

Set server secrets exclusively in your local ignore-listed environment file or your deployment’s secret settings. Restrict the MapTiler browser key to the domains that will serve the app.

## Deploy on Vercel

In an authenticated Vercel account, import this directory as a Next.js project or run `vercel link` from it. Select a Node.js version supported by this project, set the variables above in the required environments, and deploy a preview with `vercel deploy`. Public variables need to be present at build time. After validating the preview with the target Supabase project, deploy with `vercel deploy --prod`. The included Vercel config selects Mumbai for server functions. [Vercel CLI deployment](https://vercel.com/docs/projects/deploy-from-cli)

Verify account confirmation, sign-in, private role views, public certificate lookups and live map providers on the deployed domain. Use a dedicated Test Mode webhook endpoint pointed at `/api/payments/webhook`, subscribed to `payment.captured` and `refund.processed`. Order amounts are calculated by the server. Capture and full refund state only move after a signed gateway event validates the payment amount and currency. An interrupted order creation can require manual reconciliation. Initiate test refunds from the Razorpay dashboard. The code supports Test Mode checkout only and does not execute farmer payouts. [Razorpay security checklist](https://razorpay.com/security/checklist)

## API and data behavior

| Endpoint | Access | Behavior |
|---|---|---|
| `GET /api/live/hotspots` | Public | Latest NASA FIRMS VIIRS observations filtered to the India outline. Falls back to NOAA-21 or a labelled two-day window. Ten-minute upstream cache |
| `GET /api/live/places?q=…` | Public | Country-restricted MapTiler place search |
| `GET /api/live/weather?lat=…&lon=…` | Public | Current OpenWeather observations with timestamp |
| `GET /api/live/risk?lat=…&lon=…` | Public | Transparent local exposure index with four inputs. Uses weather and thermal detections within 25 km |
| `GET /api/live/sentinel?lat=…&lon=…` | Public | Sentinel-1 GRD and Sentinel-2 L2A catalogue metadata from the last 30 days |
| `GET /api/live/road?lat=…&lon=…&toLat=…&toLon=…` | Public | OSRM road distance and duration between stated coordinates |
| `POST /api/auth/{register,signin,signout}` | Same origin | Supabase account and session actions |
| `GET /api/workspace/data` | Authenticated | Role-scoped recent records, with private caching disabled |
| `POST /api/workspace/:action` | Authenticated, same origin | Validated domain actions with permission checks in PostgreSQL |
| `GET /api/certificates/:id` and `/pdf` | Public by certificate ID | Verification status and privacy-limited summary. Active records have a PDF with QR |
| `POST /api/payments/order` and `/webhook` | Buyer account or signed gateway request | Test order creation and verified payment events |

Market matching uses crop, moisture, quantity, deadline and collection radius to shortlist nearby records. Straight-line distance is labelled as such. The user can check an OSRM route and add transport and handling rates to see estimated proceeds or delivered cost. Buyer-visible supply locations are rounded for privacy. The price advisor uses only permission-scoped comparable platform offers and declines to forecast when the sample is insufficient.

NASA FIRMS detections are thermal observations. Revisit cadence, cloud and acquisition delays affect availability. The local exposure index is heuristic and has no validated agricultural burn prediction accuracy. Location catalogue results show satellite acquisition metadata. The residue calculator uses farmer-supplied area, yield, residue-to-grain ratio and recoverability parameters. The certificate confirms delivery evidence review only.

Sources and attribution

- [NASA FIRMS Area API](https://firms.modaps.eosdis.nasa.gov/api/area/) and [NASA FIRMS overview](https://firms.modaps.eosdis.nasa.gov/)
- [Copernicus OData catalogue](https://documentation.dataspace.copernicus.eu/APIs/OData.html)
- [MapTiler API](https://docs.maptiler.com/cloud/api/), [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) and [OpenWeather current weather](https://openweathermap.org/api/current)
- The bundled simplified India outline used for filtering is from the geoBoundaries gbOpen release, based on geoBoundaries and Wikimedia Commons data. Its source metadata lists CC0 1.0. It is a geographic filter and is not displayed as an official boundary. [Dataset metadata](https://www.geoboundaries.org/api/current/gbOpen/IND/ADM0/)

## Tests

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

For live browser tests on an existing local preview, set `PLAYWRIGHT_BASE_URL` and `TEST_LIVE_PROVIDERS=1` before running Playwright. The database integration test runs in memory and uses a minimal Supabase-compatible Auth and role harness, actual PostgreSQL with PostGIS, the checked-in migrations and temporary test inputs. It performs no writes to the hosted Supabase project.

See [Implementation report](IMPLEMENTATION.md) for verified behavior and release gaps.

## Storage, pooled offers and field evidence

Record a storage start date and covered or open storage when listing a lot. The planning clock combines initial moisture, stack age, storage cover and an eight-slot OpenWeather rain forecast. Its provisional loss coefficients are explicit in `lib/lots.ts`. The suggested date corresponds to a modelled 10% reduction in value. This heuristic requires local calibration against measured storage losses and actual prices. Older listings with missing storage metadata display an unavailable estimate.

Buyers can enter a truck capacity to see compatible lots within 15 km of one another. The load planner considers urgency first, respects capacity, and apportions quoted revenue by dry tonnes. Per-tonne bids are rounded to paise. Each farmer receives an independent offer and can decline. Pooling proposes a load and sends its offers transactionally. Transport still requires scheduling after acceptance.

Select a location in Live field map and choose **Read satellite pixel** to read reflectance directly from Sentinel-2 cloud-optimized GeoTIFFs. The service checks scene classification and maps the selected coordinates to each band's grid before computing NDVI and NBR. A single point cannot establish field-wide residue quantity or the absence of burning. [Earth Search Sentinel-2 collection](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a)

Eligible pledges receive a 20% Test Mode advance. A confirmed pickup with a vehicle raises the amount to 25%. This operational rule uses transport readiness. The balance requires delivery and an active certificate supported by a private clean-field inspection reference. A trained credit or repayment model is not included.

## Innovation lab

The public homepage links to two interactive demonstrations at `/innovations`. Pickup Rescue Drill models how to allocate a cancelled pickup to backups using cutoff, spare capacity and estimated net proceeds. Blind Weigh-In locks two moisture and weight readings before reveal, compares dry weight and exports a SHA-256 commitment receipt. The weigh-in demo runs in one browser session.
