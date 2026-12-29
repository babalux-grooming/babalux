const RECIPIENT = "info@babalux.uk";
const SENDER = "babalux-notifications@arthur-mondoy12.workers.dev";
const ALLOWED_ORIGINS = new Set(["https://babalux.uk", "https://www.babalux.uk"]);
const rateLimits = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 5;

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

function json(data, status = 200, origin = "") {
  const headers = new Headers(JSON_HEADERS);
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function corsHeaders(origin) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function trimField(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isRateLimited(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now - entry.startedAt >= RATE_WINDOW_MS) {
    rateLimits.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function money(amount, currency) {
  const value = Number.isSafeInteger(amount) ? amount / 100 : 0;
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: String(currency || "GBP").toUpperCase()
    }).format(value);
  } catch {
    return value.toFixed(2) + " " + String(currency || "GBP").toUpperCase();
  }
}

/* WHOLESALE ENQUIRY -> OUTLOOK */
async function handleWholesale(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403);
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Please submit the form again." }, 415, origin);
  }
  if (isRateLimited(request)) return json({ error: "Too many enquiries. Please try again later." }, 429, origin);

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return json({ error: "Your enquiry is too long." }, 413, origin);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The enquiry could not be read. Please try again." }, 400, origin);
  }

  // Hidden honeypot field: bots often fill this in; real visitors leave it empty.
  if (trimField(body.website, 200)) return json({ ok: true }, 200, origin);

  const fields = {
    name: trimField(body.name, 120),
    business: trimField(body.business, 120),
    email: trimField(body.email, 254).toLowerCase(),
    businessType: trimField(body.businessType, 80),
    products: trimField(body.products, 1000),
    quantity: trimField(body.quantity, 120),
    country: trimField(body.country, 100),
    message: trimField(body.message, 4000)
  };

  if (!fields.name || !fields.products || !fields.message ||
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(fields.email)) {
    return json({ error: "Please complete the required fields and enter a valid email address." }, 400, origin);
  }

  const textBody = [
    "A new wholesale enquiry was submitted through babalux.uk.",
    "",
    "Name: " + fields.name,
    "Business: " + (fields.business || "Not provided"),
    "Customer email: " + fields.email,
    "Business type: " + (fields.businessType || "Not provided"),
    "Products of interest: " + fields.products,
    "Estimated quantity / order size: " + (fields.quantity || "Not provided"),
    "Delivery country: " + (fields.country || "Not provided"),
    "",
    "Enquiry:",
    fields.message
  ].join("\n");

  const htmlBody = `<h2>New BABALUX wholesale enquiry</h2>
<p>A customer submitted the wholesale form on babalux.uk.</p>
<table cellpadding="6" cellspacing="0" border="0">
<tr><td><strong>Name</strong></td><td>${escapeHtml(fields.name)}</td></tr>
<tr><td><strong>Business</strong></td><td>${escapeHtml(fields.business || "Not provided")}</td></tr>
<tr><td><strong>Customer email</strong></td><td><a href="mailto:${escapeHtml(fields.email)}">${escapeHtml(fields.email)}</a></td></tr>
<tr><td><strong>Business type</strong></td><td>${escapeHtml(fields.businessType || "Not provided")}</td></tr>
<tr><td><strong>Products</strong></td><td>${escapeHtml(fields.products)}</td></tr>
<tr><td><strong>Estimated quantity</strong></td><td>${escapeHtml(fields.quantity || "Not provided")}</td></tr>
<tr><td><strong>Delivery country</strong></td><td>${escapeHtml(fields.country || "Not provided")}</td></tr>
</table><h3>Enquiry</h3><p>${escapeHtml(fields.message).replace(/\n/g, "<br>")}</p>`;

  try {
    const sent = await env.EMAIL.send({
      from: SENDER,
      to: RECIPIENT,
      subject: "BABALUX wholesale enquiry",
      text: textBody,
      html: htmlBody
    });
    return json({ ok: true, messageId: sent.messageId }, 200, origin);
  } catch (error) {
    console.error("Wholesale email failed:", error?.code || "unknown", error?.message || "send failed");
    return json({
      error: "We couldn't send your enquiry right now. Please email info@babalux.uk directly."
    }, 502, origin);
  }
}

/* STRIPE SIGNATURE VERIFICATION */
function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

async function verifyStripeSignature(rawBody, signatureHeader, secret) {
  if (!secret || !secret.startsWith("whsec_") || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map(part => part.trim());
  const timestamp = Number(parts.find(part => part.startsWith("t="))?.slice(2));
  if (!Number.isSafeInteger(timestamp) ||
      Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false;

  const signatures = parts.filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!signatures.length) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(String(timestamp) + "." + rawBody)
  );
  const expected = toHex(digest);
  return signatures.some(signature => safeEqualHex(signature, expected));
}

async function fetchStripeLineItems(sessionId, stripeSecret) {
  if (!stripeSecret || !(stripeSecret.startsWith("sk_live_") || stripeSecret.startsWith("rk_live_"))) {
    throw new Error("Live Stripe restricted read key is not configured.");
  }
  const response = await fetch(
    "https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(sessionId) + "/line_items?limit=100",
    { headers: { Authorization: "Bearer " + stripeSecret } }
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Stripe line-item lookup failed:", payload?.error?.type || "unknown");
    throw new Error("Could not retrieve the paid order's line items from Stripe.");
  }
  if (!Array.isArray(payload.data) || payload.has_more) {
    throw new Error("Stripe returned an incomplete line-item list.");
  }
  return payload.data;
}

/* SAVE CUSTOMER, ORDER AND ORDER ITEMS TO EXISTING BABALUX D1 */
async function saveStripeOrder(env, event, session, paymentStatus) {
  if (!session || typeof session.id !== "string" || !session.id.startsWith("cs_live_")) {
    throw new Error("Invalid live Checkout Session.");
  }

  const stripeSecret = String(env.STRIPE_SECRET_KEY_LIVE || "");
  const lineItems = await fetchStripeLineItems(session.id, stripeSecret);
  if (lineItems.length === 0) throw new Error("The Stripe Checkout Session has no line items.");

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
    : (session.payment_intent && typeof session.payment_intent.id === "string"
      ? session.payment_intent.id
      : null);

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

  const emailLines = [];
  for (const item of lineItems) {
    const quantity = Number(item.quantity || 1);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000) {
      throw new Error("Stripe returned an invalid order quantity.");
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

    emailLines.push({
      name: productName,
      quantity,
      total: money(lineTotalPence, currency)
    });
  }

  await env.DB.batch(batch);

  return {
    orderId: order.id,
    sessionId: session.id,
    customerName: customerName || "Not provided",
    customerEmail: customerEmail || "Not provided",
    paymentIntentId: paymentIntentId || "Not provided",
    amount: money(totalPence, currency),
    currency,
    subtotal: money(subtotalPence, currency),
    shipping: money(shippingPence, currency),
    paidAt: paidAt || createdAt,
    items: emailLines
  };
}

async function claimStripeEvent(env, event) {
  const existing = await env.DB.prepare(
    "SELECT processed,processed_at FROM stripe_events WHERE event_id=?"
  ).bind(event.id).first();

  if (existing && Number(existing.processed) === 1) return "duplicate";

  if (!existing) {
    const inserted = await env.DB.prepare(
      "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,0,CURRENT_TIMESTAMP) ON CONFLICT(event_id) DO NOTHING"
    ).bind(event.id, event.type).run();
    if (Number(inserted.meta?.changes || 0) === 1) return "claimed";
  } else {
    const reclaimed = await env.DB.prepare(
      "UPDATE stripe_events SET event_type=?,processed_at=CURRENT_TIMESTAMP WHERE event_id=? AND processed=0 AND processed_at < datetime('now','-2 minutes')"
    ).bind(event.type, event.id).run();
    if (Number(reclaimed.meta?.changes || 0) === 1) return "claimed";
    return "in_progress";
  }

  const after = await env.DB.prepare(
    "SELECT processed FROM stripe_events WHERE event_id=?"
  ).bind(event.id).first();
  return after && Number(after.processed) === 1 ? "duplicate" : "in_progress";
}

async function markStripeEventProcessed(env, event) {
  await env.DB.prepare(
    "UPDATE stripe_events SET event_type=?,processed=1,processed_at=CURRENT_TIMESTAMP WHERE event_id=?"
  ).bind(event.type, event.id).run();
}

async function releaseStripeEvent(env, event) {
  await env.DB.prepare(
    "DELETE FROM stripe_events WHERE event_id=? AND processed=0"
  ).bind(event.id).run();
}

async function recordIgnoredEvent(env, event) {
  await env.DB.prepare(
    "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,1,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(event_id) DO UPDATE SET event_type=excluded.event_type,processed=1,processed_at=CURRENT_TIMESTAMP"
  ).bind(event.id, event.type).run();
}

async function sendPurchaseNotification(env, order) {
  const itemText = order.items.map(item =>
    "- " + item.name + " x" + item.quantity + " — " + item.total
  ).join("\n");
  const itemHtml = order.items.map(item =>
    "<li>" + escapeHtml(item.name) + " × " + item.quantity + " — " + escapeHtml(item.total) + "</li>"
  ).join("");

  const textBody = [
    "BABALUX has received a successful live customer payment.",
    "",
    "Order reference: #" + order.orderId,
    "Amount paid: " + order.amount,
    "Customer: " + order.customerName,
    "Customer email: " + order.customerEmail,
    "Items:",
    itemText,
    "Subtotal: " + order.subtotal,
    "Delivery: " + order.shipping,
    "Payment date/time (UTC): " + order.paidAt,
    "Stripe Checkout Session: " + order.sessionId,
    "Stripe Payment Intent: " + order.paymentIntentId,
    "",
    "The order and its line items have also been saved in the BABALUX Admin Database."
  ].join("\n");

  const htmlBody = `<h2>BABALUX — successful payment received</h2>
<p><strong>Amount paid: ${escapeHtml(order.amount)}</strong></p>
<p><strong>Admin order reference:</strong> #${order.orderId}</p>
<p><strong>Customer:</strong> ${escapeHtml(order.customerName)}<br>
<strong>Email:</strong> ${escapeHtml(order.customerEmail)}</p>
<h3>Products purchased</h3><ul>${itemHtml}</ul>
<p>Subtotal: ${escapeHtml(order.subtotal)}<br>Delivery: ${escapeHtml(order.shipping)}</p>
<p>Payment date/time (UTC): ${escapeHtml(order.paidAt)}</p>
<p>Stripe Checkout Session: ${escapeHtml(order.sessionId)}<br>
Stripe Payment Intent: ${escapeHtml(order.paymentIntentId)}</p>
<p>The order and its line items have also been saved in the BABALUX Admin Database.</p>`;

  return env.EMAIL.send({
    from: SENDER,
    to: RECIPIENT,
    subject: "BABALUX order #" + order.orderId + " paid — " + order.amount,
    text: textBody,
    html: htmlBody
  });
}

async function handleStripeWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!env.STRIPE_WEBHOOK_SECRET) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured.");
    return json({ error: "Stripe webhook is not configured." }, 503);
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
    valid = await verifyStripeSignature(
      rawBody,
      request.headers.get("Stripe-Signature") || "",
      String(env.STRIPE_WEBHOOK_SECRET)
    );
  } catch (error) {
    console.error("Stripe signature verification failed:", error?.message || "unknown");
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

  const supported = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.async_payment_failed"
  ]);

  try {
    const claim = await claimStripeEvent(env, event);
    if (claim === "duplicate") return json({ received: true, duplicate: true });
    if (claim === "in_progress") return json({ received: true, inProgress: true });
    
    if (!supported.has(event.type)) {
      await markStripeEventProcessed(env, event);
      return json({ received: true, ignored: true });
    }

    const session = event.data?.object;
    if (event.livemode !== true || session?.livemode !== true ||
        session?.metadata?.store !== "BABALUX") {
      await markStripeEventProcessed(env, event);
      return json({ received: true, ignored: true });
    }

    let paymentStatus = "pending";
    if (event.type === "checkout.session.async_payment_failed") {
      paymentStatus = "failed";
    } else if (event.type === "checkout.session.async_payment_succeeded" ||
               session.payment_status === "paid") {
      paymentStatus = "paid";
    }

    const order = await saveStripeOrder(env, event, session, paymentStatus);

    // Notify Outlook only after a paid order has been saved successfully.
    if (paymentStatus === "paid") {
      await sendPurchaseNotification(env, order);
    }

    await markStripeEventProcessed(env, event);
    return json({ received: true, orderRecorded: true, paymentStatus, notified: paymentStatus === "paid" });
  } catch (error) {
    console.error("Stripe event processing failed:", error?.message || "unknown");
    try {
      await releaseStripeEvent(env, event);
    } catch (releaseError) {
      console.error("Could not release Stripe event claim:", releaseError?.message || "unknown");
    }
    return json({ error: "Order processing or email notification failed. Stripe can retry this event." }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "babalux-notifications" });
    }

    if (url.pathname === "/api/wholesale") {
      const origin = request.headers.get("Origin") || "";
      if (request.method === "OPTIONS") {
        if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403);
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }
      return handleWholesale(request, env);
    }

    if (url.pathname === "/api/stripe/webhook") {
      return handleStripeWebhook(request, env);
    }

    return json({ error: "Not found." }, 404);
  }
};
