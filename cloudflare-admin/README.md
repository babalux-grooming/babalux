# BABALUX Owner Admin Worker

This Worker is separate from the live Netlify storefront and checkout.

## Deploy
Import this repository into Cloudflare Workers & Pages using branch `babalux-admin-system`, with the root directory set to `cloudflare-admin`. Cloudflare should detect `wrangler.toml`.

## D1 binding
The Wrangler configuration defines:
- Variable name: `DB`
- Database: `babalux-admin-db`

Confirm the D1 binding is present under Worker > Settings/Bindings.

## Protect access
Enable Worker-level Cloudflare Access for production and preview traffic. Use an Allow policy containing only the store owner's exact email address. The Worker also compares the authenticated Access identity to the `OWNER_EMAIL` Worker variable.

## Variables
Set Worker variable `OWNER_EMAIL` to the owner's authorised login email (lowercase).

Add these as **Worker secrets**, never as plaintext Wrangler variables:
- `STRIPE_WEBHOOK_SECRET`: the live endpoint signing secret beginning `whsec_`.
- `STRIPE_SECRET_KEY_LIVE`: a live restricted API key with read access to Checkout Sessions, used only to retrieve Checkout Session line items.

The public webhook endpoint is `POST /api/stripe/webhook`. Because Worker-level Access protects the whole Worker, add an exact public path override for `/api/stripe/webhook` in the Worker's Access application. Keep the root dashboard and all other paths protected by the BABALUX Owner Only policy.

In Stripe, configure a **live-mode** webhook endpoint at:
`https://babalux-owner-admin.arthur-mondoy12.workers.dev/api/stripe/webhook`

Subscribe to:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`

The handler verifies the Stripe signature and timestamp, accepts only live BABALUX Checkout Sessions, retrieves line items with the restricted live key, writes customer/order/order items to D1, and deduplicates deliveries using `stripe_events.event_id`. It does not modify the storefront checkout function.

## Endpoints
- `GET /` owner dashboard
- `GET /api/health` protected connectivity check
- `GET /api/dashboard`
- `GET /api/products?q=...`
- `PATCH /api/products/:slug`
- `GET /api/orders?status=...`
- `PATCH /api/orders/:id`

Live Stripe webhook ingestion and historical Stripe order reconciliation are intentionally separate follow-up work. Do not change the existing live checkout function to deploy this Worker.


Cloudflare Workers Builds trigger check: a production-branch commit was added after configuring the Cloudflare project to use this branch. This note is documentation-only.
