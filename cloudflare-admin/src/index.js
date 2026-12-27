import { inventoryPage, handleInventory } from "./inventory.js";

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

const LOGIN_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BABALUX | Admin Login</title>
<style>
:root{color-scheme:dark;--bg:#0b1020;--panel:#131c30;--line:rgba(214,183,116,.2);--gold:#d6b774;--text:#f4f0e8;--muted:#9ca5b5}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:22px;background:var(--bg);color:var(--text);font:14px/1.55 Inter,system-ui,Arial,sans-serif}
.login{width:min(420px,100%);padding:32px;background:var(--panel);border:1px solid var(--line);border-radius:14px}
.brand{text-align:center;font:600 28px Georgia,serif;letter-spacing:5px;color:#f5ead1;margin-bottom:8px}
.subtitle{text-align:center;color:var(--muted);margin:0 0 28px}
label{display:block;color:var(--muted);font-size:12px;margin:0 0 6px}
input{width:100%;background:#0d1525;color:var(--text);border:1px solid var(--line);border-radius:7px;padding:12px;margin-bottom:16px;font:inherit}
button{width:100%;background:var(--gold);color:#101521;border:1px solid var(--gold);border-radius:7px;padding:12px;font:inherit;font-weight:700;cursor:pointer}
button:disabled{opacity:.6;cursor:wait}
.error{color:#f0a0a0;min-height:22px;margin:0 0 12px;font-size:13px}
</style></head><body><main class="login">
<div class="brand">BABALUX</div><p class="subtitle">Admin sign in</p>
<form id="login-form">
<label for="email">Email address</label><input id="email" type="email" autocomplete="username" value="info@babalux.uk" required>
<label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required>
<p class="error" id="error" role="alert"></p>
<button id="submit" type="submit">Sign in</button>
</form></main>
<script>
const form=document.getElementById("login-form");
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=document.getElementById("submit");
  const error=document.getElementById("error");
  button.disabled=true;button.textContent="Signing in…";error.textContent="";
  try{
    const response=await fetch("/api/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:document.getElementById("email").value.trim(),password:document.getElementById("password").value})});
    const data=await response.json().catch(()=>({error:"Unexpected server response."}));
    if(!response.ok)throw new Error(data.error||"Unable to sign in.");
    window.location.replace("/");
  }catch(e){error.textContent=e.message;button.disabled=false;button.textContent="Sign in";}
});
</script></body></html>`;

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
.brand{font:600 24px Georgia,serif;letter-spacing:4px;color:#f5ead1}.head-right{color:var(--muted);font-size:12px}.logout-btn{margin-left:14px;border:1px solid var(--line);background:transparent;color:var(--gold);padding:6px 10px;border-radius:6px;font:inherit;cursor:pointer}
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
<header><div class="brand">BABALUX</div><div class="head-right">OWNER ADMINISTRATION · PRIVATE <button class="logout-btn" id="logout-button" type="button">Sign out</button></div></header>
<div class="shell">
<aside>
<button class="nav-button active" data-view="overview">◫ &nbsp; Overview</button>
<button class="nav-button" data-view="orders">▤ &nbsp; Orders</button>
<button class="nav-button" data-view="products">▦ &nbsp; Products</button>
<a class="nav-button" href="/stock" style="text-decoration:none">⇄ &nbsp; Stock activity</a>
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
<div class="notice">Supplier purchases and customer sales can be recorded manually in Stock activity. Stripe checkout remains separate and is not connected to the inventory ledger.</div>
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
$("logout-button").addEventListener("click",async()=>{try{await fetch("/api/logout",{method:"POST"});}finally{window.location.replace("/login");}});
</script>
</body></html>`;

const SESSION_COOKIE = "babalux_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const loginFailures = new Map();
const encoder = new TextEncoder();

function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
function base64UrlDecode(value) {
  const padded = value.replace(/-/g,"+").replace(/_/g,"/") + "=".repeat((4-value.length%4)%4);
  const binary = atob(padded);
  return Uint8Array.from(binary, ch => ch.charCodeAt(0));
}
async function sessionKey(env) {
  if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 32) return null;
  return crypto.subtle.importKey("raw",encoder.encode(String(env.SESSION_SECRET)),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
async function createSessionToken(email, env) {
  const key = await sessionKey(env);
  if (!key) throw new Error("Admin session secret is not configured.");
  const payload = base64UrlEncode(encoder.encode(JSON.stringify({email,exp:Math.floor(Date.now()/1000)+SESSION_TTL_SECONDS})));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(payload)));
  return payload+"."+base64UrlEncode(signature);
}
function getCookie(request,name) {
  const cookies = String(request.headers.get("Cookie")||"").split(";");
  for (const item of cookies) {
    const at=item.indexOf("=");
    if(at<0)continue;
    if(item.slice(0,at).trim()===name)return item.slice(at+1).trim();
  }
  return "";
}
async function requireOwner(request, env) {
  const allowed = String(env.OWNER_EMAIL || "").trim().toLowerCase();
  const token = getCookie(request,SESSION_COOKIE);
  if (!allowed || !token) return null;
  const parts=token.split(".");
  if(parts.length!==2)return null;
  try {
    const key=await sessionKey(env);
    if(!key)return null;
    const valid=await crypto.subtle.verify("HMAC",key,base64UrlDecode(parts[1]),encoder.encode(parts[0]));
    if(!valid)return null;
    const payload=JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0])));
    if(String(payload.email||"").toLowerCase()!==allowed || !Number.isInteger(payload.exp) || payload.exp<=Math.floor(Date.now()/1000))return null;
    return {email:allowed};
  } catch { return null; }
}
async function securePasswordMatch(candidate, expected) {
  const [a,b]=await Promise.all([
    crypto.subtle.digest("SHA-256",encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256",encoder.encode(expected))
  ]);
  const x=new Uint8Array(a),y=new Uint8Array(b);
  let difference=0;
  for(let i=0;i<x.length;i++)difference|=x[i]^y[i];
  return difference===0;
}
function loginRateKey(request) {
  return String(request.headers.get("CF-Connecting-IP")||"unknown");
}
function tooManyLoginFailures(key) {
  const now=Date.now(),entry=loginFailures.get(key);
  if(!entry || entry.resetAt<=now){loginFailures.set(key,{count:0,resetAt:now+15*60*1000});return false;}
  return entry.count>=8;
}
function recordLoginFailure(key) {
  const now=Date.now(),entry=loginFailures.get(key);
  if(!entry || entry.resetAt<=now)loginFailures.set(key,{count:1,resetAt:now+15*60*1000});
  else entry.count++;
}
function sessionCookie(token) {
  return SESSION_COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+SESSION_TTL_SECONDS;
}
function clearedSessionCookie() {
  return SESSION_COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}
async function handleLogin(request, env) {
  const allowed=String(env.OWNER_EMAIL||"").trim().toLowerCase();
  const expected=String(env.ADMIN_PASSWORD||"");
  const key=loginRateKey(request);
  if(tooManyLoginFailures(key))return json({error:"Too many unsuccessful attempts. Try again in 15 minutes."},429);
  if(!allowed || !expected || expected.length<12 || !env.SESSION_SECRET || String(env.SESSION_SECRET).length<32) {
    return json({error:"Admin login has not been configured yet. Add the required Worker secrets first."},503);
  }
  let body;
  try{body=await request.json();}catch{return json({error:"Invalid sign-in request."},400);}
  const email=String(body.email||"").trim().toLowerCase();
  const password=String(body.password||"");
  const passwordOk=await securePasswordMatch(password,expected);
  if(email!==allowed || !passwordOk){recordLoginFailure(key);return json({error:"Incorrect email or password."},401);}
  loginFailures.delete(key);
  const token=await createSessionToken(allowed,env);
  const headers=new Headers(HEADERS);
  headers.set("set-cookie",sessionCookie(token));
  return new Response(JSON.stringify({ok:true}),{status:200,headers});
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


export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (request.method !== "GET" && request.method !== "HEAD") {
        const origin = request.headers.get("Origin");
        if (origin !== url.origin) return json({error:"Cross-origin request blocked."},403);
      }

      if (url.pathname === "/api/login" && request.method === "POST") return await handleLogin(request,env);
      if (url.pathname === "/api/logout" && request.method === "POST") {
        const owner=await requireOwner(request,env);
        if(!owner)return json({error:"Please sign in again."},401);
        const headers=new Headers(HEADERS);
        headers.set("set-cookie",clearedSessionCookie());
        return new Response(JSON.stringify({ok:true}),{status:200,headers});
      }

      const owner=await requireOwner(request,env);
      if(url.pathname==="/login" && request.method==="GET") {
        return owner ? Response.redirect(new URL("/",url).toString(),302) : htmlResponse(LOGIN_HTML);
      }
      if (!owner) {
        if ((url.pathname === "/" || url.pathname === "/stock") && request.method === "GET") return htmlResponse(LOGIN_HTML);
        return json({error:"Please sign in to the BABALUX admin."},401);
      }

      if (url.pathname === "/" && request.method === "GET") return htmlResponse(APP_HTML);
      if (url.pathname === "/stock" && request.method === "GET") return inventoryPage();
      if (url.pathname === "/api/inventory/movements") return await handleInventory(request,env,url);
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
