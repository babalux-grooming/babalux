# BABALUX Stripe Webhook Worker

This is a separate public Worker for Stripe payment notifications. It shares the existing `babalux-admin-db` D1 database with the private owner dashboard.

## Deploy

Create a new Cloudflare Worker from this repository:
- GitHub repository: `babalux-grooming/babalux`
- Branch: `babalux-admin-system`
- Root directory: `cloudflare-stripe-webhook`
- Build command: leave blank
- Deploy command: `npx wrangler deploy`
- Wrangler configuration: `wrangler.toml`

The Worker name is `babalux-stripe-webhook`; `workers_dev = true` enables its public `workers.dev` hostname. Do not put this Worker behind Cloudflare Access: Stripe must be able to POST to it. The Worker accepts only the exact `/api/stripe/webhook` route and verifies Stripe's signature before processing any event.

## Required Worker secrets

In Cloudflare > Workers & Pages > `babalux-stripe-webhook` > Settings > Variables and Secrets, add these as **Secrets**, not plaintext variables:
- `STRIPE_WEBHOOK_SECRET`: the live endpoint signing secret beginning `whsec_`.
- `STRIPE_SECRET_KEY_LIVE`: a restricted live Stripe API key with permission to read Checkout Sessions, used to retrieve line items.

Never commit either secret to GitHub or add it to `wrangler.toml`.

## Stripe live webhook

After deploying, create a webhook endpoint in the Stripe **live mode** dashboard at:

`https://babalux-stripe-webhook.arthur-mondoy12.workers.dev/api/stripe/webhook`

Subscribe only to:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`

The handler:
- verifies the Stripe HMAC signature and a five-minute timestamp tolerance;
- processes only live Checkout Sessions with `metadata.store = BABALUX`;
- retrieves session line items from Stripe;
- writes customers, orders and order items to D1;
- records Stripe event IDs in `stripe_events` to avoid duplicate order records;
- returns a retryable server error if processing fails.

The current storefront checkout code is not modified by this Worker.

## Historical paid order

Once the endpoint is active and working, locate the original live-mode `checkout.session.completed` event in Stripe's Workbench/Developers > Events and use **Resend** to deliver it to this endpoint. Stripe will sign the resent delivery and the Worker will import the Checkout Session into D1. Confirm the event metadata contains `store = BABALUX` and that the session is paid before resending.

Deployment trigger: corrected Cloudflare build configuration verified.
