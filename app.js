import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  increment
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// State Management
let currentLang = localStorage.getItem("hy_lang") || "en";
let currentTab = "dashboard";
let db = null;
let isFirebaseConnected = false;

const state = {
  suppliers: [],
  products: [],
  distributors: [],
  stockEntries: [],
  dispatches: [],
  payments: []
};

// Translations
const i18n = {
  en: {
    appTitle: "HY Distributor Manager",
    appSubtitle: "DISTRIBUTION SYSTEM",
    dashboard: "Dashboard",
    suppliers: "Suppliers & Stock-In",
    products: "Products / Inventory",
    distributors: "Distributors",
    dispatch: "Stock & Dispatch",
    payments: "Payments & Credit",
    settings: "Firebase Status",
    totalSales: "Total Sales",
    availableStock: "Available Stock",
    unpaidCredit: "Unpaid Credit",
    activeDistributors: "Active Distributors",
    newDispatch: "+ New Dispatch",
    newStockIn: "+ Stock-In",
    recordPayment: "+ Record Payment",
    addSupplier: "+ Add Supplier",
    addProduct: "+ Add Product",
    addDistributor: "+ Add Distributor",
    recentDispatches: "Recent Dispatches & Balances",
    supplierDirectory: "Suppliers Directory",
    stockInHistory: "Stock-In History (Purchases)",
    inventoryList: "Warehouse Inventory",
    distributorList: "Distributors Directory",
    paymentHistory: "Payments & Collections",
    statusConnected: "Firebase Live Connected",
    statusDemo: "Demo Mode (Update firebase-config.js)",
    currency: "ETB",
    units: "Units",
    agents: "Agents",
    save: "Save Record",
    cancel: "Cancel"
  },
  am: {
    appTitle: "HY የስርጭት መቆጣጠሪያ",
    appSubtitle: "የአከፋፋዮች ሲስተም",
    dashboard: "ዳሽቦርድ",
    suppliers: "አቅራቢዎች እና ዕቃ መግቢያ",
    products: "የመጋዘን ዕቃዎች",
    distributors: "አከፋፋዮች",
    dispatch: "ስርጭት (Dispatch)",
    payments: "ክፍያ እና ዱቤ",
    settings: "የFirebase ሁኔታ",
    totalSales: "ጠቅላላ ሽያጭ",
    availableStock: "በመጋዘን ያለ ዕቃ",
    unpaidCredit: "ያልተሰበሰበ ዱቤ",
    activeDistributors: "ንቁ አከፋፋዮች",
    newDispatch: "+ አዲስ ስርጭት",
    newStockIn: "+ ዕቃ አስገባ",
    recordPayment: "+ ክፍያ መዝግብ",
    addSupplier: "+ አቅራቢ ጨምር",
    addProduct: "+ ዕቃ ጨምር",
    addDistributor: "+ አከፋፋይ ጨምር",
    recentDispatches: "የቅርብ ጊዜ ስርጭቶች እና ቀሪ ሂሳብ",
    supplierDirectory: "የአቅራቢዎች ዝርዝር",
    stockInHistory: "የገቡ ዕቃዎች ታሪክ",
    inventoryList: "የመጋዘን ዕቃዎች ክምችት",
    distributorList: "የአከፋፋዮች ዝርዝር",
    paymentHistory: "የክፍያዎች ታሪክ",
    statusConnected: "Firebase በቀጥታ ተገናኝቷል",
    statusDemo: "የሙከራ ሁኔታ (firebase-config.js ያስተካክሉ)",
    currency: "ብር",
    units: "ፍሬ/ካርቶን",
    agents: "አከፋፋዮች",
    save: "መዝግብ",
    cancel: "ሰርዝ"
  }
};

function t(key) {
  return i18n[currentLang][key] || key;
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Initialize Firebase or fallback to Demo Data
function initDataLayer() {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
    try {
      const app = initializeApp(firebaseConfig);
      db = getFirestore(app);
      isFirebaseConnected = true;
      subscribeToCollections();
    } catch (err) {
      console.error("Firebase init failed:", err);
      loadDemoData();
    }
  } else {
    loadDemoData();
  }
  updateConnectionBadge();
}

function subscribeToCollections() {
  onSnapshot(query(collection(db, "suppliers"), orderBy("name")), (snap) => {
    state.suppliers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
  onSnapshot(query(collection(db, "products"), orderBy("name")), (snap) => {
    state.products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
  onSnapshot(query(collection(db, "distributors"), orderBy("name")), (snap) => {
    state.distributors = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
  onSnapshot(query(collection(db, "stock_entries"), orderBy("createdAt", "desc")), (snap) => {
    state.stockEntries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
  onSnapshot(query(collection(db, "dispatches"), orderBy("createdAt", "desc")), (snap) => {
    state.dispatches = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
  onSnapshot(query(collection(db, "payments"), orderBy("createdAt", "desc")), (snap) => {
    state.payments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAll();
  });
}

function loadDemoData() {
  const saved = localStorage.getItem("hy_demo_state");
  if (saved) {
    Object.assign(state, JSON.parse(saved));
    renderAll();
    return;
  }
  state.suppliers = [
    { id: "sup1", name: "Mugher Cement Factory", phone: "0911223344", address: "Addis Ababa", balanceOwed: 150000 },
    { id: "sup2", name: "Abyssinia Steel PLC", phone: "0911556677", address: "Debre Zeit", balanceOwed: 0 }
  ];
  state.products = [
    { id: "prod1", name: "OPC Cement (50kg)", sku: "CEM-01", costPrice: 1150, unitPrice: 1300, stockQty: 1200 },
    { id: "prod2", name: "Rebar Steel 12mm", sku: "STL-12", costPrice: 920, unitPrice: 1050, stockQty: 850 }
  ];
  state.distributors = [
    { id: "dist1", name: "Addis East Distributor", phone: "0912345678", zone: "Bole / CMC", creditLimit: 500000, currentBalance: 120000 },
    { id: "dist2", name: "Mercato Wholesale PLC", phone: "0913987654", zone: "Addis Ketema", creditLimit: 800000, currentBalance: 0 }
  ];
  state.dispatches = [
    { id: "disp1", dispatchCode: "DISP-1001", distributorId: "dist1", distributorName: "Addis East Distributor", productName: "OPC Cement (50kg)", qty: 200, totalAmount: 260000, paidAmount: 140000, balanceDue: 120000, status: "Delivered", dateStr: "2026-12-11" }
  ];
  state.stockEntries = [
    { id: "stk1", entryCode: "STK-501", supplierName: "Mugher Cement Factory", productName: "OPC Cement (50kg)", qty: 500, totalCost: 575000, paidAmount: 425000, dateStr: "2026-12-10" }
  ];
  state.payments = [
    { id: "pay1", paymentCode: "PAY-301", partyType: "Distributor", partyName: "Addis East Distributor", amount: 140000, method: "Bank Transfer", dateStr: "2026-12-11" }
  ];
  saveDemo();
  renderAll();
}

function saveDemo() {
  if (!isFirebaseConnected) {
    localStorage.setItem("hy_demo_state", JSON.stringify(state));
  }
}

function updateConnectionBadge() {
  const badge = document.getElementById("firebaseBadge");
  if (!badge) return;
  if (isFirebaseConnected) {
    badge.className = "px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300";
    badge.textContent = "● " + t("statusConnected");
  } else {
    badge.className = "px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300";
    badge.textContent = "● " + t("statusDemo");
  }
}

// Language Switcher
window.setLanguage = function(lang) {
  currentLang = lang;
  localStorage.setItem("hy_lang", lang);
  document.getElementById("btn-en").className = lang === "en" ? "px-2.5 py-1 rounded-md text-xs font-bold bg-yellow-400 text-slate-900" : "px-2.5 py-1 rounded-md text-xs font-medium text-slate-600";
  document.getElementById("btn-am").className = lang === "am" ? "px-2.5 py-1 rounded-md text-xs font-bold bg-yellow-400 text-slate-900" : "px-2.5 py-1 rounded-md text-xs font-medium text-slate-600";
  renderAll();
};

// Navigation Switcher
window.switchTab = function(tab) {
  currentTab = tab;
  document.querySelectorAll(".nav-item").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === tab);
  });
  document.querySelectorAll(".mobile-nav-item").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === tab);
  });
  renderMainContent();
};

function renderAll() {
  // Update static labels
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  updateConnectionBadge();
  renderMainContent();
}

function renderMainContent() {
  const container = document.getElementById("mainView");
  if (!container) return;

  const totalSales = state.dispatches.reduce((sum, d) => sum + Number(d.totalAmount || 0), 0);
  const totalStockUnits = state.products.reduce((sum, p) => sum + Number(p.stockQty || 0), 0);
  const unpaidCredit = state.distributors.reduce((sum, d) => sum + Number(d.currentBalance || 0), 0);
  const activeDistCount = state.distributors.length;

  if (currentTab === "dashboard") {
    container.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div class="silver-card p-5">
          <p class="text-xs font-medium text-slate-500 uppercase">${t("totalSales")}</p>
          <p class="text-2xl font-bold text-slate-900 mt-2">${t("currency")} ${formatMoney(totalSales)}</p>
          <span class="inline-block mt-2 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Live Sync</span>
        </div>
        <div class="silver-card p-5">
          <p class="text-xs font-medium text-slate-500 uppercase">${t("availableStock")}</p>
          <p class="text-2xl font-bold text-slate-900 mt-2">${totalStockUnits.toLocaleString()} ${t("units")}</p>
          <span class="inline-block mt-2 text-xs font-medium text-amber-700 bg-yellow-100 px-2 py-0.5 rounded">${state.products.length} SKUs</span>
        </div>
        <div class="silver-card p-5">
          <p class="text-xs font-medium text-slate-500 uppercase">${t("unpaidCredit")}</p>
          <p class="text-2xl font-bold text-rose-600 mt-2">${t("currency")} ${formatMoney(unpaidCredit)}</p>
          <span class="inline-block mt-2 text-xs font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded">Receivables</span>
        </div>
        <div class="silver-card p-5">
          <p class="text-xs font-medium text-slate-500 uppercase">${t("activeDistributors")}</p>
          <p class="text-2xl font-bold text-slate-900 mt-2">${activeDistCount} ${t("agents")}</p>
          <span class="inline-block mt-2 text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">Active Network</span>
        </div>
      </div>

      <div class="silver-card p-5">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 class="text-base font-bold text-slate-900">${t("recentDispatches")}</h2>
          <div class="flex gap-2">
            <button onclick="openModal('stockIn')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t("newStockIn")}</button>
            <button onclick="openModal('dispatch')" class="gold-btn px-3.5 py-2 rounded-lg text-xs">${t("newDispatch")}</button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
                <th class="py-3 px-2">ID</th>
                <th class="py-3 px-2">Distributor</th>
                <th class="py-3 px-2">Item & Qty</th>
                <th class="py-3 px-2">Total</th>
                <th class="py-3 px-2">Balance Due</th>
                <th class="py-3 px-2">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${state.dispatches.map(d => `
                <tr class="hover:bg-slate-50">
                  <td class="py-3 px-2 font-mono text-xs font-semibold">${d.dispatchCode}</td>
                  <td class="py-3 px-2 font-medium">${d.distributorName}</td>
                  <td class="py-3 px-2 text-slate-600">${d.productName} (${d.qty})</td>
                  <td class="py-3 px-2 font-semibold">${formatMoney(d.totalAmount)}</td>
                  <td class="py-3 px-2 font-semibold ${d.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}">${formatMoney(d.balanceDue)}</td>
                  <td class="py-3 px-2"><span class="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">${d.status}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (currentTab === "suppliers") {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-lg font-bold">${t("supplierDirectory")}</h2>
        <div class="flex gap-2">
          <button onclick="openModal('supplier')" class="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t("addSupplier")}</button>
          <button onclick="openModal('stockIn')" class="gold-btn px-3.5 py-2 rounded-lg text-xs">${t("newStockIn")}</button>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        ${state.suppliers.map(s => `
          <div class="silver-card p-4 flex justify-between items-center">
            <div>
              <h3 class="font-bold text-slate-900">${s.name}</h3>
              <p class="text-xs text-slate-500">${s.phone} • ${s.address}</p>
            </div>
            <div class="text-right">
              <p class="text-xs text-slate-500">Payable Balance</p>
              <p class="font-bold text-sm ${s.balanceOwed > 0 ? 'text-rose-600' : 'text-emerald-600'}">${t("currency")} ${formatMoney(s.balanceOwed)}</p>
            </div>
          </div>
        `).join("")}
      </div>

      <div class="silver-card p-5">
        <h3 class="text-base font-bold mb-3">${t("stockInHistory")}</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
                <th class="py-2 px-2">Code</th>
                <th class="py-2 px-2">Supplier</th>
                <th class="py-2 px-2">Product</th>
                <th class="py-2 px-2">Qty Added</th>
                <th class="py-2 px-2">Total Cost</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${state.stockEntries.map(e => `
                <tr>
                  <td class="py-2.5 px-2 font-mono text-xs">${e.entryCode}</td>
                  <td class="py-2.5 px-2 font-medium">${e.supplierName}</td>
                  <td class="py-2.5 px-2">${e.productName}</td>
                  <td class="py-2.5 px-2 font-semibold text-emerald-700">+${e.qty}</td>
                  <td class="py-2.5 px-2">${formatMoney(e.totalCost)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (currentTab === "products") {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold">${t("inventoryList")}</h2>
        <button onclick="openModal('product')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("addProduct")}</button>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">SKU</th>
              <th class="py-3 px-2">Product Name</th>
              <th class="py-3 px-2">Cost Price</th>
              <th class="py-3 px-2">Selling Price</th>
              <th class="py-3 px-2">In Stock</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.products.map(p => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${p.sku}</td>
                <td class="py-3 px-2 font-semibold">${p.name}</td>
                <td class="py-3 px-2 text-slate-600">${formatMoney(p.costPrice)}</td>
                <td class="py-3 px-2 font-semibold">${formatMoney(p.unitPrice)}</td>
                <td class="py-3 px-2"><span class="px-2.5 py-1 rounded-full text-xs font-bold ${p.stockQty < 100 ? 'bg-rose-100 text-rose-700' : 'bg-yellow-100 text-amber-900'}">${p.stockQty} ${t("units")}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "distributors") {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold">${t("distributorList")}</h2>
        <button onclick="openModal('distributor')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("addDistributor")}</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${state.distributors.map(d => `
          <div class="silver-card p-5">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="font-bold text-slate-900">${d.name}</h3>
                <p class="text-xs text-slate-500 mt-0.5">${d.zone} • ${d.phone}</p>
              </div>
              <span class="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">Active</span>
            </div>
            <div class="mt-4 pt-3 border-t border-slate-100 flex justify-between text-xs">
              <div>
                <span class="text-slate-500 block">Credit Limit</span>
                <span class="font-semibold text-slate-800">${formatMoney(d.creditLimit)}</span>
              </div>
              <div class="text-right">
                <span class="text-slate-500 block">Current Balance</span>
                <span class="font-bold ${d.currentBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}">${formatMoney(d.currentBalance)}</span>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  } else if (currentTab === "dispatch") {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold">${t("recentDispatches")}</h2>
        <button onclick="openModal('dispatch')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("newDispatch")}</button>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">Dispatch ID</th>
              <th class="py-3 px-2">Distributor</th>
              <th class="py-3 px-2">Product</th>
              <th class="py-3 px-2">Qty</th>
              <th class="py-3 px-2">Total</th>
              <th class="py-3 px-2">Paid</th>
              <th class="py-3 px-2">Balance</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.dispatches.map(d => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${d.dispatchCode}</td>
                <td class="py-3 px-2 font-medium">${d.distributorName}</td>
                <td class="py-3 px-2">${d.productName}</td>
                <td class="py-3 px-2">${d.qty}</td>
                <td class="py-3 px-2 font-semibold">${formatMoney(d.totalAmount)}</td>
                <td class="py-3 px-2 text-emerald-700">${formatMoney(d.paidAmount)}</td>
                <td class="py-3 px-2 font-bold ${d.balanceDue > 0 ? 'text-rose-600' : 'text-slate-600'}">${formatMoney(d.balanceDue)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "payments") {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold">${t("paymentHistory")}</h2>
        <button onclick="openModal('payment')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("recordPayment")}</button>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">Ref ID</th>
              <th class="py-3 px-2">Type</th>
              <th class="py-3 px-2">Name</th>
              <th class="py-3 px-2">Method</th>
              <th class="py-3 px-2">Amount</th>
              <th class="py-3 px-2">Date</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.payments.map(p => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${p.paymentCode}</td>
                <td class="py-3 px-2"><span class="px-2 py-0.5 rounded text-xs font-medium bg-slate-100">${p.partyType}</span></td>
                <td class="py-3 px-2 font-semibold">${p.partyName}</td>
                <td class="py-3 px-2">${p.method}</td>
                <td class="py-3 px-2 font-bold text-emerald-700">${formatMoney(p.amount)}</td>
                <td class="py-3 px-2 text-xs text-slate-500">${p.dateStr || ""}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }
}

// Modal Handling
window.openModal = function(type) {
  const modal = document.getElementById("modalOverlay");
  const body = document.getElementById("modalContent");
  modal.classList.remove("hidden");

  if (type === "supplier") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("addSupplier")}</h3>
      <form onsubmit="submitSupplier(event)" class="space-y-3">
        <input required name="name" placeholder="Supplier / Factory Name" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="phone" placeholder="Phone Number" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="address" placeholder="Address / City" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "product") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("addProduct")}</h3>
      <form onsubmit="submitProduct(event)" class="space-y-3">
        <input required name="name" placeholder="Product Name (e.g. Cement 50kg)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="sku" placeholder="SKU Code (e.g. CEM-01)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="grid grid-cols-2 gap-2">
          <input required type="number" step="0.01" name="costPrice" placeholder="Cost Price" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          <input required type="number" step="0.01" name="unitPrice" placeholder="Selling Price" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        </div>
        <input required type="number" name="stockQty" placeholder="Initial Stock Quantity" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "distributor") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("addDistributor")}</h3>
      <form onsubmit="submitDistributor(event)" class="space-y-3">
        <input required name="name" placeholder="Distributor / Agent Name" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="phone" placeholder="Phone Number" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="zone" placeholder="Territory / Zone" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required type="number" name="creditLimit" placeholder="Credit Limit (ETB)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "stockIn") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("newStockIn")}</h3>
      <form onsubmit="submitStockIn(event)" class="space-y-3">
        <select required name="supplierId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- Select Supplier --</option>
          ${state.suppliers.map(s => `<option value="${s.id}">${s.name}</option>`).join("")}
        </select>
        <select required name="productId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- Select Product --</option>
          ${state.products.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stockQty})</option>`).join("")}
        </select>
        <input required type="number" min="1" name="qty" placeholder="Quantity Received" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required type="number" step="0.01" min="0" name="paidAmount" placeholder="Amount Paid to Supplier (ETB)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "dispatch") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("newDispatch")}</h3>
      <form onsubmit="submitDispatch(event)" class="space-y-3">
        <select required name="distributorId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- Select Distributor --</option>
          ${state.distributors.map(d => `<option value="${d.id}">${d.name}</option>`).join("")}
        </select>
        <select required name="productId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- Select Product --</option>
          ${state.products.map(p => `<option value="${p.id}">${p.name} (${formatMoney(p.unitPrice)} ETB | Avail: ${p.stockQty})</option>`).join("")}
        </select>
        <input required type="number" min="1" name="qty" placeholder="Quantity to Dispatch" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required type="number" step="0.01" min="0" name="paidAmount" placeholder="Upfront Cash Paid (0 for Full Credit)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "payment") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("recordPayment")}</h3>
      <form onsubmit="submitPayment(event)" class="space-y-3">
        <select required name="distributorId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- Select Distributor --</option>
          ${state.distributors.map(d => `<option value="${d.id}">${d.name} (Due: ${formatMoney(d.currentBalance)})</option>`).join("")}
        </select>
        <input required type="number" step="0.01" min="1" name="amount" placeholder="Payment Amount (ETB)" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <select required name="method" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="Cash">Cash</option>
          <option value="Telebirr">Telebirr</option>
          <option value="Bank Transfer">Bank Transfer (CBE / Awash / Siket)</option>
        </select>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  }
};

window.closeModal = function() {
  document.getElementById("modalOverlay").classList.add("hidden");
};

// Form Submissions
window.submitSupplier = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = { name: fd.get("name"), phone: fd.get("phone"), address: fd.get("address"), balanceOwed: 0 };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "suppliers"), data);
  } else {
    state.suppliers.push({ id: "sup_" + Date.now(), ...data });
    saveDemo(); renderAll();
  }
  closeModal();
};

window.submitProduct = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    name: fd.get("name"),
    sku: fd.get("sku"),
    costPrice: Number(fd.get("costPrice")),
    unitPrice: Number(fd.get("unitPrice")),
    stockQty: Number(fd.get("stockQty"))
  };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "products"), data);
  } else {
    state.products.push({ id: "prod_" + Date.now(), ...data });
    saveDemo(); renderAll();
  }
  closeModal();
};

window.submitDistributor = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    name: fd.get("name"),
    phone: fd.get("phone"),
    zone: fd.get("zone"),
    creditLimit: Number(fd.get("creditLimit")),
    currentBalance: 0
  };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "distributors"), data);
  } else {
    state.distributors.push({ id: "dist_" + Date.now(), ...data });
    saveDemo(); renderAll();
  }
  closeModal();
};

window.submitStockIn = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const sup = state.suppliers.find(s => s.id === fd.get("supplierId"));
  const prod = state.products.find(p => p.id === fd.get("productId"));
  const qty = Number(fd.get("qty"));
  const paidAmount = Number(fd.get("paidAmount"));
  const totalCost = qty * Number(prod.costPrice || 0);
  const owed = Math.max(0, totalCost - paidAmount);
  const entry = {
    entryCode: "STK-" + Math.floor(1000 + Math.random() * 9000),
    supplierId: sup.id,
    supplierName: sup.name,
    productId: prod.id,
    productName: prod.name,
    qty,
    totalCost,
    paidAmount,
    dateStr: new Date().toISOString().split("T")[0],
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "stock_entries"), entry);
    await updateDoc(doc(db, "products", prod.id), { stockQty: increment(qty) });
    if (owed > 0) await updateDoc(doc(db, "suppliers", sup.id), { balanceOwed: increment(owed) });
  } else {
    state.stockEntries.unshift({ id: "stk_" + Date.now(), ...entry });
    prod.stockQty += qty;
    sup.balanceOwed += owed;
    saveDemo(); renderAll();
  }
  closeModal();
};

window.submitDispatch = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const dist = state.distributors.find(d => d.id === fd.get("distributorId"));
  const prod = state.products.find(p => p.id === fd.get("productId"));
  const qty = Number(fd.get("qty"));
  if (qty > prod.stockQty) {
    alert("Insufficient warehouse stock!");
    return;
  }
  const paidAmount = Number(fd.get("paidAmount"));
  const totalAmount = qty * Number(prod.unitPrice || 0);
  const balanceDue = Math.max(0, totalAmount - paidAmount);
  const disp = {
    dispatchCode: "DISP-" + Math.floor(1000 + Math.random() * 9000),
    distributorId: dist.id,
    distributorName: dist.name,
    productId: prod.id,
    productName: prod.name,
    qty,
    totalAmount,
    paidAmount,
    balanceDue,
    status: "Delivered",
    dateStr: new Date().toISOString().split("T")[0],
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "dispatches"), disp);
    await updateDoc(doc(db, "products", prod.id), { stockQty: increment(-qty) });
    if (balanceDue > 0) await updateDoc(doc(db, "distributors", dist.id), { currentBalance: increment(balanceDue) });
  } else {
    state.dispatches.unshift({ id: "disp_" + Date.now(), ...disp });
    prod.stockQty -= qty;
    dist.currentBalance += balanceDue;
    saveDemo(); renderAll();
  }
  closeModal();
};

window.submitPayment = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const dist = state.distributors.find(d => d.id === fd.get("distributorId"));
  const amount = Number(fd.get("amount"));
  const pay = {
    paymentCode: "PAY-" + Math.floor(1000 + Math.random() * 9000),
    partyType: "Distributor",
    partyId: dist.id,
    partyName: dist.name,
    amount,
    method: fd.get("method"),
    dateStr: new Date().toISOString().split("T")[0],
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  if (isFirebaseConnected) {
    await addDoc(collection(db, "payments"), pay);
    await updateDoc(doc(db, "distributors", dist.id), { currentBalance: increment(-amount) });
  } else {
    state.payments.unshift({ id: "pay_" + Date.now(), ...pay });
    dist.currentBalance = Math.max(0, dist.currentBalance - amount);
    saveDemo(); renderAll();
  }
  closeModal();
};

// Boot
document.addEventListener("DOMContentLoaded", () => {
  initDataLayer();
  setLanguage(currentLang);
});
