
const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"
};
function html(body) { return new Response(body, {headers: PAGE_HEADERS}); }

export function inventoryPage() {
  return html(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BABALUX | Stock Activity</title>
<style>
:root{color-scheme:dark;--bg:#0b1020;--panel:#131c30;--line:rgba(214,183,116,.18);--gold:#d6b774;--text:#f4f0e8;--muted:#9ca5b5}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.55 Inter,system-ui,Arial,sans-serif}
header{min-height:68px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px clamp(16px,4vw,48px);background:#10182a}
.brand{font:600 23px Georgia,serif;letter-spacing:4px;color:#f5ead1}.back{color:var(--gold);text-decoration:none;border:1px solid var(--line);padding:8px 12px;border-radius:7px}
main{max-width:1450px;margin:0 auto;padding:32px clamp(16px,4vw,48px)}h1{font:600 clamp(27px,3vw,36px)/1.1 Georgia,serif;margin:0 0 8px}.sub{color:var(--muted);margin:0 0 24px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:20px}.panel-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}.panel-title h2{font:600 20px Georgia,serif;margin:0}
.notice{padding:12px 14px;border:1px solid var(--line);border-radius:8px;color:var(--muted);margin:12px 0 16px}
.form-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.field{display:flex;flex-direction:column;gap:6px}.field label{font-size:12px;color:var(--muted)}
input,select,button{font:inherit}input,select{width:100%;background:#0d1525;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:10px 11px;min-width:0}
.btn{border:1px solid var(--gold);background:var(--gold);color:#101521;padding:10px 15px;border-radius:6px;font-weight:700;cursor:pointer}.btn:disabled{opacity:.5;cursor:not-allowed}
.actions{display:flex;justify-content:flex-end;margin-top:18px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:650px}th,td{text-align:left;padding:12px 10px;border-bottom:1px solid rgba(255,255,255,.07);vertical-align:middle}th{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);font-weight:600}td{font-size:13px}.money{font-variant-numeric:tabular-nums;white-space:nowrap}.empty{padding:24px;text-align:center;color:var(--muted)}.pill{display:inline-block;border:1px solid var(--line);padding:3px 8px;border-radius:100px;font-size:11px;color:var(--muted)}.toast{position:fixed;right:20px;bottom:20px;background:#243047;border:1px solid var(--line);padding:12px 16px;border-radius:8px;z-index:5}.hidden{display:none}
@media(max-width:900px){.form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){main{padding:24px 13px}.form-grid{grid-template-columns:1fr 1fr}.panel{padding:14px}.brand{font-size:19px}}
</style></head><body>
<header><div class="brand">BABALUX</div><a class="back" href="/">Back to admin</a></header>
<main><h1>Stock activity</h1><p class="sub">Record supplier deliveries and customer sales. Each entry updates the product's on-hand stock quantity.</p>
<div class="panel"><div class="panel-title"><h2>Record stock movement</h2><span class="pill">Manual inventory log</span></div>
<div class="notice" id="setup-note">Imported stock quantities are unverified. Before recording movements, edit each product in Products, enter its actual current quantity and choose “Track stock”.</div>
<form id="movement-form"><div class="form-grid">
<div class="field"><label for="movement-type">Movement type</label><select id="movement-type"><option value="supplier_purchase">Supplier purchase / delivery · adds stock</option><option value="customer_sale">Customer sale · reduces stock</option></select></div>
<div class="field"><label for="movement-product">Product</label><select id="movement-product" required><option value="">Loading products…</option></select></div>
<div class="field"><label for="movement-quantity">Quantity</label><input id="movement-quantity" type="number" min="1" step="1" required></div>
<div class="field"><label id="amount-label" for="unit-amount">Unit cost (£)</label><input id="unit-amount" type="number" min="0" step="0.01" value="0" required></div>
<div class="field"><label id="party-label" for="counterparty">Supplier name</label><input id="counterparty" maxlength="120" placeholder="Supplier name"></div>
<div class="field"><label for="reference">Invoice / order reference</label><input id="reference" maxlength="100" placeholder="Optional reference"></div>
<div class="field"><label for="movement-date">Date</label><input id="movement-date" type="date" required></div>
<div class="field"><label for="notes">Notes</label><input id="notes" maxlength="500" placeholder="Optional notes"></div>
</div><div class="actions"><button class="btn" id="save-movement" type="submit">Record movement</button></div></form></div>
<div class="panel"><div class="panel-title"><h2>Current tracked stock</h2><span class="pill" id="tracked-count">Loading…</span></div><div class="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>On-hand quantity</th><th>Status</th></tr></thead><tbody id="stock-table"><tr><td colspan="4" class="empty">Loading…</td></tr></tbody></table></div></div>
<div class="panel"><div class="panel-title"><h2>Recent movements</h2><span class="pill">Latest 100 entries</span></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Product</th><th>Movement</th><th>Quantity</th><th>Unit amount</th><th>Supplier / customer</th><th>Reference</th></tr></thead><tbody id="movement-table"><tr><td colspan="7" class="empty">Loading…</td></tr></tbody></table></div></div>
</main><div class="toast hidden" id="toast"></div>
<script>
const $=function(id){return document.getElementById(id);};
const esc=function(v){return String(v??"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
const money=function(p){return new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format((Number(p)||0)/100);};
const dateText=function(v){return v?new Date(v+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"—";};
async function api(path,options){const r=await fetch(path,Object.assign({},options||{},{headers:Object.assign({"content-type":"application/json"},(options&&options.headers)||{})}));const d=await r.json().catch(function(){return {error:"Unexpected server response"};});if(!r.ok)throw new Error(d.error||"Request failed");return d;}
function toast(msg){$("toast").textContent=msg;$("toast").classList.remove("hidden");setTimeout(function(){$("toast").classList.add("hidden");},3500);}
let allProducts=[];
async function loadProducts(){
 const data=await api("/api/products");allProducts=data.products||[];
 const tracked=allProducts.filter(function(p){return p.stockStatus==="tracked";});
 $("movement-product").innerHTML=tracked.length?tracked.map(function(p){return '<option value="'+esc(p.slug)+'">'+esc(p.name)+' (stock: '+p.stockQuantity+')</option>';}).join(""):'<option value="">No tracked products available</option>';
 $("movement-product").disabled=!tracked.length;$("save-movement").disabled=!tracked.length;
 $("setup-note").textContent=tracked.length?"Only verified, tracked products can be selected. Check the on-hand quantities below before recording a movement.":"No products are currently tracked. In the main admin, open Products, edit a product, enter its verified current quantity and choose Track stock. Then return here.";
 $("tracked-count").textContent=tracked.length+" tracked products";
 $("stock-table").innerHTML=tracked.length?tracked.map(function(p){return '<tr><td><strong>'+esc(p.name)+'</strong></td><td>'+esc(p.category||"—")+'</td><td>'+p.stockQuantity+'</td><td><span class="pill">Tracked</span></td></tr>';}).join(""):'<tr><td colspan="4" class="empty">No products have verified stock quantities yet.</td></tr>';
}
async function loadMovements(){
 const data=await api("/api/inventory/movements");
 $("movement-table").innerHTML=data.movements.length?data.movements.map(function(m){const purchase=m.movementType==="supplier_purchase";return '<tr><td>'+dateText(m.movementDate)+'</td><td><strong>'+esc(m.productName)+'</strong></td><td>'+(purchase?"Supplier purchase":"Customer sale")+'</td><td>'+(purchase?"+":"−")+m.quantity+'</td><td class="money">'+money(m.unitAmountPence)+'</td><td>'+esc(m.counterparty||"—")+'</td><td>'+esc(m.reference||"—")+'</td></tr>';}).join(""):'<tr><td colspan="7" class="empty">No stock movements have been recorded yet.</td></tr>';
}
function updateLabels(){const purchase=$("movement-type").value==="supplier_purchase";$("amount-label").textContent=purchase?"Unit cost (£)":"Unit selling price (£)";$("party-label").textContent=purchase?"Supplier name":"Customer name";$("counterparty").placeholder=purchase?"Supplier name":"Customer name (optional)";}
function setToday(){const d=new Date();$("movement-date").value=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
$("movement-type").addEventListener("change",updateLabels);
$("movement-form").addEventListener("submit",async function(e){e.preventDefault();const b=$("save-movement");b.disabled=true;try{
 const payload={movementType:$("movement-type").value,productSlug:$("movement-product").value,quantity:Number($("movement-quantity").value),unitAmountPence:Math.round(Number($("unit-amount").value)*100),counterparty:$("counterparty").value.trim(),reference:$("reference").value.trim(),movementDate:$("movement-date").value,notes:$("notes").value.trim()};
 const result=await api("/api/inventory/movements",{method:"POST",body:JSON.stringify(payload)});
 toast("Stock movement saved. New stock quantity: "+result.newStockQuantity);
 $("movement-form").reset();$("unit-amount").value="0";setToday();updateLabels();await loadProducts();await loadMovements();
 }catch(err){toast(err.message);}finally{b.disabled=!allProducts.some(function(p){return p.stockStatus==="tracked";});}});
(async function(){try{setToday();updateLabels();await loadProducts();await loadMovements();}catch(err){toast(err.message);}})();
</script></body></html>`);
}

async function ensureInventorySchema(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS inventory_movements (id INTEGER PRIMARY KEY AUTOINCREMENT, product_slug TEXT NOT NULL, movement_type TEXT NOT NULL CHECK (movement_type IN ('supplier_purchase','customer_sale')), quantity INTEGER NOT NULL CHECK (quantity > 0), unit_amount_pence INTEGER NOT NULL DEFAULT 0 CHECK (unit_amount_pence >= 0), counterparty TEXT NOT NULL DEFAULT '', reference TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', movement_date TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_inventory_movements_date ON inventory_movements(movement_date DESC, id DESC)").run();
}

export async function handleInventory(request, env, url) {
  await ensureInventorySchema(env);
  if (request.method === "GET") {
    const result = await env.DB.prepare("SELECT m.id,m.product_slug,m.movement_type,m.quantity,m.unit_amount_pence,m.counterparty,m.reference,m.notes,m.movement_date,p.name AS product_name FROM inventory_movements m LEFT JOIN products p ON p.slug=m.product_slug ORDER BY m.movement_date DESC,m.id DESC LIMIT 100").all();
    return new Response(JSON.stringify({movements:(result.results||[]).map(function(m){return {
      id:m.id,productSlug:m.product_slug,productName:m.product_name||m.product_slug,
      movementType:m.movement_type,quantity:m.quantity,unitAmountPence:m.unit_amount_pence,
      counterparty:m.counterparty,reference:m.reference,notes:m.notes,movementDate:m.movement_date
    };})}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store, max-age=0","x-content-type-options":"nosniff"}});
  }
  if (request.method === "POST") {
    let body;
    try { body=await request.json(); } catch { return new Response(JSON.stringify({error:"Invalid JSON body."}),{status:400,headers:{"content-type":"application/json; charset=utf-8"}}); }
    const movementType=String(body.movementType||"");
    const slug=String(body.productSlug||"").trim();
    const quantity=Number(body.quantity);
    const unitAmount=Number(body.unitAmountPence??0);
    const counterparty=String(body.counterparty||"").trim().slice(0,120);
    const reference=String(body.reference||"").trim().slice(0,100);
    const notes=String(body.notes||"").trim().slice(0,500);
    const movementDate=String(body.movementDate||"").trim();
    const errorResponse=function(message,status){return new Response(JSON.stringify({error:message}),{status:status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});};
    if (!["supplier_purchase","customer_sale"].includes(movementType)||!slug||slug.length>200||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000||!Number.isSafeInteger(unitAmount)||unitAmount<0||unitAmount>100000000||! /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(movementDate)) return errorResponse("Check the movement type, product, quantity, amount and date.",400);
    if (movementType==="supplier_purchase"&&!counterparty) return errorResponse("Enter the supplier name for this delivery.",400);
    const product=await env.DB.prepare("SELECT slug,stock_quantity,stock_status FROM products WHERE slug=?").bind(slug).first();
    if (!product) return errorResponse("Product not found.",404);
    if (product.stock_status!=="tracked") return errorResponse("This product's stock is not verified. Edit it, enter its current quantity and select Track stock first.",409);
    const delta=movementType==="supplier_purchase"?quantity:-quantity;
    const update=env.DB.prepare("UPDATE products SET stock_quantity=stock_quantity+?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug=? AND stock_status='tracked' AND stock_quantity+?>=0").bind(delta,slug,delta);
    const insert=env.DB.prepare("INSERT INTO inventory_movements (product_slug,movement_type,quantity,unit_amount_pence,counterparty,reference,notes,movement_date) SELECT ?,?,?,?,?,?,?,? WHERE changes()>0").bind(slug,movementType,quantity,unitAmount,counterparty,reference,notes,movementDate);
    const results=await env.DB.batch([update,insert]);
    if (!results[0]?.meta?.changes) {
      const latest=await env.DB.prepare("SELECT stock_quantity FROM products WHERE slug=?").bind(slug).first();
      return errorResponse(movementType==="customer_sale"?"Not enough stock for this sale. Current recorded stock: "+Number(latest?.stock_quantity||0)+".":"Stock was not updated. Refresh the product and try again.",409);
    }
    if (!results[1]?.meta?.changes) return errorResponse("Stock changed but the movement log could not be confirmed. Check stock activity before retrying.",500);
    const latest=await env.DB.prepare("SELECT stock_quantity FROM products WHERE slug=?").bind(slug).first();
    return new Response(JSON.stringify({ok:true,newStockQuantity:Number(latest?.stock_quantity||0)}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
  }
  return new Response(JSON.stringify({error:"Method not allowed."}),{status:405,headers:{"content-type":"application/json; charset=utf-8"}});
}
