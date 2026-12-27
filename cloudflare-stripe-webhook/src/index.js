const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  "x-content-type-options": "nosniff"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

async function verifySignature(rawBody, signatureHeader, secret) {
  if (!secret || !secret.startsWith("whsec_") || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map(part => part.trim());
  const timestampText = parts.find(part => part.startsWith("t="))?.slice(2);
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false;

  const signatures = parts.filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!signatures.length) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signedPayload = String(timestamp) + "." + rawBody;
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedPayload));
  const expected = toHex(digest);
  return signatures.some(signature => safeEqualHex(signature, expected));
}

async function fetchLineItems(sessionId, stripeSecret) {
  if (!stripeSecret || !(stripeSecret.startsWith("sk_live_") || stripeSecret.startsWith("rk_live_"))) {
    throw new Error("Live Stripe API read key is not configured.");
  }

  const response = await fetch(
    "https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(sessionId) + "/line_items?limit=100",
    { headers: { Authorization: "Bearer " + stripeSecret } }
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Stripe line-item retrieval failed:", payload?.error?.type || "unknown_error");
    throw new Error("Could not retrieve Checkout Session line items from Stripe.");
  }
  if (!Array.isArray(payload.data) || payload.has_more) {
    throw new Error("Stripe returned an incomplete line-item list.");
  }
  return payload.data;
}

async function saveCheckoutSession(env, event, session, paymentStatus) {
  if (!session || typeof session.id !== "string" || !session.id.startsWith("cs_live_")) {
    throw new Error("Invalid live Checkout Session.");
  }

  const stripeSecret = String(env.STRIPE_SECRET_KEY_LIVE || "");
  const lineItems = await fetchLineItems(session.id, stripeSecret);
  if (lineItems.length === 0) throw new Error("Checkout Session contains no line items.");

  const customerDetails = session.customer_details || {};
  const shippingDetails = session.shipping_details || session.collected_information?.shipping_details || {};
  const shippingAddress = shippingDetails.address || customerDetails.address || null;

  const customerEmail = String(customerDetails.email || session.customer_email || "").trim().toLowerCase();
  const customerName = String(customerDetails.name || shippingDetails.name || "").trim();
  const stripeCustomerId = typeof session.customer === "string"
    ? session.customer
    : (session.customer && typeof session.customer.id === "string" ? session.customer.id : null);
  const paymentIntentId = typeof session.payment_intent === "string"
    ? session.payment_intent
    : (session.payment_intent && typeof session.payment_intent.id === "string" ? session.payment_intent.id : null);

  const subtotalPence = Number.isSafeInteger(session.amount_subtotal) ? session.amount_subtotal : 0;
  const totalPence = Number.isSafeInteger(session.amount_total) ? session.amount_total : subtotalPence;
  const shippingPence = Number.isSafeInteger(session.total_details?.amount_shipping)
    ? session.total_details.amount_shipping
    : 0;
  const currency = String(session.currency || "gbp").toLowerCase();
  const createdAt = Number.isFinite(Number(session.created))
    ? new Date(Number(session.created) * 1000).toISOString()
    : new Date().toISOString();
  const paidTimestamp = Number(event.created || session.created || Math.floor(Date.now() / 1000));
  const paidAt = paymentStatus === "paid" && Number.isFinite(paidTimestamp)
    ? new Date(paidTimestamp * 1000).toISOString()
    : null;
  const addressJson = shippingAddress ? JSON.stringify({
    name: shippingDetails.name || customerName || null,
    phone: customerDetails.phone || null,
    address: shippingAddress
  }) : null;

  let customerId = null;
  if (customerEmail) {
    await env.DB.prepare(
      "INSERT INTO customers (name,email,stripe_customer_id) VALUES (?,?,?) " +
      "ON CONFLICT(email) DO UPDATE SET " +
      "name=CASE WHEN excluded.name IS NOT NULL AND excluded.name<>'' THEN excluded.name ELSE customers.name END," +
      "stripe_customer_id=COALESCE(excluded.stripe_customer_id,customers.stripe_customer_id)"
    ).bind(customerName || null, customerEmail, stripeCustomerId).run();

    const customer = await env.DB.prepare(
      "SELECT id FROM customers WHERE email=?"
    ).bind(customerEmail).first();
    customerId = customer ? customer.id : null;
  }

  await env.DB.prepare(
    "INSERT INTO orders (" +
      "customer_id,stripe_checkout_session_id,stripe_payment_intent_id,payment_status," +
      "currency,subtotal_pence,shipping_pence,total_pence,shipping_address_json,paid_at,created_at,updated_at" +
    ") VALUES (?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(stripe_checkout_session_id) DO UPDATE SET " +
      "customer_id=COALESCE(excluded.customer_id,orders.customer_id)," +
      "stripe_payment_intent_id=COALESCE(excluded.stripe_payment_intent_id,orders.stripe_payment_intent_id)," +
      "payment_status=excluded.payment_status,currency=excluded.currency," +
      "subtotal_pence=excluded.subtotal_pence,shipping_pence=excluded.shipping_pence,total_pence=excluded.total_pence," +
      "shipping_address_json=COALESCE(excluded.shipping_address_json,orders.shipping_address_json)," +
      "paid_at=CASE WHEN excluded.payment_status='paid' THEN COALESCE(orders.paid_at,excluded.paid_at) ELSE orders.paid_at END," +
      "updated_at=CURRENT_TIMESTAMP"
  ).bind(
    customerId, session.id, paymentIntentId, paymentStatus, currency,
    subtotalPence, shippingPence, totalPence, addressJson, paidAt, createdAt
  ).run();

  const order = await env.DB.prepare(
    "SELECT id FROM orders WHERE stripe_checkout_session_id=?"
  ).bind(session.id).first();
  if (!order) throw new Error("Order could not be retrieved after saving.");

  const batch = [
    env.DB.prepare("DELETE FROM order_items WHERE order_id=?").bind(order.id)
  ];

  for (const item of lineItems) {
    const quantity = Number(item.quantity || 1);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000) {
      throw new Error("Stripe returned an invalid line-item quantity.");
    }
    const lineTotalPence = Number.isSafeInteger(item.amount_total)
      ? item.amount_total
      : Number(item.price?.unit_amount || 0) * quantity;
    const unitPricePence = Number.isSafeInteger(item.price?.unit_amount)
      ? item.price.unit_amount
      : Math.round(lineTotalPence / quantity);
    const productName = String(item.description || "BABALUX product").trim().slice(0, 200);

    batch.push(env.DB.prepare(
      "INSERT INTO order_items (" +
        "order_id,product_id,product_name,product_slug,variant,quantity,unit_price_pence,line_total_pence" +
      ") VALUES (?,NULL,?,NULL,NULL,?,?,?)"
    ).bind(order.id, productName, quantity, unitPricePence, lineTotalPence));
  }

  batch.push(env.DB.prepare(
    "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,1,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(event_id) DO UPDATE SET event_type=excluded.event_type,processed=1,processed_at=CURRENT_TIMESTAMP"
  ).bind(event.id, event.type));

  await env.DB.batch(batch);
}

async function recordIgnoredEvent(env, event) {
  await env.DB.prepare(
    "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,1,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(event_id) DO UPDATE SET event_type=excluded.event_type,processed=1,processed_at=CURRENT_TIMESTAMP"
  ).bind(event.id, event.type).run();
}

async function handleWebhook(request, env) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const signingSecret = String(env.STRIPE_WEBHOOK_SECRET || "");
  if (!signingSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured.");
    return json({ error: "Webhook is not configured." }, 503);
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json({ error: "Could not read webhook body." }, 400);
  }
  if (rawBody.length > 512000) return json({ error: "Webhook body is too large." }, 413);

  let valid = false;
  try {
    valid = await verifySignature(
      rawBody,
      request.headers.get("Stripe-Signature") || "",
      signingSecret
    );
  } catch (error) {
    console.error("Signature verification error:", error?.message || "unknown_error");
  }
  if (!valid) return json({ error: "Invalid Stripe signature." }, 400);

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid event JSON." }, 400);
  }
  if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
    return json({ error: "Event ID or type is missing." }, 400);
  }

  try {
    const alreadyProcessed = await env.DB.prepare(
      "SELECT processed FROM stripe_events WHERE event_id=?"
    ).bind(event.id).first();

    if (alreadyProcessed && Number(alreadyProcessed.processed) === 1) {
      return json({ received: true, duplicate: true });
    }

    const supportedEvents = new Set([
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed"
    ]);

    if (!supportedEvents.has(event.type)) {
      await recordIgnoredEvent(env, event);
      return json({ received: true, ignored: true });
    }

    const session = event.data?.object;
    if (event.livemode !== true || session?.livemode !== true ||
        session?.metadata?.store !== "BABALUX") {
      await recordIgnoredEvent(env, event);
      return json({ received: true, ignored: true });
    }

    let paymentStatus = "pending";
    if (event.type === "checkout.session.async_payment_failed") {
      paymentStatus = "failed";
    } else if (event.type === "checkout.session.async_payment_succeeded" ||
               session.payment_status === "paid") {
      paymentStatus = "paid";
    }

    await saveCheckoutSession(env, event, session, paymentStatus);
    return json({ received: true, recorded: true, paymentStatus });
  } catch (error) {
    console.error("Webhook processing failed:", error?.message || "unknown_error");
    return json({ error: "Webhook processing failed. Stripe can retry this event." }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/stripe/webhook") {
      return json({ error: "Not found." }, 404);
    }
    return handleWebhook(request, env);
  }
};
