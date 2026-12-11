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
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig as fileConfig } from "./firebase-config.js";

// App State
let currentLang = localStorage.getItem("hy_lang") || "en";
let currentTab = localStorage.getItem("hy_active_tab") || "dashboard";
let db = null;
let auth = null;
let isFirebaseConnected = false;
let currentUser = null;

// Collapsible Settings State
const collapsibleState = {
  sec1: false,
  sec2: false,
  sec3: false
};

// Settings State
const defaultSettings = {
  companyName: "HY Distribution Enterprise",
  companyPhone: "+251 911 000 000",
  companyAddress: "Addis Ababa, Ethiopia",
  currency: "ETB",
  receiptFooter: "Thank you for your business! Goods sold are subject to company return policy.",
  lowStockThreshold: 100,
  defaultCreditDays: 15,
  enforceCreditLimit: true,
  requireLogin: false,
  adminPin: "1234",
  userRole: "Admin",
  logoBase64: ""
};

const settings = Object.assign({}, defaultSettings, JSON.parse(localStorage.getItem("hy_settings") || "null") || {});

const state = {
  suppliers: [],
  products: [],
  distributors: [],
  stockEntries: [],
  dispatches: [],
  returns: [],
  payments: []
};

// Filter States
let searchQuery = "";
let filterDateFrom = "";
let filterDateTo = "";
let filterStatus = "ALL";
let creditFilterMode = "ALL";
let creditSearchQuery = "";
let creditZoneFilter = "ALL";
let reportDateFrom = "";
let reportDateTo = "";
let reportSelectedMonth = "";
let selectedStatementDistributorId = "";

// Full Bilingual Dictionary (English & Amharic)
const i18n = {
  en: {
    appSubtitle: "DISTRIBUTION SYSTEM",
    loginSubtitle: "Manage Your Distribution Business Efficiently",
    welcomeBack: "Welcome Back!",
    signInDesc: "Sign in to your account to continue",
    emailLabel: "Email Address",
    passwordLabel: "Password",
    roleLabel: "Role",
    roleAdminOption: "Admin (Full Access)",
    roleSalesOption: "Sales / Storekeeper",
    signInBtn: "Login",
    allRightsReserved: "All rights reserved.",
    dashboard: "Dashboard",
    dashboardOverline: "HY DISTRIBUTION OVERVIEW",
    dashboardSub: "Welcome back. Here's what's happening with your business.",
    suppliers: "Suppliers & Stock-In",
    products: "Warehouse Stock",
    distributors: "Distributors",
    dispatch: "Stock & Dispatch",
    returns: "Sales Returns",
    credit: "Credit & Receivables",
    payments: "Payments & Collections",
    reports: "Reports & Analytics",
    settings: "Settings",
    totalSales: "Total Sales",
    grossProfit: "Estimated Profit",
    availableStock: "Available Stock",
    unpaidCredit: "Unpaid Credit",
    activeDistributors: "Active Distributors",
    newDispatch: "+ Multi-Item Dispatch",
    newStockIn: "+ Stock-In",
    newReturn: "+ Record Return",
    recordPayment: "+ Record Payment",
    paySupplier: "+ Pay Supplier",
    addSupplier: "+ Add Supplier",
    addProduct: "+ Add Product",
    addDistributor: "+ Add Distributor",
    recentDispatches: "Dispatches & Invoices",
    recentDispatchesSub: "Latest transactions across your distribution network",
    supplierDirectory: "Suppliers Directory",
    stockInHistory: "Stock-In History",
    inventoryList: "Warehouse Inventory",
    distributorList: "Distributors Directory",
    returnsHistory: "Returned Goods Log",
    creditTitle: "Credit Ledger & Receivables",
    paymentHistory: "Payments & Collections",
    reportsTitle: "Business & Financial Reports",
    settingsTitle: "System, Security & Backup Settings",
    exportCsv: "Export CSV",
    printReceipt: "Print / PDF",
    printBtn: "Print",
    lowStockAlerts: "System Alerts",
    noAlerts: "All stock & credit levels are healthy.",
    statusLive: "Live",
    units: "Units",
    agents: "Agents",
    save: "Save",
    cancel: "Cancel",
    logout: "Sign Out",
    activeRoleLabel: "Role:",
    statement: "Statement",
    followUp: "Follow-up",
    today: "Today",
    thisWeek: "This Week",
    thisMonth: "This Month",
    allTime: "All Time",
    selectMonth: "Select Month",
    salesOverview: "Sales Overview",
    salesOverviewSub: "Dispatch value for the last six months",
    last6Months: "Last 6 Months",
    totalDispatchedSales: "Total dispatched sales",
    stockAlertTitle: "Stock Alert",
    stockAlertSub: "Inventory requiring attention",
    lowStockTag: "Low stock",
    remainingTag: "remaining",
    stockGoodTitle: "Stock levels look good",
    stockGoodSub: "No products below the alert threshold.",
    viewInventory: "View inventory →",
    quickActions: "Quick Actions",
    quickActionsSub: "Common tasks for your daily operations",
    qaNewDispatchSub: "Create stock dispatch",
    qaAddDistSub: "Register a new agent",
    qaStockEntrySub: "Receive new inventory",
    qaViewReportsSub: "Analyze performance",
    recentActivity: "Recent Activity",
    recentActivitySub: "Latest dispatch updates",
    viewAll: "View all →",
    noActivityTitle: "No activity yet",
    noActivitySub: "Your recent dispatches will appear here.",
    noDispatchRecords: "No dispatch records yet. Create your first dispatch to get started.",
    colIdDate: "ID / Date",
    colDistributor: "Distributor",
    colItems: "Items",
    colTotal: "Total",
    colBalance: "Balance",
    colStatus: "Status",
    colReceipt: "Receipt",
    colPaid: "Paid",
    colAction: "Action",
    colSku: "SKU",
    colProductName: "Product Name",
    colCostPrice: "Cost Price",
    colSellingPrice: "Selling Price",
    colInStock: "In Stock",
    colSupplier: "Supplier",
    colProduct: "Product",
    colQtyAdded: "Qty Added",
    colTotalCost: "Total Cost",
    colReturnId: "Return ID",
    colProductReturned: "Product Returned",
    colQty: "Qty",
    colCreditDeducted: "Credit Deducted",
    colReason: "Reason",
    colCreditLimitUsage: "Credit Limit & Usage",
    colCreditDue: "Credit Due",
    colDueDateAging: "Due Date / Aging",
    colFollowUpNote: "Follow-up / Note",
    colRefId: "Ref ID",
    colParty: "Party",
    colName: "Name",
    colMethod: "Method",
    colAmount: "Amount",
    colDate: "Date",
    activeSkus: "active SKUs",
    registered: "registered",
    outstandingReceivables: "Outstanding receivables",
    dispatchesCount: "dispatches"
  },
  am: {
    appSubtitle: "የአከፋፋዮች እና ስርጭት ሲስተም",
    loginSubtitle: "የስርጭት እና የንግድ እንቅስቃሴዎን በብቃት ያቀናብሩ",
    welcomeBack: "እንኳን ደህና መጡ!",
    signInDesc: "ወደ ሲስተሙ ለመግባት መለያዎን ያስገቡ",
    emailLabel: "ኢሜይል አድራሻ",
    passwordLabel: "የይለፍ ቃል (Password)",
    roleLabel: "የተጠቃሚ ሚና (Role)",
    roleAdminOption: "አድሚን (ሙሉ ስልጣን)",
    roleSalesOption: "ሽያጭ / መጋዘን ሠራተኛ",
    signInBtn: "ግባ (Login)",
    allRightsReserved: "መብቱ በህግ የተጠበቀ ነው።",
    dashboard: "ዳሽቦርድ",
    dashboardOverline: "የ HY ስርጭት አጠቃላይ እይታ",
    dashboardSub: "እንኳን ደህና መጡ። የንግድዎ የዛሬ አጠቃላይ ሁኔታ ይኸውና።",
    suppliers: "አቅራቢዎች እና ዕቃ መግቢያ",
    products: "የመጋዘን ዕቃዎች",
    distributors: "አከፋፋዮች",
    dispatch: "ስርጭት (Dispatch)",
    returns: "የተመላሽ ዕቃዎች",
    credit: "ዱቤ እና ዕዳ ክትትል (Credit)",
    payments: "ክፍያዎች (Payments)",
    reports: "ሪፖርቶች (Reports)",
    settings: "ቅንብሮች (Settings)",
    totalSales: "ጠቅላላ ሽያጭ",
    grossProfit: "የተገመተ ትርፍ",
    availableStock: "በመጋዘን ያለ ዕቃ",
    unpaidCredit: "ያልተሰበሰበ ዱቤ",
    activeDistributors: "ንቁ አከፋፋዮች",
    newDispatch: "+ አዲስ ስርጭት",
    newStockIn: "+ ዕቃ አስገባ",
    newReturn: "+ ተመላሽ መዝግብ",
    recordPayment: "+ ክፍያ መዝግብ",
    paySupplier: "+ ለአቅራቢ ክፈል",
    addSupplier: "+ አቅራቢ ጨምር",
    addProduct: "+ ዕቃ ጨምር",
    addDistributor: "+ አከፋፋይ ጨምር",
    recentDispatches: "የስርጭት እና ደረሰኝ ዝርዝር",
    recentDispatchesSub: "በአከፋፋዮች መረብ ውስጥ የተከናወኑ የቅርብ ጊዜ ግብይቶች",
    supplierDirectory: "የአቅራቢዎች ዝርዝር",
    stockInHistory: "የገቡ ዕቃዎች ታሪክ",
    inventoryList: "የመጋዘን ዕቃዎች ክምችት",
    distributorList: "የአከፋፋዮች ዝርዝር",
    returnsHistory: "የተመለሱ ዕቃዎች ዝርዝር",
    creditTitle: "የዱቤ እና የሚሰበሰብ ገንዘብ ዝርዝር",
    paymentHistory: "የክፍያዎች ታሪክ",
    reportsTitle: "የንግድ እና የሂሳብ ሪፖርቶች",
    settingsTitle: "የሲስተም፣ ደህንነት እና ባክአፕ ቅንብሮች",
    exportCsv: "Excel/CSV አውርድ",
    printReceipt: "ደረሰኝ አትም / PDF",
    printBtn: "አትም",
    lowStockAlerts: "የሲስተም ማንቂያዎች",
    noAlerts: "ሁሉም ዕቃዎች እና ክፍያዎች በጥሩ ሁኔታ ላይ ናቸው።",
    statusLive: "ቀጥታ (Live)",
    units: "ፍሬ/ካርቶን",
    agents: "አከፋፋዮች",
    save: "አስቀምጥ",
    cancel: "ሰርዝ",
    logout: "ውጣ",
    activeRoleLabel: "ሚና:",
    statement: "መግለጫ (Statement)",
    followUp: "ክትትል/ማስታወሻ",
    today: "ዛሬ",
    thisWeek: "ይህ ሳምንት",
    thisMonth: "ይህ ወር",
    allTime: "ሁሉም ጊዜ",
    selectMonth: "ወር ይምረጡ",
    salesOverview: "የሽያጭ አጠቃላይ እይታ",
    salesOverviewSub: "ባለፉት ስድስት ወራት የስርጭት ዋጋ",
    last6Months: "ያለፉት 6 ወራት",
    totalDispatchedSales: "ጠቅላላ የተላከ ሽያጭ",
    stockAlertTitle: "የክምችት ማንቂያ",
    stockAlertSub: "ትኩረት የሚሹ ዕቃዎች",
    lowStockTag: "አነስተኛ ክምችት",
    remainingTag: "ቀሪ",
    stockGoodTitle: "የክምችት መጠን ጥሩ ነው",
    stockGoodSub: "ከማንቂያ ደረጃ በታች የወረደ ዕቃ የለም።",
    viewInventory: "መጋዘን ይመልከቱ →",
    quickActions: "ፈጣን እርምጃዎች",
    quickActionsSub: "ለዕለታዊ ስራዎች የተመቻቹ አቋራጮች",
    qaNewDispatchSub: "አዲስ የዕቃ ስርጭት ይመዝግቡ",
    qaAddDistSub: "አዲስ አከፋፋይ ያስመዝግቡ",
    qaStockEntrySub: "አዲስ ዕቃ ወደ መጋዘን ያስገቡ",
    qaViewReportsSub: "የአፈጻጸም ትንታኔ ይመልከቱ",
    recentActivity: "የቅርብ ጊዜ እንቅስቃሴዎች",
    recentActivitySub: "የቅርብ ጊዜ የስርጭት ዝመናዎች",
    viewAll: "ሁሉንም ይመልከቱ →",
    noActivityTitle: "እስካሁን እንቅስቃሴ የለም",
    noActivitySub: "የቅርብ ጊዜ ስርጭቶች እዚህ ይታያሉ።",
    noDispatchRecords: "እስካሁን የተመዘገበ ስርጭት የለም። ለመጀመር አዲስ ስርጭት ይፍጠሩ።",
    colIdDate: "መለያ / ቀን",
    colDistributor: "አከፋፋይ",
    colItems: "ዕቃዎች",
    colTotal: "ጠቅላላ",
    colBalance: "ቀሪ ሂሳብ",
    colStatus: "ሁኔታ",
    colReceipt: "ደረሰኝ",
    colPaid: "የተከፈለ",
    colAction: "ድርጊት",
    colSku: "ኮድ (SKU)",
    colProductName: "የዕቃው ስም",
    colCostPrice: "የመግዣ ዋጋ",
    colSellingPrice: "የመሸጫ ዋጋ",
    colInStock: "በመጋዘን ያለ",
    colSupplier: "አቅራቢ",
    colProduct: "ዕቃ",
    colQtyAdded: "የገባ ብዛት",
    colTotalCost: "ጠቅላላ ወጪ",
    colReturnId: "የተመላሽ መለያ",
    colProductReturned: "የተመለሰ ዕቃ",
    colQty: "ብዛት",
    colCreditDeducted: "የተቀነሰ ዱቤ",
    colReason: "ምክንያት",
    colCreditLimitUsage: "የዱቤ ገደብ እና አጠቃቀም",
    colCreditDue: "የሚከፈል ዱቤ",
    colDueDateAging: "የመክፈያ ቀን / ቆይታ",
    colFollowUpNote: "ክትትል / ማስታወሻ",
    colRefId: "ማጣቀሻ ቁጥር",
    colParty: "ወገን",
    colName: "ስም",
    colMethod: "የክፍያ ዘዴ",
    colAmount: "መጠን",
    colDate: "ቀን",
    activeSkus: "ንቁ ዕቃዎች",
    registered: "ተመዝግበዋል",
    outstandingReceivables: "ያልተሰበሰበ ገንዘብ",
    dispatchesCount: "ስርጭቶች"
  }
};

function t(key) {
  return i18n[currentLang]?.[key] || i18n.en[key] || key;
}

function fmt(num) {
  return Number(num || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function addDaysToDateStr(dateStr, days) {
  const base = dateStr ? new Date(dateStr + "T00:00:00") : new Date();
  base.setDate(base.getDate() + Number(days || 15));
  return base.toISOString().split("T")[0];
}

function getDaysRemaining(dueDateStr) {
  if (!dueDateStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr + "T00:00:00");
  return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

function getDistributorCreditSummary(dist) {
  const openDispatches = state.dispatches
    .filter(d => d.distributorId === dist.id && Number(d.balanceDue || 0) > 0)
    .sort((a, b) => (a.dueDateStr || a.dateStr || "").localeCompare(b.dueDateStr || b.dateStr || ""));

  const earliestDueDate = openDispatches.length > 0
    ? (openDispatches[0].dueDateStr || addDaysToDateStr(openDispatches[0].dateStr, settings.defaultCreditDays || 15))
    : null;

  const daysLeft = earliestDueDate ? getDaysRemaining(earliestDueDate) : null;
  const isOverdue = Number(dist.currentBalance || 0) > 0 && daysLeft !== null && daysLeft < 0;
  const isDueSoon = Number(dist.currentBalance || 0) > 0 && daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;

  return {
    openInvoicesCount: openDispatches.length,
    earliestDueDate,
    daysLeft,
    isOverdue,
    isDueSoon
  };
}

function getDistributorLedgerEntries(distributorId) {
  const entries = [];

  state.dispatches
    .filter(d => d.distributorId === distributorId)
    .forEach(d => {
      const itemsText = (d.items || [{ productName: d.productName || "Item", qty: d.qty || 1 }])
        .map(i => `${i.productName} (${i.qty})`)
        .join(", ");
      entries.push({
        sortKey: d.dateStr || "",
        dateStr: d.dateStr || "",
        refCode: d.dispatchCode,
        type: "Dispatch / Invoice",
        details: itemsText,
        debit: Number(d.totalAmount || 0),
        credit: Number(d.paidAmount || 0)
      });
    });

  state.returns
    .filter(r => r.distributorId === distributorId)
    .forEach(r => {
      entries.push({
        sortKey: r.dateStr || "",
        dateStr: r.dateStr || "",
        refCode: r.returnCode,
        type: "Sales Return",
        details: `${r.productName} (+${r.qty}) - ${r.reason || ""}`,
        debit: 0,
        credit: Number(r.creditValue || 0)
      });
    });

  state.payments
    .filter(p => p.partyType !== "Supplier" && (p.partyId === distributorId || p.partyName === (state.distributors.find(x => x.id === distributorId)?.name)))
    .forEach(p => {
      entries.push({
        sortKey: p.dateStr || "",
        dateStr: p.dateStr || "",
        refCode: p.paymentCode,
        type: "Payment Collected",
        details: `Method: ${p.method || "Cash"}${p.note ? ` • ${p.note}` : ""}`,
        debit: 0,
        credit: Number(p.amount || 0)
      });
    });

  entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  let runningBalance = 0;
  return entries.map(e => {
    runningBalance += (e.debit - e.credit);
    return { ...e, runningBalance };
  });
}

function getSupplierLedgerEntries(supplierId) {
  const entries = [];
  state.stockEntries
    .filter(e => e.supplierId === supplierId)
    .forEach(e => {
      entries.push({
        sortKey: e.dateStr || "",
        dateStr: e.dateStr || "",
        refCode: e.entryCode,
        type: "Stock-In Purchase",
        details: `${e.productName} (+${e.qty})`,
        debit: Number(e.totalCost || 0),
        credit: Number(e.paidAmount || 0)
      });
    });

  state.payments
    .filter(p => p.partyType === "Supplier" && p.partyId === supplierId)
    .forEach(p => {
      entries.push({
        sortKey: p.dateStr || "",
        dateStr: p.dateStr || "",
        refCode: p.paymentCode,
        type: "Supplier Payment",
        details: `Method: ${p.method || "Bank Transfer"}${p.note ? ` • ${p.note}` : ""}`,
        debit: 0,
        credit: Number(p.amount || 0)
      });
    });

  entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  let runningBalance = 0;
  return entries.map(e => {
    runningBalance += (e.debit - e.credit);
    return { ...e, runningBalance };
  });
}

function getActiveFirebaseConfig() {
  const custom = localStorage.getItem("hy_custom_firebase");
  if (custom) {
    try { return JSON.parse(custom); } catch (e) {}
  }
  return fileConfig;
}

function initDataLayer() {
  const cfg = getActiveFirebaseConfig();
  if (cfg && cfg.apiKey && cfg.apiKey !== "YOUR_API_KEY") {
    try {
      const app = initializeApp(cfg);
      db = getFirestore(app);
      auth = getAuth(app);
      isFirebaseConnected = true;

      if (settings.requireLogin) {
        onAuthStateChanged(auth, (user) => {
          currentUser = user;
          if (!user) {
            showLoginScreen();
          } else {
            hideLoginScreen();
            subscribeToCollections();
          }
        });
      } else {
        hideLoginScreen();
        subscribeToCollections();
      }
    } catch (err) {
      console.error("Firebase init error:", err);
      isFirebaseConnected = false;
      loadDemoData();
    }
  } else {
    isFirebaseConnected = false;
    if (settings.requireLogin && !sessionStorage.getItem("hy_demo_logged_in")) {
      showLoginScreen();
    } else {
      hideLoginScreen();
      loadDemoData();
    }
  }
  applyBranding();
  updateConnectionBadge();
}

function showLoginScreen() {
  document.getElementById("loginOverlay")?.classList.remove("hidden");
}
function hideLoginScreen() {
  document.getElementById("loginOverlay")?.classList.add("hidden");
}

window.handleLogin = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const email = fd.get("email");
  const password = fd.get("password");
  const role = fd.get("role");

  if (role === "Admin" && settings.adminPin) {
    const enteredPin = prompt("Enter Admin PIN to unlock Admin access:");
    if (enteredPin !== settings.adminPin) {
      alert("Invalid Admin PIN! Signing in as Sales / Storekeeper.");
      settings.userRole = "Sales";
    } else {
      settings.userRole = "Admin";
    }
  } else {
    settings.userRole = role;
  }
  localStorage.setItem("hy_settings", JSON.stringify(settings));

  if (isFirebaseConnected && auth) {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      alert("Login Failed: " + err.message);
    }
  } else {
    sessionStorage.setItem("hy_demo_logged_in", "true");
    hideLoginScreen();
    loadDemoData();
  }
};

window.handleLogout = async function() {
  if (isFirebaseConnected && auth) {
    await signOut(auth);
  }
  sessionStorage.removeItem("hy_demo_logged_in");
  if (settings.requireLogin) showLoginScreen();
  else alert("Signed out of current session.");
};

window.requestAdminUnlock = function() {
  const pin = prompt("Enter Admin PIN to unlock Admin & Settings:");
  if (pin === null) return;
  if (pin === (settings.adminPin || "1234")) {
    settings.userRole = "Admin";
    localStorage.setItem("hy_settings", JSON.stringify(settings));
    renderAll();
    alert("Admin mode unlocked!");
  } else {
    alert("Incorrect PIN.");
  }
};

window.toggleCollapsible = function(key) {
  collapsibleState[key] = !collapsibleState[key];
  renderMainContent();
};

function subscribeToCollections() {
  onSnapshot(query(collection(db, "suppliers"), orderBy("name")), s => { state.suppliers = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("suppliers error:", err));
  onSnapshot(query(collection(db, "products"), orderBy("name")), s => { state.products = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("products error:", err));
  onSnapshot(query(collection(db, "distributors"), orderBy("name")), s => { state.distributors = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("distributors error:", err));
  onSnapshot(query(collection(db, "stock_entries"), orderBy("createdAt", "desc")), s => { state.stockEntries = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("stock_entries error:", err));
  onSnapshot(query(collection(db, "dispatches"), orderBy("createdAt", "desc")), s => { state.dispatches = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("dispatches error:", err));
  onSnapshot(query(collection(db, "returns"), orderBy("createdAt", "desc")), s => { state.returns = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("returns error:", err));
  onSnapshot(query(collection(db, "payments"), orderBy("createdAt", "desc")), s => { state.payments = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAll(); }, err => console.error("payments error:", err));
}

function loadDemoData() {
  const saved = localStorage.getItem("hy_demo_state_v5");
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
    { id: "prod2", name: "Rebar Steel 12mm", sku: "STL-12", costPrice: 920, unitPrice: 1050, stockQty: 85 }
  ];
  state.distributors = [
    { id: "dist1", name: "Addis East Distributor", phone: "0912345678", zone: "Bole / CMC", creditLimit: 500000, currentBalance: 120000, followUpNote: "Promised bank transfer Friday", followUpDate: "2026-12-12" },
    { id: "dist2", name: "Mercato Wholesale PLC", phone: "0913987654", zone: "Addis Ketema", creditLimit: 800000, currentBalance: 45000, followUpNote: "", followUpDate: "" }
  ];
  state.dispatches = [
    {
      id: "disp1",
      dispatchCode: "DISP-1001",
      distributorId: "dist1",
      distributorName: "Addis East Distributor",
      items: [{ productId: "prod1", productName: "OPC Cement (50kg)", qty: 200, unitPrice: 1300, costPrice: 1150, subtotal: 260000 }],
      totalAmount: 260000,
      totalCost: 230000,
      paidAmount: 140000,
      balanceDue: 120000,
      status: "Delivered",
      dateStr: "2026-11-15",
      dueDateStr: "2026-11-30"
    },
    {
      id: "disp2",
      dispatchCode: "DISP-1002",
      distributorId: "dist2",
      distributorName: "Mercato Wholesale PLC",
      items: [{ productId: "prod2", productName: "Rebar Steel 12mm", qty: 100, unitPrice: 1050, costPrice: 920, subtotal: 105000 }],
      totalAmount: 105000,
      totalCost: 92000,
      paidAmount: 60000,
      balanceDue: 45000,
      status: "Delivered",
      dateStr: "2026-12-10",
      dueDateStr: "2026-12-25"
    }
  ];
  state.stockEntries = [
    { id: "stk1", entryCode: "STK-501", supplierId: "sup1", supplierName: "Mugher Cement Factory", productId: "prod1", productName: "OPC Cement (50kg)", qty: 500, totalCost: 575000, paidAmount: 425000, dateStr: "2026-12-10" }
  ];
  state.returns = [];
  state.payments = [
    { id: "pay1", paymentCode: "PAY-301", partyType: "Distributor", partyId: "dist1", partyName: "Addis East Distributor", amount: 140000, method: "Bank Transfer", dateStr: "2026-12-11" }
  ];
  saveDemo();
  renderAll();
}

function saveDemo() {
  if (!isFirebaseConnected) {
    localStorage.setItem("hy_demo_state_v5", JSON.stringify(state));
  }
}

function applyBranding() {
  document.querySelectorAll(".brand-title-text").forEach(el => el.textContent = settings.companyName);
  const logoContainer = document.getElementById("brandLogoBox");
  const mobileLogo = document.getElementById("mobileLogoBox");
  const loginLogo = document.getElementById("loginLogoBox");
  if (settings.logoBase64) {
    const imgTag = `<img src="${settings.logoBase64}" alt="Logo" class="w-full h-full object-cover rounded-[10px]" />`;
    if (logoContainer) logoContainer.innerHTML = imgTag;
    if (mobileLogo) mobileLogo.innerHTML = imgTag;
    if (loginLogo) loginLogo.innerHTML = imgTag;
  }
  const roleBadge = document.getElementById("sidebarRoleBadge");
  if (roleBadge) {
    roleBadge.textContent = settings.userRole;
    roleBadge.className = settings.userRole === "Admin"
      ? "font-bold text-amber-700 bg-yellow-100 px-2 py-0.5 rounded"
      : "font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded";
  }
}

function updateConnectionBadge() {
  const badge = document.getElementById("firebaseBadge");
  if (!badge) return;
  if (isFirebaseConnected) {
    badge.className = "block text-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300";
    badge.textContent = "● " + t("statusLive");
  } else {
    badge.className = "hidden";
  }
}

function syncActiveTabUI() {
  localStorage.setItem("hy_active_tab", currentTab);
  document.querySelectorAll(".nav-item").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === currentTab);
  });
  document.querySelectorAll(".mobile-nav-item").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === currentTab);
  });
  const ctx = document.getElementById("pageContext");
  if (ctx) {
    ctx.textContent = t(currentTab);
  }
}

window.setLanguage = function(lang) {
  currentLang = lang;
  localStorage.setItem("hy_lang", lang);
  document.documentElement.lang = lang;
  ["btn-en", "login-btn-en"].forEach(id => {
    document.getElementById(id)?.classList.toggle("selected", lang === "en");
  });
  ["btn-am", "login-btn-am"].forEach(id => {
    document.getElementById(id)?.classList.toggle("selected", lang === "am");
  });
  renderAll();
};

window.switchTab = function(tab) {
  currentTab = tab;
  document.body.classList.remove("sidebar-open");
  syncActiveTabUI();
  renderMainContent();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.updateFilters = function() {
  searchQuery = (document.getElementById("searchInput")?.value || "").toLowerCase();
  filterDateFrom = document.getElementById("dateFromInput")?.value || "";
  filterDateTo = document.getElementById("dateToInput")?.value || "";
  filterStatus = document.getElementById("statusFilterInput")?.value || "ALL";
  renderMainContent();
};

window.setCreditFilterMode = function(mode) {
  creditFilterMode = mode;
  renderMainContent();
};

window.updateCreditSearchFilters = function() {
  creditSearchQuery = (document.getElementById("creditSearchInput")?.value || "").toLowerCase();
  creditZoneFilter = document.getElementById("creditZoneSelect")?.value || "ALL";
  renderMainContent();
};

window.updateReportDates = function() {
  reportDateFrom = document.getElementById("reportFromInput")?.value || "";
  reportDateTo = document.getElementById("reportToInput")?.value || "";
  reportSelectedMonth = "";
  renderMainContent();
};

window.applyReportMonth = function(monthVal) {
  reportSelectedMonth = monthVal || "";
  if (!monthVal) {
    reportDateFrom = "";
    reportDateTo = "";
    renderMainContent();
    return;
  }
  const [yearStr, monthStr] = monthVal.split("-");
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!year || monthIdx < 0) return;
  const firstDay = new Date(year, monthIdx, 1).toISOString().split("T")[0];
  const lastDay = new Date(year, monthIdx + 1, 0).toISOString().split("T")[0];
  reportDateFrom = firstDay;
  reportDateTo = lastDay;
  renderMainContent();
};

window.applyReportPreset = function(preset) {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  reportSelectedMonth = "";
  if (preset === "TODAY") {
    reportDateFrom = today;
    reportDateTo = today;
  } else if (preset === "WEEK") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    reportDateFrom = start.toISOString().split("T")[0];
    reportDateTo = today;
  } else if (preset === "MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    reportDateFrom = start.toISOString().split("T")[0];
    reportDateTo = today;
    reportSelectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  } else {
    reportDateFrom = "";
    reportDateTo = "";
  }
  renderMainContent();
};

window.updateDispatchStatus = async function(dispatchId, newStatus) {
  const disp = state.dispatches.find(d => d.id === dispatchId);
  if (!disp) return;
  if (isFirebaseConnected) {
    try {
      await updateDoc(doc(db, "dispatches", dispatchId), { status: newStatus });
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Error updating status: " + err.message);
    }
  } else {
    disp.status = newStatus;
    saveDemo();
    renderAll();
  }
};

window.openDistributorStatement = function(distributorId) {
  selectedStatementDistributorId = distributorId;
  const dist = state.distributors.find(d => d.id === distributorId);
  if (!dist) return;
  const ledger = getDistributorLedgerEntries(distributorId);
  const modal = document.getElementById("modalOverlay");
  const body = document.getElementById("modalContent");
  modal.classList.remove("hidden");

  body.innerHTML = `
    <div id="printArea" class="text-slate-900">
      <div class="flex justify-between items-start border-b-2 border-slate-800 pb-3 mb-4">
        <div>
          <h2 class="text-lg font-extrabold">${settings.companyName}</h2>
          <p class="text-xs text-slate-500">${settings.companyAddress} • ${settings.companyPhone}</p>
        </div>
        <div class="text-right">
          <span class="px-2.5 py-1 bg-yellow-400 text-slate-900 font-bold text-xs rounded">STATEMENT OF ACCOUNT</span>
          <p class="text-xs text-slate-500 mt-1">Generated: ${todayStr()}</p>
        </div>
      </div>

      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 flex flex-wrap justify-between gap-2 text-xs">
        <div>
          <p class="font-bold text-sm text-slate-900">${dist.name}</p>
          <p class="text-slate-600">${dist.zone} • ${dist.phone}</p>
        </div>
        <div class="text-right">
          <p class="text-slate-500">Credit Limit: <strong>${settings.currency} ${fmt(dist.creditLimit)}</strong></p>
          <p class="text-rose-600 font-bold text-sm">Current Balance Due: ${settings.currency} ${fmt(dist.currentBalance)}</p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-y border-slate-300 bg-slate-100">
              <th class="py-2 px-2">${t("colDate")}</th>
              <th class="py-2 px-2">${t("colRefId")}</th>
              <th class="py-2 px-2">${t("colItems")}</th>
              <th class="py-2 px-2 text-right">Billed (+)</th>
              <th class="py-2 px-2 text-right">Paid/Ret (-)</th>
              <th class="py-2 px-2 text-right">${t("colBalance")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            ${ledger.length === 0 ? `<tr><td colspan="6" class="py-4 text-center text-slate-400">No ledger transactions found.</td></tr>` : ledger.map(row => `
              <tr>
                <td class="py-2 px-2 font-mono">${row.dateStr || "-"}</td>
                <td class="py-2 px-2 font-mono font-bold">${row.refCode}</td>
                <td class="py-2 px-2"><span class="font-semibold block">${row.type}</span><span class="text-slate-500">${row.details}</span></td>
                <td class="py-2 px-2 text-right font-medium">${row.debit > 0 ? fmt(row.debit) : "-"}</td>
                <td class="py-2 px-2 text-right text-emerald-700 font-medium">${row.credit > 0 ? fmt(row.credit) : "-"}</td>
                <td class="py-2 px-2 text-right font-bold ${row.runningBalance > 0 ? 'text-rose-600' : 'text-slate-800'}">${fmt(row.runningBalance)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      ${settings.receiptFooter ? `<p class="mt-4 pt-2 border-t border-slate-200 text-[11px] text-slate-500 text-center">${settings.receiptFooter}</p>` : ""}
    </div>
    <div class="flex justify-end gap-2 mt-5 no-print">
      <button onclick="exportToCSV('statement')" class="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold">📥 CSV</button>
      <button onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-xs">${t("cancel")}</button>
      <button onclick="window.print()" class="gold-btn px-4 py-2 rounded-lg text-xs">🖨️ ${t("printReceipt")}</button>
    </div>
  `;
};

window.openSupplierStatement = function(supplierId) {
  const sup = state.suppliers.find(s => s.id === supplierId);
  if (!sup) return;
  const ledger = getSupplierLedgerEntries(supplierId);
  const modal = document.getElementById("modalOverlay");
  const body = document.getElementById("modalContent");
  modal.classList.remove("hidden");

  body.innerHTML = `
    <div id="printArea" class="text-slate-900">
      <div class="flex justify-between items-start border-b-2 border-slate-800 pb-3 mb-4">
        <div>
          <h2 class="text-lg font-extrabold">${settings.companyName}</h2>
          <p class="text-xs text-slate-500">${settings.companyAddress} • ${settings.companyPhone}</p>
        </div>
        <div class="text-right">
          <span class="px-2.5 py-1 bg-slate-800 text-white font-bold text-xs rounded">SUPPLIER LEDGER</span>
          <p class="text-xs text-slate-500 mt-1">Generated: ${todayStr()}</p>
        </div>
      </div>
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 flex justify-between text-xs">
        <div>
          <p class="font-bold text-sm text-slate-900">${sup.name}</p>
          <p class="text-slate-600">${sup.address} • ${sup.phone}</p>
        </div>
        <div class="text-right">
          <p class="text-slate-500">Payable Balance Owed</p>
          <p class="text-rose-600 font-bold text-sm">${settings.currency} ${fmt(sup.balanceOwed)}</p>
        </div>
      </div>
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr class="border-y border-slate-300 bg-slate-100">
            <th class="py-2 px-2">${t("colDate")}</th>
            <th class="py-2 px-2">${t("colRefId")}</th>
            <th class="py-2 px-2">${t("colItems")}</th>
            <th class="py-2 px-2 text-right">Purchase (+)</th>
            <th class="py-2 px-2 text-right">Paid (-)</th>
            <th class="py-2 px-2 text-right">${t("colBalance")}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          ${ledger.length === 0 ? `<tr><td colspan="6" class="py-4 text-center text-slate-400">No supplier transactions yet.</td></tr>` : ledger.map(row => `
            <tr>
              <td class="py-2 px-2 font-mono">${row.dateStr || "-"}</td>
              <td class="py-2 px-2 font-mono font-bold">${row.refCode}</td>
              <td class="py-2 px-2"><span class="font-semibold block">${row.type}</span><span class="text-slate-500">${row.details}</span></td>
              <td class="py-2 px-2 text-right">${row.debit > 0 ? fmt(row.debit) : "-"}</td>
              <td class="py-2 px-2 text-right text-emerald-700">${row.credit > 0 ? fmt(row.credit) : "-"}</td>
              <td class="py-2 px-2 text-right font-bold">${fmt(row.runningBalance)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <div class="flex justify-end gap-2 mt-5 no-print">
      <button onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-xs">${t("cancel")}</button>
      <button onclick="window.print()" class="gold-btn px-4 py-2 rounded-lg text-xs">🖨️ ${t("printReceipt")}</button>
    </div>
  `;
};

window.exportToCSV = function(type) {
  let rows = [];
  if (type === "dispatches") {
    rows.push(["Dispatch ID", "Date", "Due Date", "Distributor", "Items", "Total Amount", "Paid Amount", "Balance Due", "Status"]);
    state.dispatches.forEach(d => {
      const itemSummary = (d.items || [{ productName: d.productName, qty: d.qty }]).map(i => `${i.productName} x${i.qty}`).join("; ");
      rows.push([d.dispatchCode, d.dateStr, d.dueDateStr || "", d.distributorName, itemSummary, d.totalAmount, d.paidAmount, d.balanceDue, d.status]);
    });
  } else if (type === "credit") {
    rows.push(["Distributor", "Phone", "Zone", "Credit Limit", "Current Credit Due", "Available Credit", "Utilization %", "Earliest Due Date", "Aging Status", "Follow-up Date", "Follow-up Note"]);
    state.distributors.forEach(d => {
      const avail = Math.max(0, Number(d.creditLimit || 0) - Number(d.currentBalance || 0));
      const pct = d.creditLimit > 0 ? Math.round((Number(d.currentBalance || 0) / Number(d.creditLimit)) * 100) : 0;
      const cInfo = getDistributorCreditSummary(d);
      const aging = Number(d.currentBalance || 0) <= 0
        ? "Clear"
        : cInfo.isOverdue
          ? `Overdue (${Math.abs(cInfo.daysLeft)}d)`
          : cInfo.earliestDueDate
            ? `Due in ${cInfo.daysLeft}d`
            : "Active";
      rows.push([d.name, d.phone, d.zone, d.creditLimit, d.currentBalance, avail, `${pct}%`, cInfo.earliestDueDate || "-", aging, d.followUpDate || "", d.followUpNote || ""]);
    });
  } else if (type === "statement" && selectedStatementDistributorId) {
    const dist = state.distributors.find(d => d.id === selectedStatementDistributorId);
    const ledger = getDistributorLedgerEntries(selectedStatementDistributorId);
    rows.push(["Distributor", dist ? dist.name : "", "Current Balance", dist ? dist.currentBalance : 0]);
    rows.push(["Date", "Ref", "Type", "Details", "Billed", "Paid / Return", "Running Balance"]);
    ledger.forEach(r => rows.push([r.dateStr, r.refCode, r.type, r.details, r.debit, r.credit, r.runningBalance]));
  } else if (type === "distributors") {
    rows.push(["Distributor", "Phone", "Zone", "Credit Limit", "Current Balance"]);
    state.distributors.forEach(d => rows.push([d.name, d.phone, d.zone, d.creditLimit, d.currentBalance]));
  } else if (type === "products") {
    rows.push(["SKU", "Product", "Cost Price", "Selling Price", "Stock Qty", "Stock Cost Value"]);
    state.products.forEach(p => rows.push([p.sku, p.name, p.costPrice, p.unitPrice, p.stockQty, Number(p.costPrice || 0) * Number(p.stockQty || 0)]));
  } else if (type === "payments") {
    rows.push(["Ref ID", "Date", "Party Type", "Party Name", "Method", "Amount", "Note"]);
    state.payments.forEach(p => rows.push([p.paymentCode, p.dateStr, p.partyType, p.partyName, p.method, p.amount, p.note || ""]));
  } else if (type === "returns") {
    rows.push(["Return ID", "Date", "Distributor", "Product", "Qty", "Credit Value", "Reason"]);
    state.returns.forEach(r => rows.push([r.returnCode, r.dateStr, r.distributorName, r.productName, r.qty, r.creditValue, r.reason]));
  }

  const csvBody = rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csvBody], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HY_${type}_${todayStr()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

window.printDispatchReceipt = function(dispatchId) {
  const d = state.dispatches.find(x => x.id === dispatchId);
  if (!d) return;
  const items = d.items || [{ productName: d.productName, qty: d.qty, unitPrice: d.totalAmount / (d.qty || 1), subtotal: d.totalAmount }];
  const modal = document.getElementById("modalOverlay");
  const body = document.getElementById("modalContent");
  modal.classList.remove("hidden");
  body.innerHTML = `
    <div id="printArea" class="text-slate-900">
      <div class="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-4">
        <div>
          <h2 class="text-xl font-extrabold">${settings.companyName}</h2>
          <p class="text-xs text-slate-600">${settings.companyAddress} • ${settings.companyPhone}</p>
        </div>
        <div class="text-right">
          <span class="px-2.5 py-1 bg-yellow-400 text-slate-900 font-bold text-xs rounded">DELIVERY NOTE / INVOICE</span>
          <p class="font-mono text-sm font-bold mt-1">${d.dispatchCode}</p>
          <p class="text-xs text-slate-500">Date: ${d.dateStr}${d.dueDateStr ? ` • Due: ${d.dueDateStr}` : ""}</p>
        </div>
      </div>
      <div class="mb-4 text-sm">
        <p><span class="text-slate-500">${t("colDistributor")}:</span> <strong>${d.distributorName}</strong></p>
        <p><span class="text-slate-500">${t("colStatus")}:</span> <strong>${d.status}</strong></p>
      </div>
      <table class="w-full text-left text-xs border-collapse mb-4">
        <thead>
          <tr class="border-y border-slate-300 bg-slate-100">
            <th class="py-2 px-2">${t("colProduct")}</th>
            <th class="py-2 px-2 text-right">${t("colQty")}</th>
            <th class="py-2 px-2 text-right">${t("colSellingPrice")}</th>
            <th class="py-2 px-2 text-right">${t("colTotal")}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          ${items.map(i => `
            <tr>
              <td class="py-2 px-2 font-medium">${i.productName}</td>
              <td class="py-2 px-2 text-right">${i.qty}</td>
              <td class="py-2 px-2 text-right">${fmt(i.unitPrice)}</td>
              <td class="py-2 px-2 text-right font-semibold">${fmt(i.subtotal)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
      <div class="border-t border-slate-300 pt-3 text-sm space-y-1 text-right">
        <p>${t("colTotal")}: <strong>${settings.currency} ${fmt(d.totalAmount)}</strong></p>
        <p class="text-emerald-700">${t("colPaid")}: <strong>${settings.currency} ${fmt(d.paidAmount)}</strong></p>
        <p class="text-rose-600 text-base">${t("colBalance")}: <strong>${settings.currency} ${fmt(d.balanceDue)}</strong></p>
      </div>
      <div class="mt-8 pt-4 border-t border-dashed border-slate-300 flex justify-between text-xs text-slate-500">
        <span>Prepared By: __________________</span>
        <span>Received By: __________________</span>
      </div>
      ${settings.receiptFooter ? `<p class="mt-4 text-[11px] text-slate-500 text-center">${settings.receiptFooter}</p>` : ""}
    </div>
    <div class="flex justify-end gap-2 mt-5 no-print">
      <button onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-xs">${t("cancel")}</button>
      <button onclick="window.print()" class="gold-btn px-4 py-2 rounded-lg text-xs">🖨️ ${t("printReceipt")}</button>
    </div>
  `;
};

function renderAll() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  syncActiveTabUI();
  applyBranding();
  updateConnectionBadge();

  const lowItems = state.products.filter(p => Number(p.stockQty) <= Number(settings.lowStockThreshold));
  const overdueDistributors = state.distributors.filter(d => getDistributorCreditSummary(d).isOverdue);
  const totalAlertCount = lowItems.length + overdueDistributors.length;

  const bellCount = document.getElementById("lowStockBadge");
  if (bellCount) {
    bellCount.textContent = totalAlertCount;
    bellCount.classList.toggle("hidden", totalAlertCount === 0);
  }

  renderMainContent();
}

window.toggleAlertPopover = function() {
  const pop = document.getElementById("alertPopover");
  const list = document.getElementById("alertPopoverList");
  pop.classList.toggle("hidden");
  const lowItems = state.products.filter(p => Number(p.stockQty) <= Number(settings.lowStockThreshold));
  const overdueDists = state.distributors.filter(d => getDistributorCreditSummary(d).isOverdue);

  let html = "";
  if (overdueDists.length > 0) {
    html += `<p class="text-[11px] font-bold text-rose-700 mt-1 mb-1">${t("unpaidCredit")} (${overdueDists.length})</p>`;
    html += overdueDists.map(d => {
      const info = getDistributorCreditSummary(d);
      return `
        <div class="py-1.5 border-b border-slate-100 flex justify-between items-center text-xs">
          <span class="font-semibold text-slate-800 truncate pr-2">${d.name}</span>
          <span class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold shrink-0">${Math.abs(info.daysLeft)}d</span>
        </div>
      `;
    }).join("");
  }

  if (lowItems.length > 0) {
    html += `<p class="text-[11px] font-bold text-amber-800 mt-2 mb-1">${t("stockAlertTitle")} (${lowItems.length})</p>`;
    html += lowItems.map(p => `
      <div class="py-1.5 border-b border-slate-100 last:border-0 flex justify-between items-center text-xs">
        <span class="font-semibold text-slate-800 truncate pr-2">${p.name}</span>
        <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold shrink-0">${p.stockQty} ${t("remainingTag")}</span>
      </div>
    `).join("");
  }

  if (!html) {
    html = `<p class="text-xs text-slate-500 py-2">${t("noAlerts")}</p>`;
  }
  list.innerHTML = html;
};

function renderMainContent() {
  const container = document.getElementById("mainView");
  if (!container) return;

  const totalSales = state.dispatches.reduce((sum, d) => sum + Number(d.totalAmount || 0), 0);
  const totalCostOfSales = state.dispatches.reduce((sum, d) => sum + Number(d.totalCost || 0), 0);
  const grossProfit = totalSales - totalCostOfSales;
  const totalStockUnits = state.products.reduce((sum, p) => sum + Number(p.stockQty || 0), 0);
  const unpaidCredit = state.distributors.reduce((sum, d) => sum + Number(d.currentBalance || 0), 0);
  const isAdmin = settings.userRole === "Admin";
  const locale = currentLang === "am" ? "am-ET" : "en";

  if (currentTab === "dashboard") {
    const lowStockItems = state.products.filter(p => Number(p.stockQty || 0) <= Number(settings.lowStockThreshold || 0)).slice(0, 4);
    const monthLabels = [];
    const monthValues = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      monthLabels.push(d.toLocaleString(locale, { month: "short" }));
      monthValues.push(state.dispatches.filter(x => {
        const raw = x.dateStr || x.createdAt || "";
        const dt = raw?.toDate ? raw.toDate() : new Date(raw);
        return !Number.isNaN(dt.getTime()) && dt.getMonth() === d.getMonth() && dt.getFullYear() === d.getFullYear();
      }).reduce((sum, x) => sum + Number(x.totalAmount || 0), 0));
    }
    const maxMonthValue = Math.max(1, ...monthValues);
    const chartPoints = monthValues.map((v, i) => `${24 + i * 62},${142 - (v / maxMonthValue) * 108}`).join(" ");
    const chartArea = `24,142 ${chartPoints} ${24 + (monthValues.length - 1) * 62},142`;
    const kpi = (icon, label, value, hint, extraClass = "") => `
      <div class="silver-card dashboard-kpi">
        <div class="kpi-icon ${extraClass}">${icon}</div>
        <div class="kpi-copy">
          <p class="kpi-label">${label}</p>
          <p class="kpi-value">${value}</p>
          <span class="kpi-hint">${hint}</span>
        </div>
      </div>`;

    container.innerHTML = `
      <div class="dashboard-heading">
        <div>
          <p class="dashboard-overline">${t("dashboardOverline")}</p>
          <h1>${t("dashboard")}</h1>
          <p>${t("dashboardSub")}</p>
        </div>
        <div class="dashboard-date"><span>▦</span> ${now.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}</div>
      </div>

      <div class="modern-kpi-grid mb-5 dashboard-kpis">
        ${kpi("▣", t("totalSales"), `${settings.currency} ${fmt(totalSales)}`, isAdmin ? `${t("grossProfit")}: ${settings.currency} ${fmt(grossProfit)}` : `${state.dispatches.length} ${t("dispatchesCount")}`, "gold")}
        ${kpi("⬡", t("availableStock"), `${totalStockUnits.toLocaleString()} ${t("units")}`, `${state.products.length} ${t("activeSkus")}`, "silver")}
        ${kpi("♟", t("activeDistributors"), `${state.distributors.length}`, `${t("agents")} ${t("registered")}`, "gold")}
        ${kpi("₵", t("unpaidCredit"), `${settings.currency} ${fmt(unpaidCredit)}`, t("outstandingReceivables"), "silver")}
      </div>

      <div class="dashboard-main-grid">
        <section class="silver-card p-5 sales-chart-card">
          <div class="section-heading"><div><h2>${t("salesOverview")}</h2><p>${t("salesOverviewSub")}</p></div><span class="chart-period">${t("last6Months")} ⌄</span></div>
          <div class="chart-wrap">
            <div class="chart-y-labels"><span>${fmt(maxMonthValue)}</span><span>${fmt(maxMonthValue * .66)}</span><span>${fmt(maxMonthValue * .33)}</span><span>0</span></div>
            <svg class="sales-chart" viewBox="0 0 380 170" role="img" aria-label="${t("salesOverview")}">
              <defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#F4C400" stop-opacity=".38"/><stop offset="100%" stop-color="#F4C400" stop-opacity=".02"/></linearGradient></defs>
              <path d="M24 34H354 M24 70H354 M24 106H354 M24 142H354" stroke="#ECEDEF" stroke-width="1" fill="none"/>
              <polygon points="${chartArea}" fill="url(#salesFill)"/>
              <polyline points="${chartPoints}" fill="none" stroke="#E8B600" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              ${monthValues.map((v, i) => `<circle cx="${24 + i * 62}" cy="${142 - (v / maxMonthValue) * 108}" r="4" fill="#fff" stroke="#E8B600" stroke-width="2"/>`).join("")}
            </svg>
            <div class="chart-x-labels">${monthLabels.map(m => `<span>${m}</span>`).join("")}</div>
          </div>
          <div class="chart-footer"><span><i></i> ${t("totalDispatchedSales")}</span><strong>${settings.currency} ${fmt(totalSales)}</strong></div>
        </section>

        <section class="silver-card p-5 stock-alert-card">
          <div class="section-heading"><div><h2>${t("stockAlertTitle")}</h2><p>${t("stockAlertSub")}</p></div><span class="alert-small-count">${lowStockItems.length}</span></div>
          ${lowStockItems.length ? lowStockItems.map(p => `<div class="stock-alert-row"><span class="stock-alert-icon">!</span><div><b>${p.name}</b><small>${t("lowStockTag")} · ${p.stockQty} ${t("remainingTag")}</small></div></div>`).join("") : `<div class="empty-alert"><span>✓</span><b>${t("stockGoodTitle")}</b><small>${t("stockGoodSub")}</small></div>`}
          <button class="text-link" onclick="switchTab('products')">${t("viewInventory")}</button>
        </section>
      </div>

      <div class="dashboard-lower-grid">
        <section class="silver-card p-5">
          <div class="section-heading"><div><h2>${t("quickActions")}</h2><p>${t("quickActionsSub")}</p></div></div>
          <div class="quick-actions-grid">
            <button onclick="openModal('dispatch')" class="quick-action"><span class="quick-action-icon gold">▣</span><b>${t("newDispatch")}</b><small>${t("qaNewDispatchSub")}</small></button>
            <button onclick="openModal('distributor')" class="quick-action"><span class="quick-action-icon silver">♟</span><b>${t("addDistributor")}</b><small>${t("qaAddDistSub")}</small></button>
            <button onclick="openModal('stockIn')" class="quick-action"><span class="quick-action-icon gold">⬡</span><b>${t("newStockIn")}</b><small>${t("qaStockEntrySub")}</small></button>
            <button onclick="switchTab('reports')" class="quick-action"><span class="quick-action-icon silver">▥</span><b>${t("reports")}</b><small>${t("qaViewReportsSub")}</small></button>
          </div>
        </section>

        <section class="silver-card p-5 recent-activity-card">
          <div class="section-heading"><div><h2>${t("recentActivity")}</h2><p>${t("recentActivitySub")}</p></div><button class="text-link" onclick="switchTab('dispatch')">${t("viewAll")}</button></div>
          ${state.dispatches.slice(0, 4).length ? state.dispatches.slice(0, 4).map(d => `<div class="activity-row"><span class="activity-dot">✓</span><div><b>${d.distributorName || t("colDistributor")}</b><small>${d.dispatchCode || t("dispatch")} · ${d.status || ""}</small></div><strong>${settings.currency} ${fmt(d.totalAmount || 0)}</strong></div>`).join("") : `<div class="empty-alert"><span>↗</span><b>${t("noActivityTitle")}</b><small>${t("noActivitySub")}</small></div>`}
        </section>
      </div>

      <section class="silver-card p-5 dashboard-recent-table">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div><h2 class="text-base font-bold text-slate-900">${t("recentDispatches")}</h2><p class="text-xs text-slate-500 mt-1">${t("recentDispatchesSub")}</p></div>
          <div class="flex flex-wrap gap-2">
            <button onclick="exportToCSV('dispatches')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">↓ ${t("exportCsv")}</button>
            <button onclick="openModal('stockIn')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">${t("newStockIn")}</button>
            <button onclick="openModal('dispatch')" class="gold-btn px-3.5 py-2 rounded-lg text-xs">${t("newDispatch")}</button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead><tr class="border-b border-slate-200 text-slate-500 text-xs uppercase"><th class="py-3 px-2">${t("colIdDate")}</th><th class="py-3 px-2">${t("colDistributor")}</th><th class="py-3 px-2">${t("colItems")}</th><th class="py-3 px-2">${t("colTotal")}</th><th class="py-3 px-2">${t("colBalance")}</th><th class="py-3 px-2">${t("colStatus")}</th><th class="py-3 px-2 text-right">${t("colReceipt")}</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
              ${state.dispatches.slice(0, 10).map(d => {
                const itemsText = (d.items || [{ productName: d.productName, qty: d.qty }]).map(i => `${i.productName} (${i.qty})`).join(", ");
                return `<tr class="hover:bg-slate-50"><td class="py-3 px-2"><span class="font-mono text-xs font-bold block">${d.dispatchCode}</span><span class="text-[11px] text-slate-400">${d.dateStr || ""}</span></td><td class="py-3 px-2 font-medium">${d.distributorName}</td><td class="py-3 px-2 text-slate-600 text-xs max-w-xs">${itemsText}</td><td class="py-3 px-2 font-semibold">${fmt(d.totalAmount)}</td><td class="py-3 px-2 font-semibold ${d.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}">${fmt(d.balanceDue)}</td><td class="py-3 px-2"><span class="px-2 py-0.5 rounded text-[11px] font-semibold ${d.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : d.status === 'In Transit' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}">${d.status || 'Delivered'}</span></td><td class="py-3 px-2 text-right"><button onclick="printDispatchReceipt('${d.id}')" class="px-2.5 py-1 rounded border border-slate-300 text-xs">${t("printBtn")}</button></td></tr>`;
              }).join("")}
              ${state.dispatches.length === 0 ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">${t("noDispatchRecords")}</td></tr>` : ""}
            </tbody>
          </table>
        </div>
      </section>
    `;
  } else if (currentTab === "suppliers") {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-lg font-bold">${t("supplierDirectory")}</h2>
        <div class="flex flex-wrap gap-2">
          <button onclick="openModal('supplier')" class="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t("addSupplier")}</button>
          <button onclick="openModal('supplierPayment')" class="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t("paySupplier")}</button>
          <button onclick="openModal('stockIn')" class="gold-btn px-3.5 py-2 rounded-lg text-xs">${t("newStockIn")}</button>
        </div>
      </div>
      <div class="modern-cards-grid mb-6">
        ${state.suppliers.map(s => `
          <div class="silver-card p-3.5 flex flex-col justify-between gap-2.5">
            <div>
              <h3 class="font-bold text-slate-900 text-xs">${s.name}</h3>
              <p class="text-[11px] text-slate-500">${s.phone}</p>
              <p class="text-[11px] font-bold mt-1 ${s.balanceOwed > 0 ? 'text-rose-600' : 'text-emerald-600'}">${settings.currency} ${fmt(s.balanceOwed)}</p>
            </div>
            <div class="pt-2 border-t border-slate-100 flex flex-wrap gap-1">
              <button onclick="openSupplierStatement('${s.id}')" class="px-2 py-1 rounded border border-slate-300 text-[10px] font-semibold">📄</button>
              <button onclick="openModal('supplierPayment', '${s.id}')" class="gold-btn px-2 py-1 rounded text-[10px]">${t("paySupplier")}</button>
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
                <th class="py-2 px-2">${t("colIdDate")}</th>
                <th class="py-2 px-2">${t("colSupplier")}</th>
                <th class="py-2 px-2">${t("colProduct")}</th>
                <th class="py-2 px-2">${t("colQtyAdded")}</th>
                <th class="py-2 px-2">${t("colTotalCost")}</th>
                <th class="py-2 px-2">${t("colPaid")}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${state.stockEntries.map(e => `
                <tr>
                  <td class="py-2.5 px-2"><span class="font-mono text-xs font-bold block">${e.entryCode}</span><span class="text-[11px] text-slate-400">${e.dateStr || ""}</span></td>
                  <td class="py-2.5 px-2 font-medium">${e.supplierName}</td>
                  <td class="py-2.5 px-2">${e.productName}</td>
                  <td class="py-2.5 px-2 font-semibold text-emerald-700">+${e.qty}</td>
                  <td class="py-2.5 px-2">${fmt(e.totalCost)}</td>
                  <td class="py-2.5 px-2 text-slate-600">${fmt(e.paidAmount)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (currentTab === "products") {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="text-lg font-bold">${t("inventoryList")}</h2>
        <div class="flex gap-2">
          <button onclick="exportToCSV('products')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="openModal('product')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("addProduct")}</button>
        </div>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">${t("colSku")}</th>
              <th class="py-3 px-2">${t("colProductName")}</th>
              ${isAdmin ? `<th class="py-3 px-2">${t("colCostPrice")}</th>` : ""}
              <th class="py-3 px-2">${t("colSellingPrice")}</th>
              <th class="py-3 px-2">${t("colInStock")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.products.map(p => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${p.sku}</td>
                <td class="py-3 px-2 font-semibold">${p.name}</td>
                ${isAdmin ? `<td class="py-3 px-2 text-slate-600">${fmt(p.costPrice)}</td>` : ""}
                <td class="py-3 px-2 font-semibold">${fmt(p.unitPrice)}</td>
                <td class="py-3 px-2"><span class="px-2.5 py-1 rounded-full text-xs font-bold ${p.stockQty <= settings.lowStockThreshold ? 'bg-rose-100 text-rose-700' : 'bg-yellow-100 text-amber-900'}">${p.stockQty} ${t("units")}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "distributors") {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="text-lg font-bold">${t("distributorList")}</h2>
        <div class="flex gap-2">
          <button onclick="exportToCSV('distributors')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="openModal('distributor')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("addDistributor")}</button>
        </div>
      </div>
      <div class="modern-cards-grid">
        ${state.distributors.map(d => {
          const pct = d.creditLimit > 0 ? Math.min(100, Math.round((d.currentBalance / d.creditLimit) * 100)) : 0;
          return `
          <div class="silver-card p-3.5 flex flex-col justify-between">
            <div>
              <h3 class="font-bold text-slate-900 text-xs">${d.name}</h3>
              <p class="text-[10px] text-slate-500 mt-0.5">${d.zone}</p>
              <p class="text-xs font-bold mt-1.5 ${d.currentBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}">${fmt(d.currentBalance)}</p>
              <p class="text-[10px] text-slate-500">${fmt(d.creditLimit)} (${pct}%)</p>
            </div>
            <div class="mt-2.5 pt-2 border-t border-slate-100">
              <button onclick="openDistributorStatement('${d.id}')" class="w-full py-1 rounded border border-slate-300 text-[10px] font-semibold hover:bg-yellow-50">📄 ${t("statement")}</button>
            </div>
          </div>`;
        }).join("")}
      </div>
    `;
  } else if (currentTab === "dispatch") {
    const filtered = state.dispatches.filter(d => {
      const matchText = !searchQuery || (d.distributorName || "").toLowerCase().includes(searchQuery) || (d.dispatchCode || "").toLowerCase().includes(searchQuery);
      const matchFrom = !filterDateFrom || (d.dateStr && d.dateStr >= filterDateFrom);
      const matchTo = !filterDateTo || (d.dateStr && d.dateStr <= filterDateTo);
      const matchStatus = filterStatus === "ALL" || (filterStatus === "UNPAID" && d.balanceDue > 0) || (filterStatus === "PAID" && d.balanceDue <= 0);
      return matchText && matchFrom && matchTo && matchStatus;
    });

    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="text-lg font-bold">${t("recentDispatches")}</h2>
        <div class="flex gap-2">
          <button onclick="exportToCSV('dispatches')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="openModal('dispatch')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("newDispatch")}</button>
        </div>
      </div>

      <div class="silver-card p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <input id="searchInput" oninput="updateFilters()" value="${searchQuery}" placeholder="${t("colDistributor")} / ID..." class="p-2 border border-slate-300 rounded-lg text-xs" />
        <input id="dateFromInput" onchange="updateFilters()" value="${filterDateFrom}" type="date" class="p-2 border border-slate-300 rounded-lg text-xs" />
        <input id="dateToInput" onchange="updateFilters()" value="${filterDateTo}" type="date" class="p-2 border border-slate-300 rounded-lg text-xs" />
        <select id="statusFilterInput" onchange="updateFilters()" class="p-2 border border-slate-300 rounded-lg text-xs">
          <option value="ALL" ${filterStatus === "ALL" ? "selected" : ""}>${t("allTime")}</option>
          <option value="UNPAID" ${filterStatus === "UNPAID" ? "selected" : ""}>${t("unpaidCredit")}</option>
          <option value="PAID" ${filterStatus === "PAID" ? "selected" : ""}>${t("colPaid")}</option>
        </select>
      </div>

      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">${t("colIdDate")}</th>
              <th class="py-3 px-2">${t("colDistributor")}</th>
              <th class="py-3 px-2">${t("colItems")}</th>
              <th class="py-3 px-2">${t("colTotal")}</th>
              <th class="py-3 px-2">${t("colPaid")}</th>
              <th class="py-3 px-2">${t("colBalance")}</th>
              <th class="py-3 px-2">${t("colStatus")}</th>
              <th class="py-3 px-2 text-right">${t("colAction")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered.map(d => {
              const itemsText = (d.items || [{ productName: d.productName, qty: d.qty }]).map(i => `${i.productName} (${i.qty})`).join(", ");
              return `
              <tr>
                <td class="py-3 px-2"><span class="font-mono text-xs font-bold block">${d.dispatchCode}</span><span class="text-[11px] text-slate-400">${d.dateStr || ""}</span></td>
                <td class="py-3 px-2 font-medium">${d.distributorName}</td>
                <td class="py-3 px-2 text-xs">${itemsText}</td>
                <td class="py-3 px-2 font-semibold">${fmt(d.totalAmount)}</td>
                <td class="py-3 px-2 text-emerald-700">${fmt(d.paidAmount)}</td>
                <td class="py-3 px-2 font-bold ${d.balanceDue > 0 ? 'text-rose-600' : 'text-slate-600'}">${fmt(d.balanceDue)}</td>
                <td class="py-3 px-2">
                  <select onchange="updateDispatchStatus('${d.id}', this.value)" class="p-1 border border-slate-200 rounded text-xs bg-white">
                    <option value="Pending" ${d.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option value="In Transit" ${d.status === "In Transit" ? "selected" : ""}>In Transit</option>
                    <option value="Delivered" ${(!d.status || d.status === "Delivered") ? "selected" : ""}>Delivered</option>
                  </select>
                </td>
                <td class="py-3 px-2 text-right">
                  <button onclick="printDispatchReceipt('${d.id}')" class="px-2.5 py-1 rounded border border-slate-300 text-xs hover:bg-yellow-50">🖨️ PDF</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "returns") {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold">${t("returnsHistory")}</h2>
        <button onclick="openModal('return')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("newReturn")}</button>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">${t("colReturnId")}</th>
              <th class="py-3 px-2">${t("colDistributor")}</th>
              <th class="py-3 px-2">${t("colProductReturned")}</th>
              <th class="py-3 px-2">${t("colQty")}</th>
              <th class="py-3 px-2">${t("colCreditDeducted")}</th>
              <th class="py-3 px-2">${t("colReason")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.returns.length === 0 ? `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">${t("noActivityTitle")}</td></tr>` : state.returns.map(r => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${r.returnCode}</td>
                <td class="py-3 px-2 font-medium">${r.distributorName}</td>
                <td class="py-3 px-2">${r.productName}</td>
                <td class="py-3 px-2 font-bold text-emerald-700">+${r.qty}</td>
                <td class="py-3 px-2 font-semibold">${fmt(r.creditValue)}</td>
                <td class="py-3 px-2 text-xs text-slate-500">${r.reason}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "credit") {
    const allWithInfo = state.distributors.map(d => ({ dist: d, info: getDistributorCreditSummary(d) }));
    const debtors = allWithInfo.filter(x => Number(x.dist.currentBalance || 0) > 0);
    const overdueCount = debtors.filter(x => x.info.isOverdue).length;
    const totalCreditLimit = state.distributors.reduce((s, d) => s + Number(d.creditLimit || 0), 0);
    const totalCreditUsed = state.distributors.reduce((s, d) => s + Number(d.currentBalance || 0), 0);
    const totalAvailCredit = Math.max(0, totalCreditLimit - totalCreditUsed);

    const zones = [...new Set(state.distributors.map(d => d.zone).filter(Boolean))];

    const visibleRows = allWithInfo.filter(({ dist, info }) => {
      if (creditFilterMode === "OVERDUE" && !(Number(dist.currentBalance || 0) > 0 && info.isOverdue)) return false;
      if (creditFilterMode === "DUE_SOON" && !(Number(dist.currentBalance || 0) > 0 && (info.isDueSoon || info.isOverdue))) return false;
      if (creditZoneFilter !== "ALL" && dist.zone !== creditZoneFilter) return false;
      if (creditSearchQuery) {
        const hay = `${dist.name || ""} ${dist.phone || ""} ${dist.zone || ""} ${dist.followUpNote || ""}`.toLowerCase();
        if (!hay.includes(creditSearchQuery)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 class="text-lg font-bold">${t("creditTitle")}</h2>
          <p class="text-xs text-slate-500">${settings.defaultCreditDays || 15} ${t("colDate")} • FIFO</p>
        </div>
        <div class="flex gap-2">
          <button onclick="exportToCSV('credit')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="openModal('payment')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("recordPayment")}</button>
        </div>
      </div>

      <div class="modern-cards-grid mb-5">
        <div class="silver-card summary-grid-card">
          <p class="summary-label">${t("unpaidCredit")}</p>
          <p class="summary-value text-rose-600">${settings.currency} ${fmt(totalCreditUsed)}</p>
          <span class="summary-sub">${debtors.length}</span>
        </div>
        <div class="silver-card summary-grid-card">
          <p class="summary-label">${t("colDueDateAging")}</p>
          <p class="summary-value ${overdueCount > 0 ? 'text-rose-700' : 'text-emerald-700'}">${overdueCount}</p>
          <span class="summary-sub">${t("lowStockAlerts")}</span>
        </div>
        <div class="silver-card summary-grid-card">
          <p class="summary-label">${t("colCreditLimitUsage")}</p>
          <p class="summary-value text-slate-900">${settings.currency} ${fmt(totalCreditLimit)}</p>
          <span class="summary-sub">${state.distributors.length} ${t("agents")}</span>
        </div>
        <div class="silver-card summary-grid-card">
          <p class="summary-label">${t("availableStock")}</p>
          <p class="summary-value text-emerald-700">${settings.currency} ${fmt(totalAvailCredit)}</p>
          <span class="summary-sub">${t("statusLive")}</span>
        </div>
      </div>

      <div class="silver-card p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          <button onclick="setCreditFilterMode('ALL')" class="px-3 py-1.5 rounded-lg text-xs font-semibold border ${creditFilterMode === 'ALL' ? 'bg-yellow-400 border-yellow-500 text-slate-900' : 'bg-white border-slate-300 text-slate-600'}">${t("allTime")} (${state.distributors.length})</button>
          <button onclick="setCreditFilterMode('OVERDUE')" class="px-3 py-1.5 rounded-lg text-xs font-semibold border ${creditFilterMode === 'OVERDUE' ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-slate-300 text-rose-700'}">${overdueCount}</button>
          <button onclick="setCreditFilterMode('DUE_SOON')" class="px-3 py-1.5 rounded-lg text-xs font-semibold border ${creditFilterMode === 'DUE_SOON' ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-300 text-amber-800'}">${t("colDueDateAging")}</button>
        </div>
        <div class="flex flex-wrap gap-2 flex-1 sm:flex-initial">
          <input id="creditSearchInput" oninput="updateCreditSearchFilters()" value="${creditSearchQuery}" placeholder="${t("colName")}..." class="p-2 border border-slate-300 rounded-lg text-xs min-w-[180px]" />
          <select id="creditZoneSelect" onchange="updateCreditSearchFilters()" class="p-2 border border-slate-300 rounded-lg text-xs bg-white">
            <option value="ALL" ${creditZoneFilter === "ALL" ? "selected" : ""}>${t("allTime")}</option>
            ${zones.map(z => `<option value="${z}" ${creditZoneFilter === z ? "selected" : ""}>${z}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">${t("colDistributor")}</th>
              <th class="py-3 px-2">${t("colCreditLimitUsage")}</th>
              <th class="py-3 px-2">${t("colCreditDue")}</th>
              <th class="py-3 px-2">${t("colDueDateAging")}</th>
              <th class="py-3 px-2">${t("colFollowUpNote")}</th>
              <th class="py-3 px-2 text-right">${t("colAction")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${visibleRows.length === 0 ? `<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">${t("noActivityTitle")}</td></tr>` : visibleRows.map(({ dist: d, info }) => {
              const pct = d.creditLimit > 0 ? Math.min(100, Math.round((Number(d.currentBalance || 0) / Number(d.creditLimit)) * 100)) : 0;
              let badgeHtml = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">0.00</span>`;
              if (Number(d.currentBalance || 0) > 0) {
                if (info.isOverdue) {
                  badgeHtml = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-700">⚠️ ${Math.abs(info.daysLeft)}d</span>`;
                } else if (info.isDueSoon) {
                  badgeHtml = `<span class="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-900">⏳ ${info.daysLeft}d</span>`;
                } else if (info.earliestDueDate) {
                  badgeHtml = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">${info.daysLeft}d</span>`;
                } else {
                  badgeHtml = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700">${t("unpaidCredit")}</span>`;
                }
              }
              return `
              <tr class="hover:bg-slate-50 ${info.isOverdue ? 'bg-rose-50/30' : ''}">
                <td class="py-3 px-2">
                  <span class="font-bold text-slate-900 block">${d.name}</span>
                  <span class="text-[11px] text-slate-500">${d.phone} • ${d.zone}</span>
                </td>
                <td class="py-3 px-2">
                  <div class="text-xs font-medium">${fmt(d.creditLimit)} <span class="text-[11px] font-bold ${pct >= 85 ? 'text-rose-600' : 'text-slate-500'}">(${pct}%)</span></div>
                  <div class="w-24 bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
                    <div class="h-full ${pct >= 90 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-yellow-400'}" style="width: ${pct}%"></div>
                  </div>
                </td>
                <td class="py-3 px-2 font-bold ${d.currentBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}">${fmt(d.currentBalance)}</td>
                <td class="py-3 px-2">
                  <span class="text-xs font-mono text-slate-700 block mb-0.5">${info.earliestDueDate || "-"}</span>
                  ${badgeHtml}
                </td>
                <td class="py-3 px-2 text-xs max-w-[180px]">
                  ${d.followUpDate ? `<span class="font-mono text-[11px] font-semibold text-amber-800 block">📅 ${d.followUpDate}</span>` : ""}
                  <span class="text-slate-600 line-clamp-2">${d.followUpNote || "-"}</span>
                </td>
                <td class="py-3 px-2 text-right space-x-1 whitespace-nowrap">
                  <button onclick="openModal('followUp', '${d.id}')" class="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-amber-50">📝 ${t("followUp")}</button>
                  <button onclick="openDistributorStatement('${d.id}')" class="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">📄</button>
                  <button onclick="openModal('payment', '${d.id}')" class="gold-btn px-3 py-1.5 rounded-lg text-xs">${t("recordPayment")}</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "payments") {
    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="text-lg font-bold">${t("paymentHistory")}</h2>
        <div class="flex flex-wrap gap-2">
          <button onclick="exportToCSV('payments')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="openModal('supplierPayment')" class="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t("paySupplier")}</button>
          <button onclick="openModal('payment')" class="gold-btn px-4 py-2 rounded-lg text-xs">${t("recordPayment")}</button>
        </div>
      </div>
      <div class="silver-card overflow-x-auto p-4">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
              <th class="py-3 px-2">${t("colRefId")}</th>
              <th class="py-3 px-2">${t("colParty")}</th>
              <th class="py-3 px-2">${t("colName")}</th>
              <th class="py-3 px-2">${t("colMethod")}</th>
              <th class="py-3 px-2">${t("colAmount")}</th>
              <th class="py-3 px-2">${t("colDate")}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${state.payments.map(p => `
              <tr>
                <td class="py-3 px-2 font-mono text-xs">${p.paymentCode}</td>
                <td class="py-3 px-2"><span class="px-2 py-0.5 rounded text-xs font-medium ${p.partyType === 'Supplier' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'}">${p.partyType}</span></td>
                <td class="py-3 px-2 font-semibold">${p.partyName}</td>
                <td class="py-3 px-2">${p.method}</td>
                <td class="py-3 px-2 font-bold ${p.partyType === 'Supplier' ? 'text-rose-700' : 'text-emerald-700'}">${p.partyType === 'Supplier' ? '-' : '+'}${fmt(p.amount)}</td>
                <td class="py-3 px-2 text-xs text-slate-500">${p.dateStr || ""}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (currentTab === "reports") {
    const inRange = (dStr) => {
      const mFrom = !reportDateFrom || (dStr && dStr >= reportDateFrom);
      const mTo = !reportDateTo || (dStr && dStr <= reportDateTo);
      return mFrom && mTo;
    };

    const rDispatches = state.dispatches.filter(d => inRange(d.dateStr));
    const rPayments = state.payments.filter(p => inRange(p.dateStr));
    const rReturns = state.returns.filter(r => inRange(r.dateStr));
    const rStockEntries = state.stockEntries.filter(e => inRange(e.dateStr));

    const periodSales = rDispatches.reduce((s, d) => s + Number(d.totalAmount || 0), 0);
    const periodCost = rDispatches.reduce((s, d) => s + Number(d.totalCost || 0), 0);
    const periodReturnsValue = rReturns.reduce((s, r) => s + Number(r.creditValue || 0), 0);
    const periodNetSales = Math.max(0, periodSales - periodReturnsValue);
    const periodProfit = periodSales - periodCost;

    const distPayments = rPayments.filter(p => p.partyType !== "Supplier");
    const supPayments = rPayments.filter(p => p.partyType === "Supplier");
    const periodCollected = distPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const periodSupplierPaid = supPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const periodStockPurchases = rStockEntries.reduce((s, e) => s + Number(e.totalCost || 0), 0);

    const stockValuation = state.products.reduce((s, p) => s + (Number(p.costPrice || 0) * Number(p.stockQty || 0)), 0);
    const totalSupplierPayables = state.suppliers.reduce((s, sup) => s + Number(sup.balanceOwed || 0), 0);
    const totalOverdueAmount = state.distributors
      .filter(d => getDistributorCreditSummary(d).isOverdue)
      .reduce((s, d) => s + Number(d.currentBalance || 0), 0);

    const methodTotals = {};
    distPayments.forEach(p => {
      const m = p.method || "Cash";
      methodTotals[m] = (methodTotals[m] || 0) + Number(p.amount || 0);
    });

    const byDist = {};
    rDispatches.forEach(d => {
      byDist[d.distributorName] = (byDist[d.distributorName] || 0) + Number(d.totalAmount || 0);
    });
    const rankedDist = Object.entries(byDist).sort((a, b) => b[1] - a[1]);

    const productStats = {};
    rDispatches.forEach(d => {
      const items = d.items || [{ productName: d.productName || "Item", qty: d.qty || 1, unitPrice: d.totalAmount / (d.qty || 1), costPrice: (d.totalCost || 0) / (d.qty || 1), subtotal: d.totalAmount }];
      items.forEach(item => {
        const key = item.productName || "Item";
        if (!productStats[key]) {
          productStats[key] = { qty: 0, revenue: 0, cost: 0 };
        }
        const qty = Number(item.qty || 0);
        const rev = Number(item.subtotal ?? (qty * Number(item.unitPrice || 0)));
        const cost = qty * Number(item.costPrice || 0);
        productStats[key].qty += qty;
        productStats[key].revenue += rev;
        productStats[key].cost += cost;
      });
    });
    const rankedProducts = Object.entries(productStats).sort((a, b) => b[1].revenue - a[1].revenue);

    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="text-lg font-bold">${t("reportsTitle")}</h2>
        <div class="flex flex-wrap gap-2">
          <button onclick="exportToCSV('dispatches')" class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white">📥 ${t("exportCsv")}</button>
          <button onclick="window.print()" class="gold-btn px-4 py-2 rounded-lg text-xs">🖨️ ${t("printReceipt")}</button>
        </div>
      </div>

      <div id="printArea" class="space-y-5">
        <div class="silver-card p-4 space-y-3 no-print">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="text-[11px] font-semibold text-slate-600 block mb-1">${t("selectMonth")}</label>
              <input id="reportMonthInput" onchange="applyReportMonth(this.value)" value="${reportSelectedMonth}" type="month" class="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white" />
            </div>
            <div>
              <label class="text-[11px] font-semibold text-slate-600 block mb-1">${t("colDate")} (From)</label>
              <input id="reportFromInput" onchange="updateReportDates()" value="${reportDateFrom}" type="date" class="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white" />
            </div>
            <div>
              <label class="text-[11px] font-semibold text-slate-600 block mb-1">${t("colDate")} (To)</label>
              <input id="reportToInput" onchange="updateReportDates()" value="${reportDateTo}" type="date" class="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white" />
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button onclick="applyReportPreset('TODAY')" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-yellow-50">${t("today")}</button>
            <button onclick="applyReportPreset('WEEK')" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-yellow-50">${t("thisWeek")}</button>
            <button onclick="applyReportPreset('MONTH')" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-yellow-50">${t("thisMonth")}</button>
            <button onclick="applyReportPreset('ALL')" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50">${t("allTime")}</button>
          </div>
        </div>

        <div class="modern-cards-grid">
          <div class="silver-card summary-grid-card">
            <p class="summary-label">${t("totalSales")}</p>
            <p class="summary-value text-slate-900">${settings.currency} ${fmt(periodSales)}</p>
            <span class="summary-sub">${fmt(periodNetSales)}</span>
          </div>
          <div class="silver-card summary-grid-card">
            <p class="summary-label">${t("payments")}</p>
            <p class="summary-value text-emerald-700">${settings.currency} ${fmt(periodCollected)}</p>
            <span class="summary-sub">${distPayments.length}</span>
          </div>
          <div class="silver-card summary-grid-card">
            <p class="summary-label">${t("colTotalCost")}</p>
            <p class="summary-value text-slate-900">${settings.currency} ${fmt(stockValuation)}</p>
            <span class="summary-sub">${fmt(totalOverdueAmount)}</span>
          </div>
          ${isAdmin ? `
          <div class="silver-card summary-grid-card">
            <p class="summary-label">${t("grossProfit")}</p>
            <p class="summary-value text-amber-700">${settings.currency} ${fmt(periodProfit)}</p>
            <span class="summary-sub">${periodSales > 0 ? ((periodProfit / periodSales) * 100).toFixed(1) : "0.0"}%</span>
          </div>` : `
          <div class="silver-card summary-grid-card">
            <p class="summary-label">${t("dispatch")}</p>
            <p class="summary-value text-slate-900">${rDispatches.length}</p>
            <span class="summary-sub">${t("returns")}: ${rReturns.length}</span>
          </div>`}
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="silver-card p-5">
            <h3 class="text-base font-bold mb-3">${t("payments")} (${t("colMethod")})</h3>
            <div class="space-y-2 text-xs">
              ${Object.keys(methodTotals).length === 0 ? `<p class="text-slate-400">${t("noActivityTitle")}</p>` : Object.entries(methodTotals).map(([method, amt]) => `
                <div class="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                  <span class="font-semibold text-slate-700">${method}</span>
                  <span class="font-bold text-emerald-700">${settings.currency} ${fmt(amt)}</span>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="silver-card p-5">
            <h3 class="text-base font-bold mb-3">${t("returns")} & ${t("suppliers")}</h3>
            <div class="space-y-2 text-xs">
              <div class="flex justify-between py-2 border-b border-slate-100">
                <span class="text-slate-600">${t("returns")} (${rReturns.length})</span>
                <span class="font-bold text-rose-600">${settings.currency} ${fmt(periodReturnsValue)}</span>
              </div>
              <div class="flex justify-between py-2 border-b border-slate-100">
                <span class="text-slate-600">${t("stockInHistory")} (${rStockEntries.length})</span>
                <span class="font-bold text-slate-900">${settings.currency} ${fmt(periodStockPurchases)}</span>
              </div>
              <div class="flex justify-between py-2 border-b border-slate-100">
                <span class="text-slate-600">${t("paySupplier")}</span>
                <span class="font-bold text-emerald-700">${settings.currency} ${fmt(periodSupplierPaid)}</span>
              </div>
              <div class="flex justify-between py-2">
                <span class="text-slate-600">${t("colBalance")}</span>
                <span class="font-bold text-rose-700">${settings.currency} ${fmt(totalSupplierPayables)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="silver-card p-5">
          <h3 class="text-base font-bold mb-3">${t("products")}</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <th class="py-2.5 px-2">${t("colProduct")}</th>
                  <th class="py-2.5 px-2 text-right">${t("colQty")}</th>
                  <th class="py-2.5 px-2 text-right">${t("totalSales")}</th>
                  ${isAdmin ? `<th class="py-2.5 px-2 text-right">${t("grossProfit")}</th>` : ""}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rankedProducts.length === 0 ? `<tr><td colspan="${isAdmin ? 4 : 3}" class="py-4 text-center text-xs text-slate-400">${t("noActivityTitle")}</td></tr>` : rankedProducts.map(([name, st]) => {
                  const prof = st.revenue - st.cost;
                  return `
                  <tr>
                    <td class="py-2.5 px-2 font-semibold">${name}</td>
                    <td class="py-2.5 px-2 text-right font-medium">${st.qty.toLocaleString()}</td>
                    <td class="py-2.5 px-2 text-right font-bold text-slate-900">${settings.currency} ${fmt(st.revenue)}</td>
                    ${isAdmin ? `<td class="py-2.5 px-2 text-right font-bold ${prof >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${settings.currency} ${fmt(prof)}</td>` : ""}
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="silver-card p-5">
          <h3 class="text-base font-bold mb-3">${t("distributorList")}</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <th class="py-2.5 px-2">#</th>
                  <th class="py-2.5 px-2">${t("colDistributor")}</th>
                  <th class="py-2.5 px-2 text-right">${t("colTotal")}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rankedDist.length === 0 ? `<tr><td colspan="3" class="py-4 text-center text-xs text-slate-400">${t("noActivityTitle")}</td></tr>` : rankedDist.map(([name, val], idx) => `
                  <tr>
                    <td class="py-2.5 px-2 font-bold text-slate-500">#${idx + 1}</td>
                    <td class="py-2.5 px-2 font-semibold">${name}</td>
                    <td class="py-2.5 px-2 text-right font-bold text-slate-900">${settings.currency} ${fmt(val)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  } else if (currentTab === "settings") {
    if (!isAdmin) {
      container.innerHTML = `
        <div class="max-w-md mx-auto silver-card p-6 text-center space-y-4 mt-8">
          <div class="text-3xl">🔒</div>
          <h2 class="text-lg font-bold text-slate-900">${t("settings")}</h2>
          <p class="text-xs text-slate-500">${t("activeRoleLabel")} <strong>${settings.userRole}</strong></p>
          <button onclick="requestAdminUnlock()" class="gold-btn px-5 py-2.5 rounded-lg text-xs">${t("signInBtn")}</button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="max-w-3xl space-y-4">
        <h2 class="text-lg font-bold">${t("settingsTitle")}</h2>

        <form onsubmit="saveSystemSettings(event)" class="silver-card p-4 space-y-3">
          <button type="button" onclick="toggleCollapsible('sec1')" class="collapsible-header">
            <span>1. ${settings.companyName} (${settings.currency})</span>
            <span>${collapsibleState.sec1 ? "−" : "+"}</span>
          </button>
          <div class="collapsible-body ${collapsibleState.sec1 ? "" : "hidden"} space-y-3 pt-2">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs text-slate-500 block mb-1">${t("colName")}</label>
                <input name="companyName" value="${settings.companyName}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">Phone</label>
                <input name="companyPhone" value="${settings.companyPhone}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">Address</label>
                <input name="companyAddress" value="${settings.companyAddress}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">Currency</label>
                <input name="currency" value="${settings.currency || "ETB"}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div class="sm:col-span-2">
                <label class="text-xs text-slate-500 block mb-1">Footer Note</label>
                <input name="receiptFooter" value="${settings.receiptFooter || ""}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div class="sm:col-span-2">
                <label class="text-xs text-slate-500 block mb-1">Logo (PNG/JPG)</label>
                <input type="file" accept="image/*" onchange="handleLogoUpload(event)" class="w-full p-2 border border-slate-300 rounded-lg text-xs bg-slate-50" />
              </div>
            </div>
          </div>

          <div class="border-t border-slate-100 pt-2">
            <button type="button" onclick="toggleCollapsible('sec2')" class="collapsible-header">
              <span>2. ${t("roleLabel")} & ${t("stockAlertTitle")}</span>
              <span>${collapsibleState.sec2 ? "−" : "+"}</span>
            </button>
          </div>
          <div class="collapsible-body ${collapsibleState.sec2 ? "" : "hidden"} space-y-3 pt-1">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label class="text-xs text-slate-500 block mb-1">${t("lowStockTag")}</label>
                <input type="number" name="lowStockThreshold" value="${settings.lowStockThreshold}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">${t("colDueDateAging")}</label>
                <input type="number" min="1" name="defaultCreditDays" value="${settings.defaultCreditDays || 15}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">PIN</label>
                <input type="password" name="adminPin" value="${settings.adminPin || "1234"}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs text-slate-500 block mb-1">${t("roleLabel")}</label>
                <select name="userRole" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
                  <option value="Admin" ${settings.userRole === "Admin" ? "selected" : ""}>${t("roleAdminOption")}</option>
                  <option value="Sales" ${settings.userRole === "Sales" ? "selected" : ""}>${t("roleSalesOption")}</option>
                </select>
              </div>
            </div>
            <div class="flex flex-wrap gap-6 pt-1">
              <label class="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" name="enforceCreditLimit" ${settings.enforceCreditLimit ? "checked" : ""} /> ${t("enforceCreditLimit") || "Enforce Credit Limit"}
              </label>
              <label class="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" name="requireLogin" ${settings.requireLogin ? "checked" : ""} /> ${t("signInBtn")}
              </label>
            </div>
          </div>

          <div class="flex justify-end pt-2 border-t border-slate-100">
            <button type="submit" class="gold-btn px-5 py-2.5 rounded-lg text-xs">${t("save")}</button>
          </div>
        </form>

        <div class="silver-card p-4 space-y-3">
          <button type="button" onclick="toggleCollapsible('sec3')" class="collapsible-header">
            <span>3. JSON Backup & Restore</span>
            <span>${collapsibleState.sec3 ? "−" : "+"}</span>
          </button>
          <div class="collapsible-body ${collapsibleState.sec3 ? "" : "hidden"} space-y-3 pt-2">
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" onclick="exportFullBackup()" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50">💾 JSON Backup</button>
              <label class="px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold hover:bg-yellow-50 cursor-pointer">
                📂 Restore JSON
                <input type="file" accept=".json,application/json" onchange="importFullBackup(event)" class="hidden" />
              </label>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

window.handleLogoUpload = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    settings.logoBase64 = evt.target.result;
    localStorage.setItem("hy_settings", JSON.stringify(settings));
    applyBranding();
  };
  reader.readAsDataURL(file);
};

window.saveSystemSettings = function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  settings.companyName = fd.get("companyName");
  settings.companyPhone = fd.get("companyPhone");
  settings.companyAddress = fd.get("companyAddress");
  settings.currency = (fd.get("currency") || "ETB").trim();
  settings.receiptFooter = fd.get("receiptFooter") || "";
  settings.lowStockThreshold = Number(fd.get("lowStockThreshold"));
  settings.defaultCreditDays = Math.max(1, Number(fd.get("defaultCreditDays") || 15));
  settings.adminPin = fd.get("adminPin") || "1234";
  settings.userRole = fd.get("userRole");
  settings.enforceCreditLimit = fd.get("enforceCreditLimit") === "on";
  settings.requireLogin = fd.get("requireLogin") === "on";
  localStorage.setItem("hy_settings", JSON.stringify(settings));
  renderAll();
  alert("Settings saved successfully!");
};

window.exportFullBackup = function() {
  const payload = {
    exportedAt: new Date().toISOString(),
    settings,
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HY_Distributor_Backup_${todayStr()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

window.importFullBackup = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const parsed = JSON.parse(evt.target.result);
      if (!parsed.state || !Array.isArray(parsed.state.products)) {
        throw new Error("Invalid backup structure");
      }
      if (!confirm("Restore this backup? Current local data will be replaced.")) return;
      Object.assign(state, parsed.state);
      if (parsed.settings) {
        Object.assign(settings, parsed.settings);
        localStorage.setItem("hy_settings", JSON.stringify(settings));
      }
      saveDemo();
      renderAll();
      alert("Backup restored successfully!");
    } catch (err) {
      alert("Failed to restore backup: " + err.message);
    }
  };
  reader.readAsText(file);
};

let dispatchCart = [];

window.addDispatchLine = function() {
  if (state.products.length === 0) return;
  const firstProd = state.products[0];
  dispatchCart.push({ productId: firstProd.id, qty: 1 });
  renderDispatchCart();
};

window.removeDispatchLine = function(idx) {
  dispatchCart.splice(idx, 1);
  renderDispatchCart();
};

window.updateDispatchLine = function(idx, field, val) {
  dispatchCart[idx][field] = field === "qty" ? Number(val) : val;
  renderDispatchCart();
};

function renderDispatchCart() {
  const listEl = document.getElementById("dispatchLinesContainer");
  const totalEl = document.getElementById("dispatchGrandTotal");
  if (!listEl) return;

  let grandTotal = 0;
  listEl.innerHTML = dispatchCart.map((line, idx) => {
    const prod = state.products.find(p => p.id === line.productId) || state.products[0];
    const sub = (prod ? prod.unitPrice : 0) * line.qty;
    grandTotal += sub;
    return `
      <div class="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
        <select onchange="updateDispatchLine(${idx}, 'productId', this.value)" class="col-span-6 p-2 border border-slate-300 rounded text-xs bg-white">
          ${state.products.map(p => `<option value="${p.id}" ${p.id === line.productId ? "selected" : ""}>${p.name} (${fmt(p.unitPrice)} | ${t("colInStock")}: ${p.stockQty})</option>`).join("")}
        </select>
        <input type="number" min="1" value="${line.qty}" onchange="updateDispatchLine(${idx}, 'qty', this.value)" class="col-span-3 p-2 border border-slate-300 rounded text-xs bg-white" />
        <div class="col-span-2 text-right font-semibold text-xs">${fmt(sub)}</div>
        <button type="button" onclick="removeDispatchLine(${idx})" class="col-span-1 text-rose-500 font-bold text-sm">×</button>
      </div>
    `;
  }).join("");

  if (totalEl) totalEl.textContent = `${settings.currency} ${fmt(grandTotal)}`;
}

window.openModal = function(type, preselectId = "") {
  const modal = document.getElementById("modalOverlay");
  const body = document.getElementById("modalContent");
  modal.classList.remove("hidden");

  if (type === "supplier") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("addSupplier")}</h3>
      <form onsubmit="submitSupplier(event)" class="space-y-3">
        <input required name="name" placeholder="${t("colSupplier")} ${t("colName")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="phone" placeholder="Phone" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="address" placeholder="Address" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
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
        <input required name="name" placeholder="${t("colProductName")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="sku" placeholder="${t("colSku")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="grid grid-cols-2 gap-2">
          <input required type="number" step="0.01" name="costPrice" placeholder="${t("colCostPrice")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          <input required type="number" step="0.01" name="unitPrice" placeholder="${t("colSellingPrice")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        </div>
        <input required type="number" name="stockQty" placeholder="${t("colInStock")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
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
        <input required name="name" placeholder="${t("colDistributor")} ${t("colName")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="phone" placeholder="Phone" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="zone" placeholder="Zone" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required type="number" name="creditLimit" placeholder="${t("colCreditLimitUsage")} (${settings.currency})" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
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
          <option value="">-- ${t("colSupplier")} --</option>
          ${state.suppliers.map(s => `<option value="${s.id}">${s.name}</option>`).join("")}
        </select>
        <select required name="productId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- ${t("colProduct")} --</option>
          ${state.products.map(p => `<option value="${p.id}">${p.name} (${t("colInStock")}: ${p.stockQty})</option>`).join("")}
        </select>
        <input required type="number" min="1" name="qty" placeholder="${t("colQtyAdded")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required type="number" step="0.01" min="0" name="paidAmount" placeholder="${t("colPaid")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "dispatch") {
    dispatchCart = state.products.length > 0 ? [{ productId: state.products[0].id, qty: 1 }] : [];
    const defaultDue = addDaysToDateStr(todayStr(), settings.defaultCreditDays || 15);
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-3">${t("newDispatch")}</h3>
      <form onsubmit="submitDispatch(event)" class="space-y-3">
        <select required name="distributorId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- ${t("colDistributor")} --</option>
          ${state.distributors.map(d => `<option value="${d.id}">${d.name} (${fmt(Math.max(0, d.creditLimit - d.currentBalance))})</option>`).join("")}
        </select>
        <div class="flex justify-between items-center">
          <span class="text-xs font-semibold text-slate-600">${t("colItems")}</span>
          <button type="button" onclick="addDispatchLine()" class="text-xs font-bold text-amber-700 hover:underline">+ ${t("colProduct")}</button>
        </div>
        <div id="dispatchLinesContainer" class="space-y-2 max-h-48 overflow-y-auto"></div>
        <div class="flex justify-between items-center bg-yellow-50 px-3 py-2 rounded-lg border border-yellow-200 text-sm">
          <span class="font-medium">${t("colTotal")}:</span>
          <span id="dispatchGrandTotal" class="font-extrabold text-slate-900">0.00</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label class="text-[11px] text-slate-500 block mb-1">${t("colPaid")}</label>
            <input required type="number" step="0.01" min="0" name="paidAmount" value="0" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-[11px] text-slate-500 block mb-1">${t("colDueDateAging")}</label>
            <input type="date" name="dueDateStr" value="${defaultDue}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-[11px] text-slate-500 block mb-1">${t("colStatus")}</label>
            <select name="status" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
              <option value="Delivered">Delivered</option>
              <option value="In Transit">In Transit</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
    renderDispatchCart();
  } else if (type === "return") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("newReturn")}</h3>
      <form onsubmit="submitReturn(event)" class="space-y-3">
        <select required name="distributorId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- ${t("colDistributor")} --</option>
          ${state.distributors.map(d => `<option value="${d.id}">${d.name}</option>`).join("")}
        </select>
        <select required name="productId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- ${t("colProductReturned")} --</option>
          ${state.products.map(p => `<option value="${p.id}">${p.name} (${fmt(p.unitPrice)})</option>`).join("")}
        </select>
        <input required type="number" min="1" name="qty" placeholder="${t("colQty")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <input required name="reason" placeholder="${t("colReason")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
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
          <option value="">-- ${t("colDistributor")} --</option>
          ${state.distributors.map(d => `<option value="${d.id}" ${d.id === preselectId ? "selected" : ""}>${d.name} (${fmt(d.currentBalance)})</option>`).join("")}
        </select>
        <input required type="number" step="0.01" min="1" name="amount" placeholder="${t("colAmount")} (${settings.currency})" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <select required name="method" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="Cash">Cash</option>
          <option value="Telebirr">Telebirr</option>
          <option value="Bank Transfer">Bank Transfer</option>
        </select>
        <input name="note" placeholder="${t("colFollowUpNote")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "supplierPayment") {
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-4">${t("paySupplier")}</h3>
      <form onsubmit="submitSupplierPayment(event)" class="space-y-3">
        <select required name="supplierId" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="">-- ${t("colSupplier")} --</option>
          ${state.suppliers.map(s => `<option value="${s.id}" ${s.id === preselectId ? "selected" : ""}>${s.name} (${fmt(s.balanceOwed)})</option>`).join("")}
        </select>
        <input required type="number" step="0.01" min="1" name="amount" placeholder="${t("colAmount")} (${settings.currency})" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <select required name="method" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Cash">Cash</option>
          <option value="Telebirr">Telebirr</option>
        </select>
        <input name="note" placeholder="${t("colFollowUpNote")}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  } else if (type === "followUp") {
    const dist = state.distributors.find(d => d.id === preselectId);
    if (!dist) return;
    body.innerHTML = `
      <h3 class="text-lg font-bold mb-2">${t("followUp")}</h3>
      <p class="text-xs text-slate-500 mb-4">${dist.name} • <strong>${settings.currency} ${fmt(dist.currentBalance)}</strong></p>
      <form onsubmit="submitFollowUp(event, '${dist.id}')" class="space-y-3">
        <div>
          <label class="text-xs text-slate-500 block mb-1">${t("colDate")}</label>
          <input type="date" name="followUpDate" value="${dist.followUpDate || ""}" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label class="text-xs text-slate-500 block mb-1">${t("colFollowUpNote")}</label>
          <textarea name="followUpNote" rows="3" class="w-full p-2.5 border border-slate-300 rounded-lg text-sm">${dist.followUpNote || ""}</textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-lg border border-slate-300 text-sm">${t("cancel")}</button>
          <button type="submit" class="gold-btn px-4 py-2 rounded-lg text-sm">${t("save")}</button>
        </div>
      </form>
    `;
  }
};

window.closeModal = function() {
  document.getElementById("modalOverlay")?.classList.add("hidden");
};

async function persistRecord(collectionName, data, localList, prefix) {
  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, collectionName), data);
      return true;
    } catch (err) {
      console.error(`Firebase save error (${collectionName}), falling back to local:`, err);
      alert("Firebase write note: " + err.message + "\nSaved locally so your entry is not lost.");
    }
  }
  localList.unshift({ id: `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`, ...data });
  saveDemo();
  renderAll();
  return false;
}

window.submitSupplier = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    name: String(fd.get("name") || "").trim(),
    phone: String(fd.get("phone") || "").trim(),
    address: String(fd.get("address") || "").trim(),
    balanceOwed: 0,
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  await persistRecord("suppliers", data, state.suppliers, "sup");
  closeModal();
};

window.submitProduct = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    name: String(fd.get("name") || "").trim(),
    sku: String(fd.get("sku") || "").trim(),
    costPrice: Number(fd.get("costPrice") || 0),
    unitPrice: Number(fd.get("unitPrice") || 0),
    stockQty: Number(fd.get("stockQty") || 0),
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  await persistRecord("products", data, state.products, "prod");
  closeModal();
};

window.submitDistributor = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    name: String(fd.get("name") || "").trim(),
    phone: String(fd.get("phone") || "").trim(),
    zone: String(fd.get("zone") || "").trim(),
    creditLimit: Number(fd.get("creditLimit") || 0),
    currentBalance: 0,
    followUpNote: "",
    followUpDate: "",
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };
  await persistRecord("distributors", data, state.distributors, "dist");
  closeModal();
};

window.submitStockIn = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const sup = state.suppliers.find(s => s.id === fd.get("supplierId"));
  const prod = state.products.find(p => p.id === fd.get("productId"));
  if (!sup || !prod) {
    alert("Please select both a supplier and a product.");
    return;
  }
  const qty = Number(fd.get("qty") || 0);
  const paidAmount = Number(fd.get("paidAmount") || 0);
  const totalCost = qty * Number(prod.costPrice || 0);
  const owed = Math.max(0, totalCost - paidAmount);
  const entry = {
    entryCode: "STK-" + Math.floor(1000 + Math.random() * 9000),
    supplierId: sup.id, supplierName: sup.name, productId: prod.id, productName: prod.name,
    qty, totalCost, paidAmount, dateStr: todayStr(),
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };

  prod.stockQty = Number(prod.stockQty || 0) + qty;
  sup.balanceOwed = Number(sup.balanceOwed || 0) + owed;

  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, "stock_entries"), entry);
      await updateDoc(doc(db, "products", prod.id), { stockQty: increment(qty) });
      if (owed > 0) await updateDoc(doc(db, "suppliers", sup.id), { balanceOwed: increment(owed) });
    } catch (err) {
      console.error("Stock-in Firebase error:", err);
      state.stockEntries.unshift({ id: "stk_" + Date.now(), ...entry });
      saveDemo();
      renderAll();
    }
  } else {
    state.stockEntries.unshift({ id: "stk_" + Date.now(), ...entry });
    saveDemo();
    renderAll();
  }
  closeModal();
};

window.submitDispatch = async function(e) {
  e.preventDefault();
  if (dispatchCart.length === 0) return;
  const fd = new FormData(e.target);
  const dist = state.distributors.find(d => d.id === fd.get("distributorId"));
  if (!dist) {
    alert("Please select a distributor.");
    return;
  }
  const paidAmount = Number(fd.get("paidAmount") || 0);
  const dateStr = todayStr();
  const dueDateStr = fd.get("dueDateStr") || addDaysToDateStr(dateStr, settings.defaultCreditDays || 15);
  const status = fd.get("status") || "Delivered";

  let totalAmount = 0;
  let totalCost = 0;
  const items = [];

  for (const line of dispatchCart) {
    const prod = state.products.find(p => p.id === line.productId);
    if (!prod || line.qty > prod.stockQty) {
      alert(`Insufficient stock for ${prod ? prod.name : "selected item"}!`);
      return;
    }
    const sub = prod.unitPrice * line.qty;
    totalAmount += sub;
    totalCost += (prod.costPrice || 0) * line.qty;
    items.push({ productId: prod.id, productName: prod.name, qty: line.qty, unitPrice: prod.unitPrice, costPrice: prod.costPrice || 0, subtotal: sub });
  }

  const balanceDue = Math.max(0, totalAmount - paidAmount);
  if (settings.enforceCreditLimit && (Number(dist.currentBalance || 0) + balanceDue) > Number(dist.creditLimit || 0)) {
    alert(`Credit Limit Exceeded! Max allowed credit for ${dist.name} is ${fmt(dist.creditLimit)}.`);
    return;
  }

  const disp = {
    dispatchCode: "DISP-" + Math.floor(1000 + Math.random() * 9000),
    distributorId: dist.id, distributorName: dist.name, items,
    totalAmount, totalCost, paidAmount, balanceDue, status,
    dateStr, dueDateStr,
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };

  for (const item of items) {
    const prod = state.products.find(p => p.id === item.productId);
    if (prod) prod.stockQty = Number(prod.stockQty || 0) - item.qty;
  }
  dist.currentBalance = Number(dist.currentBalance || 0) + balanceDue;

  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, "dispatches"), disp);
      for (const item of items) {
        await updateDoc(doc(db, "products", item.productId), { stockQty: increment(-item.qty) });
      }
      if (balanceDue > 0) await updateDoc(doc(db, "distributors", dist.id), { currentBalance: increment(balanceDue) });
    } catch (err) {
      console.error("Dispatch Firebase error:", err);
      state.dispatches.unshift({ id: "disp_" + Date.now(), ...disp });
      saveDemo();
      renderAll();
    }
  } else {
    state.dispatches.unshift({ id: "disp_" + Date.now(), ...disp });
    saveDemo();
    renderAll();
  }
  closeModal();
};

window.submitReturn = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const dist = state.distributors.find(d => d.id === fd.get("distributorId"));
  const prod = state.products.find(p => p.id === fd.get("productId"));
  if (!dist || !prod) {
    alert("Please select both a distributor and a product.");
    return;
  }
  const qty = Number(fd.get("qty") || 0);
  const creditValue = qty * Number(prod.unitPrice || 0);
  const ret = {
    returnCode: "RET-" + Math.floor(1000 + Math.random() * 9000),
    distributorId: dist.id, distributorName: dist.name,
    productId: prod.id, productName: prod.name,
    qty, creditValue, reason: String(fd.get("reason") || "").trim(),
    dateStr: todayStr(),
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };

  prod.stockQty = Number(prod.stockQty || 0) + qty;
  dist.currentBalance = Math.max(0, Number(dist.currentBalance || 0) - creditValue);

  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, "returns"), ret);
      await updateDoc(doc(db, "products", prod.id), { stockQty: increment(qty) });
      await updateDoc(doc(db, "distributors", dist.id), { currentBalance: increment(-creditValue) });
    } catch (err) {
      console.error("Return Firebase error:", err);
      state.returns.unshift({ id: "ret_" + Date.now(), ...ret });
      saveDemo();
      renderAll();
    }
  } else {
    state.returns.unshift({ id: "ret_" + Date.now(), ...ret });
    saveDemo();
    renderAll();
  }
  closeModal();
};

window.submitPayment = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const dist = state.distributors.find(d => d.id === fd.get("distributorId"));
  if (!dist) {
    alert("Please select a distributor.");
    return;
  }
  const amount = Number(fd.get("amount") || 0);
  const pay = {
    paymentCode: "PAY-" + Math.floor(1000 + Math.random() * 9000),
    partyType: "Distributor", partyId: dist.id, partyName: dist.name,
    amount, method: fd.get("method"), note: fd.get("note") || "", dateStr: todayStr(),
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };

  let remainingToApply = amount;
  const openDispatches = state.dispatches
    .filter(d => d.distributorId === dist.id && Number(d.balanceDue || 0) > 0)
    .sort((a, b) => (a.dateStr || "").localeCompare(b.dateStr || ""));

  dist.currentBalance = Math.max(0, Number(dist.currentBalance || 0) - amount);
  for (const d of openDispatches) {
    if (remainingToApply <= 0) break;
    const curDue = Number(d.balanceDue || 0);
    const applyAmt = Math.min(curDue, remainingToApply);
    d.paidAmount = Number(d.paidAmount || 0) + applyAmt;
    d.balanceDue = Math.max(0, curDue - applyAmt);
    remainingToApply -= applyAmt;
  }

  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, "payments"), pay);
      await updateDoc(doc(db, "distributors", dist.id), { currentBalance: dist.currentBalance });
      for (const d of openDispatches) {
        await updateDoc(doc(db, "dispatches", d.id), {
          paidAmount: d.paidAmount,
          balanceDue: d.balanceDue
        });
      }
    } catch (err) {
      console.error("Payment Firebase error:", err);
      state.payments.unshift({ id: "pay_" + Date.now(), ...pay });
      saveDemo();
      renderAll();
    }
  } else {
    state.payments.unshift({ id: "pay_" + Date.now(), ...pay });
    saveDemo();
    renderAll();
  }
  closeModal();
};

window.submitSupplierPayment = async function(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const sup = state.suppliers.find(s => s.id === fd.get("supplierId"));
  if (!sup) {
    alert("Please select a supplier.");
    return;
  }
  const amount = Number(fd.get("amount") || 0);
  const pay = {
    paymentCode: "SUP-PAY-" + Math.floor(1000 + Math.random() * 9000),
    partyType: "Supplier", partyId: sup.id, partyName: sup.name,
    amount, method: fd.get("method"), note: fd.get("note") || "", dateStr: todayStr(),
    createdAt: isFirebaseConnected ? serverTimestamp() : Date.now()
  };

  sup.balanceOwed = Math.max(0, Number(sup.balanceOwed || 0) - amount);

  if (isFirebaseConnected) {
    try {
      await addDoc(collection(db, "payments"), pay);
      await updateDoc(doc(db, "suppliers", sup.id), { balanceOwed: sup.balanceOwed });
    } catch (err) {
      console.error("Supplier payment Firebase error:", err);
      state.payments.unshift({ id: "pay_" + Date.now(), ...pay });
      saveDemo();
      renderAll();
    }
  } else {
    state.payments.unshift({ id: "pay_" + Date.now(), ...pay });
    saveDemo();
    renderAll();
  }
  closeModal();
};

window.submitFollowUp = async function(e, distributorId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const followUpDate = fd.get("followUpDate") || "";
  const followUpNote = fd.get("followUpNote") || "";
  const dist = state.distributors.find(d => d.id === distributorId);
  if (!dist) return;

  dist.followUpDate = followUpDate;
  dist.followUpNote = followUpNote;

  if (isFirebaseConnected) {
    try {
      await updateDoc(doc(db, "distributors", distributorId), { followUpDate, followUpNote });
    } catch (err) {
      console.error("Follow-up Firebase error:", err);
      saveDemo();
      renderAll();
    }
  } else {
    saveDemo();
    renderAll();
  }
  closeModal();
};

document.addEventListener("DOMContentLoaded", () => {
  syncActiveTabUI();
  initDataLayer();
  setLanguage(currentLang);
});
