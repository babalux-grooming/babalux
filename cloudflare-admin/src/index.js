const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "content-security-policy": "default-src 'self'; img-src 'self' https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"
    }
  });
}

const APP_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BABALUX | Owner Admin</title>
<style>
:root{color-scheme:dark;--bg:#0b1020;--panel:#131c30;--panel2:#1b2740;--line:rgba(214,183,116,.18);--gold:#d6b774;--text:#f4f0e8;--muted:#9ca5b5;--green:#77c69a;--red:#e18b8b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.55 Inter,system-ui,Arial,sans-serif}
button,input,select{font:inherit}button{cursor:pointer}
header{height:72px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 clamp(18px,4vw,52px);background:#10182a;position:sticky;top:0;z-index:5}
.brand{font:600 24px Georgia,serif;letter-spacing:4px;color:#f5ead1}.head-right{color:var(--muted);font-size:12px}
.shell{display:grid;grid-template-columns:220px minmax(0,1fr);min-height:calc(100vh - 72px)}
aside{padding:28px 16px;border-right:1px solid var(--line);background:#0e1627}
.nav-button{display:flex;gap:12px;align-items:center;width:100%;border:1px solid transparent;background:transparent;color:#b8c0ce;padding:12px 14px;border-radius:8px;text-align:left;margin-bottom:7px}
.nav-button.active,.nav-button:hover{background:var(--panel2);color:var(--gold);border-color:var(--line)}
main{padding:34px clamp(18px,4vw,48px);max-width:1500px;width:100%;margin:0 auto}
h1{font:600 clamp(27px,3vw,36px)/1.1 Georgia,serif;margin:0 0 8px}.sub{color:var(--muted);margin:0 0 26px}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px;margin-bottom:26px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:19px}
.metric-label{font-size:12px;color:var(--muted);margin-bottom:10px}.metric-value{font:600 28px Georgia,serif}.metric-note{font-size:11px;color:var(--muted);margin-top:8px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:20px}
.panel-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}.panel-title h2{font:600 20px Georgia,serif;margin:0}
.btn{border:1px solid var(--gold);background:var(--gold);color:#101521;padding:9px 14px;border-radius:6px;font-weight:700}.btn.secondary{background:transparent;color:var(--gold)}.btn:disabled{opacity:.5;cursor:not-allowed}
.toolbar{display:flex;gap:10px;align-items:center;margin-bottom:15px;flex-wrap:wrap}
input,select{background:#0d1525;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:10px 11px;min-width:0}
.search{width:min(360px,100%)}
.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:650px}th,td{text-align:left;padding:12px 10px;border-bottom:1px solid rgba(255,255,255,.07);vertical-align:middle}th{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);font-weight:600}td{font-size:13px}
.money{font-variant-numeric:tabular-nums;white-space:nowrap}.pill{display:inline-block;border:1px solid var(--line);padding:3px 8px;border-radius:100px;font-size:11px;color:var(--muted)}.status-paid{color:var(--green)}.status-pending{color:var(--gold)}
.action-link{border:0;background:transparent;color:var(--gold);padding:4px 0;text-decoration:underline;text-underline-offset:3px}
.empty{padding:26px;text-align:center;color:var(--muted)}.notice{padding:12px 14px;border:1px solid var(--line);border-radius:8px;color:var(--muted);margin-bottom:18px}
.grid-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:20px;z-index:20}
.modal-backdrop.open{display:flex}.modal{width:min(520px,100%);background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px;max-height:90vh;overflow:auto}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}.field{display:flex;flex-direction:column;gap:6px}.field label{font-size:12px;color:var(--muted)}
.modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}.hidden{display:none!important}
.toast{position:fixed;right:20px;bottom:20px;background:#243047;border:1px solid var(--line);padding:12px 16px;border-radius:8px;z-index:30}
@media(max-width:900px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.shell{grid-template-columns:170px minmax(0,1fr)}}
@media(max-width:650px){header{height:62px}.brand{font-size:20px}.shell{display:block}aside{display:flex;gap:5px;padding:9px 12px;border-right:0;border-bottom:1px solid var(--line);overflow:auto}.nav-button{width:auto;white-space:nowrap;margin:0;padding:9px 11px;font-size:12px}.shell{min-height:calc(100vh - 62px)}main{padding:25px 14px}.cards{gap:9px}.card{padding:14px}.metric-value{font-size:23px}.grid-two,.form-grid{grid-template-columns:1fr}.head-right{display:none}}
</style>
</head>
<body>
<header><div class="brand">BABALUX</div><div class="head-right">OWNER ADMINISTRATION · PRIVATE</div></header>
<div class="shell">
<aside>
<button class="nav-button active" data-view="overview">◫ &nbsp; Overview</button>
<button class="nav-button" data-view="orders">▤ &nbsp; Orders</button>
<button class="nav-button" data-view="products">▦ &nbsp; Products</button>
</aside>
<main>
<section id="overview-view">
<h1>Overview</h1><p class="sub">Store performance and recent activity.</p>
<div class="cards">
<div class="card"><div class="metric-label">Paid revenue</div><div class="metric-value" id="metric-revenue">—</div><div class="metric-note">Recorded paid orders only</div></div>
<div class="card"><div class="metric-label">Paid orders</div><div class="metric-value" id="metric-orders">—</div><div class="metric-note">Confirmed payments</div></div>
<div class="card"><div class="metric-label">Active products</div><div class="metric-value" id="metric-products">—</div><div class="metric-note">In the product catalogue</div></div>
<div class="card"><div class="metric-label">Low stock</div><div class="metric-value" id="metric-lowstock">—</div><div class="metric-note">Only products marked as tracked</div></div>
</div>
<div class="notice">Sales figures will appear after the separate live Stripe webhook is connected. This dashboard does not change the customer's checkout process.</div>
<div class="panel"><div class="panel-title"><h2>Recent orders</h2><button class="btn secondary" data-go="orders">View all</button></div><div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th></tr></thead><tbody id="recent-orders"><tr><td colspan="5" class="empty">Loading…</td></tr></tbody></table></div></div>
</section>
<section id="orders-view" class="hidden">
<h1>Orders</h1><p class="sub">Customer purchases and fulfilment status.</p>
<div class="panel"><div class="toolbar"><select id="order-filter"><option value="">All payment statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select><button class="btn secondary" id="refresh-orders">Refresh</button></div><div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Fulfilment</th></tr></thead><tbody id="orders-table"><tr><td colspan="6" class="empty">Loading…</td></tr></tbody></table></div></div>
</section>
<section id="products-view" class="hidden">
<h1>Products</h1><p class="sub">Catalogue, prices and stock control.</p>
<div class="panel"><div class="toolbar"><input class="search" id="product-search" placeholder="Search products by name, SKU or category"><button class="btn secondary" id="refresh-products">Search</button><span class="pill" id="product-count">155 products imported</span></div><div class="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Tracking</th><th>Action</th></tr></thead><tbody id="products-table"><tr><td colspan="6" class="empty">Loading…</td></tr></tbody></table></div></div>
</section>
</main>
</div>
<div class="modal-backdrop" id="edit-modal"><div class="modal">
<div class="panel-title"><h2>Edit product</h2><button class="btn secondary" id="modal-close">Close</button></div>
<form id="product-form">
<input type="hidden" id="edit-slug">
<div class="form-grid">
<div class="field"><label for="edit-name">Product name</label><input id="edit-name" maxlength="200" required></div>
<div class="field"><label for="edit-category">Category</label><input id="edit-category" maxlength="100"></div>
<div class="field"><label for="edit-price">Price (£)</label><input id="edit-price" type="number" min="0" step="0.01" required></div>
<div class="field"><label for="edit-stock">Stock quantity</label><input id="edit-stock" type="number" min="0" step="1" required></div>
<div class="field"><label for="edit-stock-status">Stock tracking</label><select id="edit-stock-status"><option value="unknown">Not verified</option><option value="tracked">Track stock</option></select></div>
<div class="field"><label for="edit-active">Product visibility</label><select id="edit-active"><option value="1">Active</option><option value="0">Hidden</option></select></div>
</div>
<div class="modal-actions"><button type="button" class="btn secondary" id="modal-cancel">Cancel</button><button type="submit" class="btn" id="save-product">Save changes</button></div>
</form>
</div></div>
<div id="toast" class="toast hidden"></div>
<script>
const $ = (id) => document.getElementById(id);
const money = (pence) => new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format((Number(pence)||0)/100);
const dateText = (value) => value ? new Date(value).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}) : "—";
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
async function api(path, options={}) {
  const response = await fetch(path,{...options,headers:{"content-type":"application/json",...(options.headers||{})}});
  const data = await response.json().catch(()=>({error:"Unexpected server response"}));
  if(!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function toast(message) { $("toast").textContent=message; $("toast").classList.remove("hidden"); setTimeout(()=> $("toast").classList.add("hidden"),3000); }
function go(view) {
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  ["overview","orders","products"].forEach(v=>$(\`\${v}-view\`).classList.toggle("hidden",v!==view));
  if(view==="orders") loadOrders();
  if(view==="products") loadProducts();
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
async function loadOverview() {
  const data=await api("/api/dashboard");
  $("metric-revenue").textContent=money(data.paidRevenuePence);
  $("metric-orders").textContent=data.paidOrders;
  $("metric-products").textContent=data.activeProducts;
  $("metric-lowstock").textContent=data.lowStock;
  $("recent-orders").innerHTML=data.recentOrders.length?data.recentOrders.map(o=>\`<tr><td>#\${esc(o.id)}</td><td>\${esc(o.customerName||o.customerEmail||"Guest")}</td><td>\${dateText(o.createdAt)}</td><td class="money">\${money(o.totalPence)}</td><td class="status-\${esc(o.paymentStatus)}">\${esc(o.paymentStatus)}</td></tr>\`).join(""):'<tr><td colspan="5" class="empty">No orders have been recorded yet.</td></tr>';
}
async function loadOrders() {
  const status=$("order-filter").value;
  const data=await api("/api/orders"+(status?"?status="+encodeURIComponent(status):""));
  $("orders-table").innerHTML=data.orders.length?data.orders.map(o=>\`<tr><td>#\${esc(o.id)}</td><td>\${esc(o.customerName||o.customerEmail||"Guest")}<br><span class="pill">\${esc(o.customerEmail||"No email")}</span></td><td>\${dateText(o.createdAt)}</td><td class="money">\${money(o.totalPence)}</td><td class="status-\${esc(o.paymentStatus)}">\${esc(o.paymentStatus)}</td><td><select data-fulfilment="\${esc(o.id)}"><option value="unfulfilled" \${o.fulfillmentStatus==="unfulfilled"?"selected":""}>Unfulfilled</option><option value="processing" \${o.fulfillmentStatus==="processing"?"selected":""}>Processing</option><option value="shipped" \${o.fulfillmentStatus==="shipped"?"selected":""}>Shipped</option><option value="delivered" \${o.fulfillmentStatus==="delivered"?"selected":""}>Delivered</option><option value="cancelled" \${o.fulfillmentStatus==="cancelled"?"selected":""}>Cancelled</option></select></td></tr>\`).join(""):'<tr><td colspan="6" class="empty">No orders match this filter.</td></tr>';
  document.querySelectorAll("[data-fulfilment]").forEach(sel=>sel.addEventListener("change",async()=>{try{await api("/api/orders/"+sel.dataset.fulfilment,{method:"PATCH",body:JSON.stringify({fulfillmentStatus:sel.value})});toast("Order status updated");}catch(e){toast(e.message);}}));
}
async function loadProducts() {
  const q=$("product-search").value.trim();
  const data=await api("/api/products"+(q?"?q="+encodeURIComponent(q):""));
  $("product-count").textContent=data.total+" products";
  $("products-table").innerHTML=data.products.length?data.products.map(p=>\`<tr><td><strong>\${esc(p.name)}</strong><br><span class="pill">\${esc(p.slug)}</span></td><td>\${esc(p.category||"—")}</td><td class="money">\${money(p.pricePence)}</td><td>\${p.stockStatus==="tracked"?esc(p.stockQuantity):"Not verified"}</td><td>\${p.stockStatus==="tracked"?'<span class="status-paid">Tracked</span>':'<span class="pill">Unknown</span>'}</td><td><button class="action-link" data-edit="\${esc(p.slug)}">Edit</button></td></tr>\`).join(""):'<tr><td colspan="6" class="empty">No products found.</td></tr>';
  document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editProduct(data.products.find(p=>p.slug===b.dataset.edit))));
}
function editProduct(p) {
  if(!p)return;
  $("edit-slug").value=p.slug;$("edit-name").value=p.name;$("edit-category").value=p.category||"";
  $("edit-price").value=(p.pricePence/100).toFixed(2);$("edit-stock").value=p.stockQuantity;
  $("edit-stock-status").value=p.stockStatus;$("edit-active").value=String(p.isActive);
  $("edit-modal").classList.add("open");
}
function closeModal(){$("edit-modal").classList.remove("open")}
$("modal-close").addEventListener("click",closeModal);$("modal-cancel").addEventListener("click",closeModal);
$("refresh-orders").addEventListener("click",loadOrders);$("order-filter").addEventListener("change",loadOrders);
$("refresh-products").addEventListener("click",loadProducts);$("product-search").addEventListener("keydown",e=>{if(e.key==="Enter")loadProducts()});
$("product-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const btn=$("save-product");btn.disabled=true;
  try {
    const body={name:$("edit-name").value.trim(),category:$("edit-category").value.trim(),pricePence:Math.round(Number($("edit-price").value)*100),stockQuantity:Number($("edit-stock").value),stockStatus:$("edit-stock-status").value,isActive:Number($("edit-active").value)};
    await api("/api/products/"+encodeURIComponent($("edit-slug").value),{method:"PATCH",body:JSON.stringify(body)});
    closeModal();toast("Product updated");await loadProducts();await loadOverview();
  } catch(error){toast(error.message)} finally {btn.disabled=false}
});
loadOverview().catch(e=>toast(e.message));
</script>
</body></html>`;

async function requireOwner(ctx, env) {
  if (!ctx.access || typeof ctx.access.getIdentity !== "function") return null;
  const identity = await ctx.access.getIdentity();
  const email = String(identity?.email || "").trim().toLowerCase();
  const allowed = String(env.OWNER_EMAIL || "").trim().toLowerCase();
  if (!email || !allowed || email !== allowed) return null;
  return { email };
}

async function handleDashboard(env) {
  const [sales, orders, products, lowStock, recent] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(total_pence),0) AS total FROM orders WHERE payment_status='paid'").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM orders WHERE payment_status='paid'").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM products WHERE is_active=1").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM products WHERE stock_status='tracked' AND stock_quantity<=5 AND is_active=1").first(),
    env.DB.prepare("SELECT o.id,o.created_at,o.total_pence,o.payment_status,c.name AS customer_name,c.email AS customer_email FROM orders o LEFT JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 8").all()
  ]);
  return {
    paidRevenuePence: Number(sales?.total || 0),
    paidOrders: Number(orders?.total || 0),
    activeProducts: Number(products?.total || 0),
    lowStock: Number(lowStock?.total || 0),
    recentOrders: (recent.results || []).map(o => ({
      id:o.id, createdAt:o.created_at, totalPence:o.total_pence,
      paymentStatus:o.payment_status, customerName:o.customer_name, customerEmail:o.customer_email
    }))
  };
}

async function handleProducts(request, env, url) {
  if (request.method === "GET") {
    const q = String(url.searchParams.get("q") || "").trim().slice(0,100);
    const like = "%" + q + "%";
    const count = await env.DB.prepare(
      "SELECT COUNT(*) AS total FROM products WHERE (?='' OR name LIKE ? OR slug LIKE ? OR category LIKE ?)"
    ).bind(q,like,like,like).first();
    const result = await env.DB.prepare(
      "SELECT slug,name,category,price_pence,stock_quantity,stock_status,is_active,image_url FROM products WHERE (?='' OR name LIKE ? OR slug LIKE ? OR category LIKE ?) ORDER BY name LIMIT 200"
    ).bind(q,like,like,like).all();
    return json({
      total:Number(count?.total || 0),
      products:(result.results || []).map(p=>({
        slug:p.slug,name:p.name,category:p.category,pricePence:p.price_pence,
        stockQuantity:p.stock_quantity,stockStatus:p.stock_status,isActive:Boolean(p.is_active),imageUrl:p.image_url
      }))
    });
  }
  if (request.method === "PATCH") {
    const slug = decodeURIComponent(url.pathname.slice("/api/products/".length));
    let body;
    try { body = await request.json(); } catch { return json({error:"Invalid JSON body"},400); }
    const name = String(body.name || "").trim();
    const category = String(body.category || "").trim();
    const price = Number(body.pricePence);
    const stock = Number(body.stockQuantity);
    const stockStatus = String(body.stockStatus || "");
    const active = Number(body.isActive);
    if (!slug || !name || name.length>200 || category.length>100 ||
        !Number.isSafeInteger(price) || price<0 || price>100000000 ||
        !Number.isSafeInteger(stock) || stock<0 || stock>1000000 ||
        !["unknown","tracked"].includes(stockStatus) || ![0,1].includes(active)) {
      return json({error:"Check the product name, category, price and stock values."},400);
    }
    const result = await env.DB.prepare(
      "UPDATE products SET name=?,category=?,price_pence=?,stock_quantity=?,stock_status=?,is_active=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug=?"
    ).bind(name,category,price,stock,stockStatus,active,slug).run();
    if (!result.meta?.changes) return json({error:"Product not found."},404);
    return json({ok:true});
  }
  return json({error:"Method not allowed."},405);
}

async function handleOrders(request, env, url) {
  if (request.method === "GET") {
    const status = String(url.searchParams.get("status") || "");
    const allowed = ["","paid","pending","failed","refunded","partially_refunded"];
    if (!allowed.includes(status)) return json({error:"Unsupported payment status."},400);
    const result = await env.DB.prepare(
      "SELECT o.id,o.created_at,o.total_pence,o.payment_status,o.fulfillment_status,c.name AS customer_name,c.email AS customer_email FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE (?='' OR o.payment_status=?) ORDER BY o.created_at DESC LIMIT 200"
    ).bind(status,status).all();
    return json({orders:(result.results||[]).map(o=>({
      id:o.id,createdAt:o.created_at,totalPence:o.total_pence,paymentStatus:o.payment_status,
      fulfillmentStatus:o.fulfillment_status,customerName:o.customer_name,customerEmail:o.customer_email
    }))});
  }
  if (request.method === "PATCH") {
    const id = Number(url.pathname.slice("/api/orders/".length));
    let body;
    try { body = await request.json(); } catch { return json({error:"Invalid JSON body"},400); }
    const status = String(body.fulfillmentStatus || "");
    if (!Number.isSafeInteger(id) || id<1 ||
        !["unfulfilled","processing","shipped","delivered","cancelled"].includes(status)) {
      return json({error:"Invalid order or fulfilment status."},400);
    }
    const result = await env.DB.prepare("UPDATE orders SET fulfillment_status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
    if (!result.meta?.changes) return json({error:"Order not found."},404);
    return json({ok:true});
  }
  return json({error:"Method not allowed."},405);
}


function constantTimeHexEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyStripeWebhookSignature(rawBody, header, secret) {
  if (!secret || !secret.startsWith("whsec_") || !header) return false;
  const parts = header.split(",").map(part => part.trim());
  const timestampPart = parts.find(part => part.startsWith("t="));
  const timestamp = Number(timestampPart ? timestampPart.slice(2) : NaN);
  if (!Number.isSafeInteger(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false;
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
  return signatures.some(signature => constantTimeHexEqual(signature, expected));
}

async function getStripeCheckoutLineItems(sessionId, secret) {
  if (!secret || !(secret.startsWith("sk_live_") || secret.startsWith("rk_live_"))) {
    throw new Error("The live Stripe read-only API key is not configured.");
  }
  const endpoint = "https://api.stripe.com/v1/checkout/sessions/" +
    encodeURIComponent(sessionId) + "/line_items?limit=100";
  const response = await fetch(endpoint, {
    headers: { "Authorization": "Bearer " + secret }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Stripe line item lookup failed:", body?.error?.type || "unknown_error");
    throw new Error("Stripe could not return the Checkout Session line items.");
  }
  if (body.has_more || !Array.isArray(body.data) || body.data.length > 98) {
    throw new Error("This order has too many line items for the safe import batch.");
  }
  return body.data;
}

async function markStripeEventProcessed(env, eventId, eventType) {
  await env.DB.prepare(
    "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,1,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(event_id) DO UPDATE SET event_type=excluded.event_type,processed=1,processed_at=CURRENT_TIMESTAMP"
  ).bind(eventId, eventType).run();
}

async function importStripeCheckoutSession(env, event, session, paymentStatus) {
  if (!session || typeof session.id !== "string" || !session.id.startsWith("cs_live_")) {
    throw new Error("Stripe event did not contain a valid live Checkout Session.");
  }
  const stripeSecret = String(env.STRIPE_SECRET_KEY_LIVE || "");
  const lineItems = await getStripeCheckoutLineItems(session.id, stripeSecret);
  if (!lineItems.length) throw new Error("Stripe returned no line items for this Checkout Session.");

  const details = session.customer_details || {};
  const shipping = session.shipping_details || session.collected_information?.shipping_details || {};
  const shippingAddress = shipping.address || details.address || null;
  const customerEmail = String(details.email || session.customer_email || "").trim().toLowerCase();
  const customerName = String(details.name || shipping.name || "").trim();
  const stripeCustomerId = typeof session.customer === "string"
    ? session.customer
    : (session.customer && typeof session.customer.id === "string" ? session.customer.id : null);
  const paymentIntentId = typeof session.payment_intent === "string"
    ? session.payment_intent
    : (session.payment_intent && typeof session.payment_intent.id === "string" ? session.payment_intent.id : null);
  const subtotal = Number.isSafeInteger(session.amount_subtotal) ? session.amount_subtotal : 0;
  const total = Number.isSafeInteger(session.amount_total) ? session.amount_total : subtotal;
  const shippingPence = Number.isSafeInteger(session.total_details?.amount_shipping)
    ? session.total_details.amount_shipping
    : 0;
  const currency = String(session.currency || "gbp").toLowerCase();
  const createdAt = Number.isFinite(Number(session.created))
    ? new Date(Number(session.created) * 1000).toISOString()
    : new Date().toISOString();
  const paidAt = paymentStatus === "paid"
    ? new Date(Number(event.created || session.created || Math.floor(Date.now() / 1000)) * 1000).toISOString()
    : null;
  const addressJson = shippingAddress ? JSON.stringify({
    name: shipping.name || customerName || null,
    phone: details.phone || null,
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
    const customer = await env.DB.prepare("SELECT id FROM customers WHERE email=?").bind(customerEmail).first();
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
    subtotal, shippingPence, total, addressJson, paidAt, createdAt
  ).run();

  const order = await env.DB.prepare(
    "SELECT id FROM orders WHERE stripe_checkout_session_id=?"
  ).bind(session.id).first();
  if (!order || !Number.isSafeInteger(Number(order.id))) throw new Error("The order could not be retrieved after saving.");

  const statements = [
    env.DB.prepare("DELETE FROM order_items WHERE order_id=?").bind(order.id)
  ];
  for (const item of lineItems) {
    const quantity = Number(item.quantity || 1);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000) {
      throw new Error("Stripe returned an invalid line item quantity.");
    }
    const lineTotal = Number.isSafeInteger(item.amount_total) ? item.amount_total :
      (Number(item.price?.unit_amount || 0) * quantity);
    const unitPrice = Number.isSafeInteger(item.price?.unit_amount)
      ? item.price.unit_amount
      : Math.round(lineTotal / quantity);
    const productName = String(item.description || "BABALUX product").trim().slice(0, 200);
    const variant = null;
    statements.push(env.DB.prepare(
      "INSERT INTO order_items (" +
      "order_id,product_id,product_name,product_slug,variant,quantity,unit_price_pence,line_total_pence" +
      ") VALUES (?,NULL,?,NULL,?,?,?,?)"
    ).bind(order.id, productName, variant, quantity, unitPrice, lineTotal));
  }
  statements.push(env.DB.prepare(
    "INSERT INTO stripe_events (event_id,event_type,processed,processed_at) VALUES (?,?,1,CURRENT_TIMESTAMP) " +
    "ON CONFLICT(event_id) DO UPDATE SET event_type=excluded.event_type,processed=1,processed_at=CURRENT_TIMESTAMP"
  ).bind(event.id, event.type));
  await env.DB.batch(statements);
}

async function handleStripeWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const secret = String(env.STRIPE_WEBHOOK_SECRET || "");
  if (!secret) return json({ error: "Stripe webhook signing secret is not configured." }, 503);

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json({ error: "Unable to read Stripe event body." }, 400);
  }
  if (rawBody.length > 512000) return json({ error: "Stripe event body is too large." }, 413);

  let signatureValid = false;
  try {
    signatureValid = await verifyStripeWebhookSignature(
      rawBody,
      request.headers.get("Stripe-Signature") || "",
      secret
    );
  } catch (error) {
    console.error("Stripe signature verification failed:", error?.message || "unknown error");
  }
  if (!signatureValid) return json({ error: "Invalid Stripe webhook signature." }, 400);

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid Stripe event JSON." }, 400);
  }
  if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
    return json({ error: "Stripe event is missing its ID or type." }, 400);
  }

  try {
    const existing = await env.DB.prepare(
      "SELECT processed FROM stripe_events WHERE event_id=?"
    ).bind(event.id).first();
    if (existing && Number(existing.processed) === 1) {
      return json({ received: true, duplicate: true });
    }

    const supportedTypes = [
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed"
    ];
    if (!supportedTypes.includes(event.type)) {
      await markStripeEventProcessed(env, event.id, event.type);
      return json({ received: true, ignored: true });
    }

    const session = event.data?.object;
    if (event.livemode !== true || session?.livemode !== true ||
        session?.metadata?.store !== "BABALUX") {
      await markStripeEventProcessed(env, event.id, event.type);
      return json({ received: true, ignored: true });
    }

    let status = "pending";
    if (event.type === "checkout.session.async_payment_failed") status = "failed";
    else if (event.type === "checkout.session.async_payment_succeeded" || session.payment_status === "paid") status = "paid";

    await importStripeCheckoutSession(env, event, session, status);
    return json({ received: true, recorded: true, paymentStatus: status });
  } catch (error) {
    console.error("BABALUX Stripe webhook processing failed:", error?.message || "unknown error");
    return json({ error: "Webhook processing failed. Stripe can retry this event." }, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/stripe/webhook") return await handleStripeWebhook(request, env);
      const owner = await requireOwner(ctx, env);
      if (!owner) return json({error:"Owner access required. Sign in with the authorised owner email."},403);

      if (request.method !== "GET" && request.method !== "HEAD") {
        const origin = request.headers.get("Origin");
        if (origin && origin !== url.origin) return json({error:"Cross-origin request blocked."},403);
      }

      if (url.pathname === "/" && request.method === "GET") return htmlResponse(APP_HTML);
      if (url.pathname === "/api/health" && request.method === "GET") return json({ok:true,service:"babalux-owner-admin",database:"connected",owner:owner.email});
      if (url.pathname === "/api/dashboard" && request.method === "GET") return json(await handleDashboard(env));
      if (url.pathname === "/api/products" || url.pathname.startsWith("/api/products/")) return await handleProducts(request,env,url);
      if (url.pathname === "/api/orders" || url.pathname.startsWith("/api/orders/")) return await handleOrders(request,env,url);
      return json({error:"Not found."},404);
    } catch (error) {
      console.error("BABALUX admin request failed:", error?.message || "unknown error");
      return json({error:"The admin service encountered an error. Check the Worker logs."},500);
    }
  }
};
