# StubbleSwap implementation

The Next.js app runs on Vercel at https://stubbleswap.vercel.app/. Supabase stores accounts, listings, offers, agreements, pickups and certificates. Demo users work with isolated sample records.

| Workflow | Implementation |
|---|---|
| Farmer listing | Add a field, select a location and publish residue with storage details. |
| Voice fill | Sarvam transcribes short recordings. Gemini extracts suggested form values for the farmer to review. Requires a Sarvam API key. |
| Buyer sourcing | Match lots to crop, quantity, moisture and radius. Rank compatible lots by storage urgency or nearby thermal detections. |
| Negotiation | Send, counter, decline or accept an offer. Acceptance creates an agreement. |
| Pooled procurement | Propose one group of offers across compatible smaller lots. |
| Collection | Assign a provider and record confirmation, pickup, delivery and evidence. |
| Certificates | Review evidence, issue or revoke certificates, and check the public registry. |
| Saathi | Ask about authorised workspace records and available forecast data in English, Hindi or Punjabi. |
| Live map | Browse near-real-time NASA FIRMS detections and weather. Heat detections can come from different sources. |

Public email delivery requires a verified SMTP sender and the app callback configured in Supabase Auth. Razorpay checkout supports Test Mode with configured test credentials. The storage estimate uses an experimental rule and requires field validation. See the README for setup and test commands.
