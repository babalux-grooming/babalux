# BABALUX Notifications and Stripe Order Sync Worker

This single Worker handles:
1. Wholesale enquiry emails to the verified Outlook destination `info@babalux.uk`.
2. Live BABALUX Stripe Checkout webhooks.
3. Saving Stripe customers, orders and order line items into the existing `babalux-admin-db` D1 database.
4. Successful live payment notifications to the same Outlook inbox.

It does not change the existing checkout Worker, admin login Worker, product catalogue, or stock quantities.

## Cloudflare Git deployment

- Repository: `babalux-grooming/babalux`
- Branch: `babalux-notifications`
- Root directory: `cloudflare-notifications`
- Build command: leave blank
- Deploy command: `npx wrangler deploy`
- Worker name: `babalux-notifications`

Expected Worker URL:
`https://babalux-notifications.arthur-mondoy12.workers.dev`

The email binding is restricted to the verified destination `info@babalux.uk` and sender `babalux-notifications@arthur-mondoy12.workers.dev`. It does not require changing Microsoft 365 MX records. Cloudflare Free plan email sending is limited to verified destination addresses.

## Required Worker secrets

Add these in Cloudflare > Workers & Pages > `babalux-notifications` > Settings > Variables and Secrets. Choose **Secret** for each:

- `STRIPE_WEBHOOK_SECRET`: signing secret from the live Stripe webhook endpoint (starts `whsec_`).
- `STRIPE_SECRET_KEY_LIVE`: a live restricted Stripe API key with read access to Checkout Sessions and their line items (starts `rk_live_`). It is used only to retrieve line-item details and must never be committed to GitHub or shared in chat.

Adnan, as the Stripe account owner, must create the live webhook and restricted API key. Enter both values directly into the Cloudflare Worker Secret fields.

## Stripe live webhook

After deployment, Adnan creates a live-mode Stripe webhook endpoint:
`https://babalux-notifications.arthur-mondoy12.workers.dev/api/stripe/webhook`

Subscribe to:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`

Use the endpoint's signing secret as `STRIPE_WEBHOOK_SECRET`.

The Worker verifies Stripe's signature, rejects test-mode and non-BABALUX sessions, retrieves line items from Stripe, and saves the customer, order and order items into `babalux-admin-db`. Paid orders trigger an Outlook email. Stripe event IDs are stored to prevent duplicate processing. Failed and pending payment sessions can be recorded, but only paid orders count toward dashboard revenue and trigger purchase alerts.

The existing admin dashboard reads paid revenue and paid order counts from the same D1 `orders` table. No product stock quantities are changed.

## Wholesale form

The form endpoint is:
`POST https://babalux-notifications.arthur-mondoy12.workers.dev/api/wholesale`

The `wholesale.html` file in this branch is already updated to submit to this endpoint. Allowed browser origins are `https://babalux.uk` and `https://www.babalux.uk`.

## Testing and historical orders

Test wholesale email delivery after deployment before relying on the form.

Only Stripe events delivered after the webhook is registered are processed automatically. Existing historical paid orders are not imported automatically. Importing older orders requires reviewing and selectively resending matching live BABALUX Stripe events after the new endpoint is tested.
Cloudflare Workers deployment configuration verified.
