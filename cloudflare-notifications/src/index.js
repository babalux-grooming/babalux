const ALLOWED_ORIGINS = new Set([
  "https://babalux.uk",
  "https://www.babalux.uk"
]);
const RECIPIENT = "info@babalux.uk";
const SENDER = "notifications@arthur-mondoy12.workers.dev";
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const recentSubmissions = new Map();

function json(data, status = 200, origin = "") {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function trimField(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function rateLimited(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const entry = recentSubmissions.get(ip);
  if (!entry || now - entry.startedAt >= RATE_WINDOW_MS) {
    recentSubmissions.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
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

async function sendWholesale(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Please submit the form again." }, 415, origin);
  }
  if (rateLimited(request)) return json({ error: "Too many enquiries. Please try again later." }, 429, origin);

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return json({ error: "Your enquiry is too long." }, 413, origin);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The enquiry could not be read. Please try again." }, 400, origin);
  }

  // Honeypot field: bots often fill hidden fields; real visitors should leave it empty.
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

  const subject = "BABALUX wholesale enquiry";
  const text = [
    "A new wholesale enquiry has been submitted through babalux.uk.",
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

  const html = `<h2>New BABALUX wholesale enquiry</h2>
<p>A customer submitted the wholesale form on babalux.uk.</p>
<table cellpadding="6" cellspacing="0" border="0">
<tr><td><strong>Name</strong></td><td>${htmlEscape(fields.name)}</td></tr>
<tr><td><strong>Business</strong></td><td>${htmlEscape(fields.business || "Not provided")}</td></tr>
<tr><td><strong>Customer email</strong></td><td>${htmlEscape(fields.email)}</td></tr>
<tr><td><strong>Business type</strong></td><td>${htmlEscape(fields.businessType || "Not provided")}</td></tr>
<tr><td><strong>Products</strong></td><td>${htmlEscape(fields.products)}</td></tr>
<tr><td><strong>Estimated quantity</strong></td><td>${htmlEscape(fields.quantity || "Not provided")}</td></tr>
<tr><td><strong>Delivery country</strong></td><td>${htmlEscape(fields.country || "Not provided")}</td></tr>
</table>
<h3>Enquiry</h3><p>${htmlEscape(fields.message).replace(/\n/g, "<br>")}</p>`;

  try {
    const result = await env.EMAIL.send({
      from: SENDER,
      to: RECIPIENT,
      replyTo: fields.email,
      subject,
      text,
      html
    });
    return json({ ok: true, messageId: result.messageId }, 200, origin);
  } catch (error) {
    console.error("Wholesale email failed:", error?.code || "unknown", error?.message || "send failed");
    return json({ error: "We couldn't send your enquiry right now. Please email info@babalux.uk directly." }, 502, origin);
  }
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

async function verifyStripeSignature(rawBody, signatureHeader, secret) {
  if (!secret || !secret.startsWith("whsec_") || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map(part => part.trim());
  const timestampText = parts.find(part => part.startsWith("t="))?.slice(2);
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false;
  const signatures = parts.filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!signatures.length) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const digest = await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode(String(timestamp) + "." + rawBody)
  );
  const expected = toHex(digest);
  return signatures.some(signature => safeEqual(signature, expected));
}

function money(amount, currency) {
  const value = Number.isSafeInteger(amount) ? amount / 100 : 0;
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: String(currency || "GBP").toUpperCase() }).format(value);
  } catch {
    return value.toFixed(2) + " " + String(currency || "GBP").toUpperCase();
  }
}

async function sendStripeAlert(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const secret = String(env.STRIPE_WEBHOOK_SECRET || "");
  if (!secret) {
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
    valid = await verifyStripeSignature(rawBody, request.headers.get("Stripe-Signature") || "", secret);
  } catch (error) {
    console.error("Stripe signature check failed:", error?.message || "unknown");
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

  const acceptedTypes = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded"
  ]);
  if (!acceptedTypes.has(event.type)) return json({ received: true, ignored: true });

  const session = event.data?.object;
  if (event.livemode !== true || session?.livemode !== true ||
      session?.metadata?.store !== "BABALUX" ||
      session?.payment_status !== "paid") {
    return json({ received: true, ignored: true });
  }

  // Persist only the Stripe event ID for idempotency. This does not create or alter orders/customers.
  let claimed = false;
  try {
    const insert = await env.DB.prepare(
      "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,0,CURRENT_TIMESTAMP) ON CONFLICT(event_id) DO NOTHING"
    ).bind(event.id, event.type).run();
    claimed = Number(insert.meta?.changes || 0) > 0;
  } catch (error) {
    console.error("Could not claim Stripe event:", error?.message || "database error");
    return json({ error: "Could not record notification event." }, 500);
  }

  if (!claimed) return json({ received: true, duplicate: true });

  const details = session.customer_details || {};
  const customerName = trimField(details.name || "", 160) || "Not provided";
  const customerEmail = trimField(details.email || session.customer_email || "", 254) || "Not provided";
  const sessionId = String(session.id || "Not provided");
  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : "Not provided";
  const amount = money(session.amount_total, session.currency);
  const paidAt = new Date(Number(event.created || session.created || Date.now() / 1000) * 1000).toISOString();

  const text = [
    "A successful live payment has been received by BABALUX.",
    "",
    "Amount paid: " + amount,
    "Customer: " + customerName,
    "Customer email: " + customerEmail,
    "Checkout Session: " + sessionId,
    "Payment Intent: " + paymentIntent,
    "Date/time (UTC): " + paidAt,
    "",
    "This is a payment notification. Check Stripe for the full order details and fulfilment information."
  ].join("\n");

  const html = `<h2>BABALUX payment received</h2>
<p><strong>A successful live payment has been received.</strong></p>
<table cellpadding="6" cellspacing="0" border="0">
<tr><td><strong>Amount paid</strong></td><td>${htmlEscape(amount)}</td></tr>
<tr><td><strong>Customer</strong></td><td>${htmlEscape(customerName)}</td></tr>
<tr><td><strong>Customer email</strong></td><td>${htmlEscape(customerEmail)}</td></tr>
<tr><td><strong>Checkout Session</strong></td><td>${htmlEscape(sessionId)}</td></tr>
<tr><td><strong>Payment Intent</strong></td><td>${htmlEscape(paymentIntent)}</td></tr>
<tr><td><strong>Date/time (UTC)</strong></td><td>${htmlEscape(paidAt)}</td></tr>
</table>
<p>Check Stripe for the full order details.</p>`;

  try {
    await env.EMAIL.send({
      from: SENDER,
      to: RECIPIENT,
      subject: "BABALUX payment received – " + amount,
      text,
      html
    });
    await env.DB.prepare(
      "UPDATE stripe_events SET processed=1,processed_at=CURRENT_TIMESTAMP WHERE event_id=?"
    ).bind(event.id).run();
    return json({ received: true, notified: true });
  } catch (error) {
    console.error("Stripe payment email failed:", error?.code || "unknown", error?.message || "send failed");
    try {
      await env.DB.prepare("DELETE FROM stripe_events WHERE event_id=? AND processed=0").bind(event.id).run();
    } catch (cleanupError) {
      console.error("Could not release Stripe event claim:", cleanupError?.message || "cleanup failed");
    }
    return json({ error: "Payment notification could not be sent; Stripe should retry." }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "babalux-notifications" });
    }

    if (url.pathname === "/api/wholesale") {
      if (request.method === "OPTIONS") {
        const origin = request.headers.get("Origin") || "";
        if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403);
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }
      return sendWholesale(request, env);
    }

    if (url.pathname === "/api/stripe/webhook") {
      return sendStripeAlert(request, env);
    }

    return json({ error: "Not found." }, 404);
  }
};
