import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  collection, getDocs, query, where, limit
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const authScreen = $("authScreen"), appShell = $("appShell");
const content = $("pageContent");
let currentUser = null, activePage = "dashboard";
const titles = {
  dashboard:"Dashboard overview",products:"Products & Inventory",purchases:"Purchasing",
  sales:"Sales Orders",deliveries:"Delivery Management",customers:"Customer Management",
  suppliers:"Supplier Management",payments:"Payments & Credits",expenses:"Expenses",
  reps:"Sales Representatives",commissions:"Commission Management",reports:"Reports & Analytics",
  members:"Team & Permissions",settings:"Workspace Settings"
};
const moduleInfo = {
  products:["Products & Inventory","Manage your product catalogue, stock levels, warehouses and stock movements.","▣"],
  purchases:["Purchasing","Create supplier purchase orders, receive stock and track supplier balances.","↙"],
  sales:["Sales Orders","Create customer orders, manage pricing, discounts and order fulfilment.","↗"],
  deliveries:["Deliveries","Plan dispatches, assign drivers and track delivery completion.","▰"],
  customers:["Customers","Manage customer profiles, contacts, credit limits and account statements.","♙"],
  suppliers:["Suppliers","Maintain supplier records, purchase history and outstanding payables.","♧"],
  payments:["Payments & Credits","Record receipts, supplier payments, allocations and account balances.","＄"],
  expenses:["Expenses","Record operating expenses and categorize business costs.","−"],
  reps:["Sales Representatives","Manage sales teams, territories, targets and performance.","♧"],
  commissions:["Commissions","Review commission rules, earned amounts and payout status.","％"],
  reports:["Reports & Analytics","Explore sales, stock, receivables, payables and profitability.","▤"],
  members:["Team & Permissions","Manage workspace members and role-based access.","♙"],
  settings:["Workspace Settings","Configure company details, preferences and operational defaults.","⚙"]
};

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function money(n){return new Intl.NumberFormat("en-US",{style:"currency",currency:"ETB",maximumFractionDigits:0}).format(n)}
function dateLabel(){return new Intl.DateTimeFormat("en",{weekday:"short",month:"short",day:"numeric",year:"numeric"}).format(new Date())}
function showApp(user){currentUser=user;authScreen.classList.add("hidden");appShell.classList.remove("hidden");$("userEmail").textContent=user.email||"Signed-in user";$("todayDate").textContent=dateLabel();render("dashboard")}
function showAuth(){appShell.classList.add("hidden");authScreen.classList.remove("hidden")}
onAuthStateChanged(auth,user=>{if(user)showApp(user);else showAuth()});

$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();$("authMessage").textContent="";
  try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)}
  catch(err){$("authMessage").textContent=authError(err.code)}
});
function authError(code){return ({ "auth/invalid-credential":"Email or password is incorrect.","auth/too-many-requests":"Too many attempts. Please try again later.","auth/network-request-failed":"Network connection failed."})[code]||"Unable to sign in. Check your details and Firebase settings."}
$("signOutBtn").addEventListener("click",()=>signOut(auth));
$("mainNav").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(!b)return;render(b.dataset.page);$("sidebar").classList.remove("open")});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.add("open"));
$("closeSidebar").addEventListener("click",()=>$("sidebar").classList.remove("open"));
$("themeToggle").addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;localStorage.setItem("ht-theme",next)});
document.documentElement.dataset.theme=localStorage.getItem("ht-theme")||"light";

function heading(title,desc,action=""){return `<div class="page-heading"><div><div class="eyebrow">HANITECH WORKSPACE</div><h1>${title}</h1><p>${desc}</p></div><div class="heading-actions">${action}</div></div>`}
function stat(label,value,foot,icon,trend=""){return `<article class="stat-card"><div class="stat-top"><span class="stat-label">${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${trend?`<b class="positive">${trend}</b> · `:""}${foot}</div></article>`}
function dashboard(){
 return `${heading("Good morning","Here is what is happening across your business today.",'<button class="btn" data-action="export">↓ Export</button><button class="btn btn-primary" data-action="new-sale">＋ New sale</button>')}
 <div class="grid stats-grid">
 ${stat("TOTAL SALES",money(284650),"Compared with last period","↗","+12.8%")}
 ${stat("OUTSTANDING CREDIT",money(68400),"Across active customers","◷")}
 ${stat("INVENTORY VALUE",money(912300),"Current stock valuation","▣")}
 ${stat("PENDING DELIVERIES","18","6 scheduled for today","▰")}
 </div>
 <div class="grid dashboard-grid">
  <section class="panel"><div class="panel-head"><div><h3>Sales performance</h3><p>Revenue overview · Last 7 days</p></div><select aria-label="Period"><option>Last 7 days</option><option>Last 30 days</option><option>This year</option></select></div>
   <div class="chart-placeholder"><svg viewBox="0 0 650 190" preserveAspectRatio="none" aria-label="Illustrative sales trend"><defs><linearGradient id="fillGold" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#D4AF37" stop-opacity=".28"/><stop offset="1" stop-color="#D4AF37" stop-opacity="0"/></linearGradient></defs><g stroke="var(--line)" stroke-dasharray="4 5"><path d="M0 30H650M0 75H650M0 120H650M0 165H650"/></g><path d="M0 145 C45 130 50 95 95 112 S155 135 190 90 S255 100 285 73 S350 105 380 68 S445 85 475 48 S535 75 565 37 S620 55 650 20 L650 190 L0 190Z" fill="url(#fillGold)"/><path d="M0 145 C45 130 50 95 95 112 S155 135 190 90 S255 100 285 73 S350 105 380 68 S445 85 475 48 S535 75 565 37 S620 55 650 20" fill="none" stroke="#D4AF37" stroke-width="3" stroke-linecap="round"/></svg></div>
   <div class="chart-legend"><span><i class="dot"></i>Revenue</span><span><i class="dot gray"></i>Previous period</span><span class="muted">Illustrative preview data</span></div>
  </section>
  <section class="panel"><div class="panel-head"><div><h3>Recent activity</h3><p>Latest workspace events</p></div><a class="text-link" href="#" data-page-link="reports">View all</a></div>
   <div class="activity-list">
    <div class="activity"><div class="activity-icon">↗</div><div class="activity-text"><strong>Sales order created</strong><small>SO-2026-0148 · Demo activity</small></div><span class="activity-amount">${money(24500)}</span></div>
    <div class="activity"><div class="activity-icon">＄</div><div class="activity-text"><strong>Customer payment received</strong><small>PAY-2026-0081 · Demo activity</small></div><span class="activity-amount">${money(12000)}</span></div>
    <div class="activity"><div class="activity-icon">▣</div><div class="activity-text"><strong>Stock received</strong><small>PO-2026-0032 · Demo activity</small></div><span class="activity-amount">+120 units</span></div>
    <div class="activity"><div class="activity-icon">▰</div><div class="activity-text"><strong>Delivery completed</strong><small>DLV-2026-0105 · Demo activity</small></div><span class="activity-amount">Delivered</span></div>
   </div>
  </section>
 </div>
 <section class="panel"><div class="panel-head"><div><h3>Recent sales orders</h3><p>Monitor order progress and payment status</p></div><button class="btn btn-sm" data-page="sales">All orders →</button></div>
 <div class="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th><th>PAYMENT</th></tr></thead><tbody>
 <tr><td class="item-primary">SO-2026-0148</td><td>Abebe Trading</td><td>11 Dec 2026</td><td>${money(24500)}</td><td><span class="status processing">Processing</span></td><td><span class="status pending">Partial</span></td></tr>
 <tr><td class="item-primary">SO-2026-0147</td><td>Selam Supermarket</td><td>10 Dec 2026</td><td>${money(38600)}</td><td><span class="status delivered">Delivered</span></td><td><span class="status paid">Paid</span></td></tr>
 <tr><td class="item-primary">SO-2026-0146</td><td>Hana General Store</td><td>10 Dec 2026</td><td>${money(17200)}</td><td><span class="status pending">Pending</span></td><td><span class="status overdue">Unpaid</span></td></tr>
 </tbody></table></div></section>`;
}
function genericPage(key){
 const [title,desc,icon]=moduleInfo[key];
 const action=`<button class="btn" data-action="filter">☷ Filters</button><button class="btn btn-primary" data-action="create" data-module="${key}">＋ Create ${key==="sales"?"order":key==="products"?"product":key==="reps"?"representative":key==="members"?"invitation":key.slice(0,-1)}</button>`;
 const rows = {
 products:[["PRD-0001","Cooking Oil 5L","Stock: 240 units","Groceries",money(780)],["PRD-0002","Rice 25kg","Stock: 86 bags","Staples",money(2350)],["PRD-0003","Laundry Soap","Stock: 420 pcs","Household",money(95)]],
 sales:[["SO-2026-0148","Abebe Trading","11 Dec 2026","Processing",money(24500)],["SO-2026-0147","Selam Supermarket","10 Dec 2026","Delivered",money(38600)],["SO-2026-0146","Hana General Store","10 Dec 2026","Pending",money(17200)]],
 customers:[["CUS-0001","Abebe Trading","Addis Ababa","Active",money(12400)],["CUS-0002","Selam Supermarket","Adama","Active",money(0)],["CUS-0003","Hana General Store","Bishoftu","Active",money(8600)]],
 suppliers:[["SUP-0001","Ethio Wholesale PLC","Addis Ababa","Active",money(32000)],["SUP-0002","Unity Importers","Adama","Active",money(14500)]],
 deliveries:[["DLV-0105","SO-2026-0147","Selam Supermarket","Delivered"],["DLV-0106","SO-2026-0148","Abebe Trading","In transit"],["DLV-0107","SO-2026-0146","Hana General Store","Pending"]],
 purchases:[["PO-0032","Ethio Wholesale PLC","11 Dec 2026","Received",money(74000)],["PO-0031","Unity Importers","09 Dec 2026","Pending",money(28500)]],
 payments:[["PAY-0081","Abebe Trading","11 Dec 2026","Received",money(12000)],["PAY-0080","Unity Importers","10 Dec 2026","Paid",money(8500)]],
 expenses:[["EXP-0012","Transport","10 Dec 2026","Approved",money(2400)],["EXP-0011","Office supplies","09 Dec 2026","Pending",money(950)]],
 reps:[["REP-001","Mekdes T.","Central territory","Active",money(185000)],["REP-002","Dawit K.","East territory","Active",money(142000)]],
 commissions:[["COM-0021","Mekdes T.","November 2026","Pending",money(9250)],["COM-0020","Dawit K.","November 2026","Approved",money(7100)]],
 members:[["USR-001","Workspace owner","owner@company.com","Owner","Active"],["USR-002","Finance user","finance@company.com","Accountant","Active"]]
 }[key] || [];
 const headings = key==="products"?["SKU / PRODUCT","PRODUCT DETAILS","CATEGORY","UNIT PRICE"]:key==="sales"?["ORDER","CUSTOMER","DATE","STATUS","TOTAL"]:key==="customers"?["CUSTOMER ID","CUSTOMER","LOCATION","STATUS","BALANCE"]:key==="suppliers"?["SUPPLIER ID","SUPPLIER","LOCATION","STATUS","BALANCE"]:key==="deliveries"?["DELIVERY ID","ORDER","CUSTOMER","STATUS"]:key==="purchases"?["PURCHASE ID","SUPPLIER","DATE","STATUS","TOTAL"]:key==="payments"?["REFERENCE","ACCOUNT","DATE","STATUS","AMOUNT"]:key==="expenses"?["REFERENCE","CATEGORY","DATE","STATUS","AMOUNT"]:key==="reps"?["REP ID","REPRESENTATIVE","TERRITORY","STATUS","SALES"]:key==="commissions"?["REFERENCE","REPRESENTATIVE","PERIOD","STATUS","AMOUNT"]:["USER ID","MEMBER","EMAIL","ROLE","STATUS"];
 const body=rows.map(r=>`<tr>${r.map((v,i)=>`<td>${i===0?`<span class="item-primary">${v}</span>`:i===1?`${v}`:String(v).includes("Active")||String(v).includes("Delivered")||String(v).includes("Received")||String(v).includes("Approved")?`<span class="status ${String(v).toLowerCase()==="active"||String(v).toLowerCase()==="delivered"||String(v).toLowerCase()==="received"||String(v).toLowerCase()==="approved"?"active":"pending"}">${v}</span>`:v}</td>`).join("")}</tr>`).join("");
 return `${heading(title,desc,action)}
 <div class="toolbar"><div class="search-box"><input id="tableSearch" placeholder="Search ${title.toLowerCase()}..." aria-label="Search table"></div><select><option>All statuses</option><option>Active</option><option>Pending</option><option>Completed</option></select><span class="muted" style="font-size:10px;margin-left:auto">Sample preview records</span></div>
 <section class="panel table-panel"><div class="panel-head"><div><h3>${title} register</h3><p>Structured workspace view · Connect records to activate live data</p></div><button class="btn btn-sm" data-action="export">↓ Export</button></div><div class="table-wrap"><table id="dataTable"><thead><tr>${headings.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${body||`<tr><td colspan="${headings.length}" class="empty-state">No preview records available yet.</td></tr>`}</tbody></table></div></section>
 <div class="grid module-grid" style="margin-top:16px">
 <article class="module-card"><div class="module-symbol">↗</div><div><h3>Operational workflow</h3><p>Records in this module should link to related transactions and maintain a complete activity history.</p></div></article>
 <article class="module-card"><div class="module-symbol">♧</div><div><h3>Access control</h3><p>Actions must be limited by workspace membership and role permissions.</p></div></article>
 <article class="module-card"><div class="module-symbol">▤</div><div><h3>Audit readiness</h3><p>Posted financial and stock transactions should be reversed, not silently deleted.</p></div></article>
 </div>`;
}
function render(page){
 activePage=page;$("pageTitle").textContent=titles[page]||"Workspace";$("breadcrumbPage").textContent=titles[page]||"Workspace";
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 content.innerHTML=page==="dashboard"?dashboard():genericPage(page);
}
content.addEventListener("click",e=>{
 const pageBtn=e.target.closest("[data-page]");if(pageBtn){render(pageBtn.dataset.page);return}
 const link=e.target.closest("[data-page-link]");if(link){e.preventDefault();render(link.dataset.pageLink);return}
 const btn=e.target.closest("[data-action]");if(!btn)return;
 if(btn.dataset.action==="create"){openCreate(btn.dataset.module);return}
 if(btn.dataset.action==="new-sale"){render("sales");openCreate("sales");return}
 if(btn.dataset.action==="export"){toast("Export becomes available when live records are connected.");return}
 if(btn.dataset.action==="filter"){toast("Filters are part of the module implementation phase.");}
});
content.addEventListener("input",e=>{
 if(e.target.id!=="tableSearch")return;const q=e.target.value.toLowerCase();
 document.querySelectorAll("#dataTable tbody tr").forEach(row=>row.style.display=row.textContent.toLowerCase().includes(q)?"":"none");
});
function openCreate(module){
 const name=moduleInfo[module]?.[0]||module;const root=$("modalRoot");
 root.innerHTML=`<div class="modal-backdrop" id="modalBackdrop"><div class="modal"><div class="eyebrow">NEW WORKSPACE RECORD</div><h2>Create ${name}</h2><p>This is the UI foundation. Live record creation will be connected to Firestore after the company and permission model is finalized.</p><div class="modal-grid"><label class="field">Record name<input placeholder="Enter name"></label><label class="field">Reference / code<input placeholder="Auto-generated"></label><label class="field">Date<input type="date" value="${new Date().toISOString().slice(0,10)}"></label><label class="field">Status<select><option>Draft</option><option>Pending</option><option>Active</option></select></label></div><div class="modal-actions"><button class="btn" id="cancelModal">Cancel</button><button class="btn btn-primary" id="saveModal">Save draft preview</button></div></div></div>`;
 $("cancelModal").onclick=()=>root.innerHTML="";
 $("saveModal").onclick=()=>{root.innerHTML="";toast("Preview only: no database record was saved.");};
 $("modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")root.innerHTML=""});
}

if ("serviceWorker" in navigator) { window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.warn("PWA registration:", err))); }
