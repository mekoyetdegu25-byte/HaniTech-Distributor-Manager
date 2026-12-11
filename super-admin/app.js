
import { firebaseConfig } from "../firebase-config.js";

import {
  initializeApp,
  getApps
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  collection,
  getDocs,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// =====================================================
// FIREBASE INITIALIZATION
// =====================================================

const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

// =====================================================
// ELEMENTS
// =====================================================

const loginForm = document.getElementById("loginForm");
const loginPanel = document.getElementById("loginPanel");
const dashboardPanel = document.getElementById("dashboardPanel");

const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

const adminEmail = document.getElementById("adminEmail");
const sidebarAdminEmail = document.getElementById("sidebarAdminEmail");

let companies = [];
let users = [];

// =====================================================
// HELPERS
// =====================================================

function showMessage(text, type = "error") {
  if (!message) return;

  message.textContent = text;
  message.className = type;
}

function showLogin() {
  loginPanel.hidden = false;
  dashboardPanel.hidden = true;
}

function showDashboard(user) {
  loginPanel.hidden = true;
  dashboardPanel.hidden = false;

  if (adminEmail) adminEmail.textContent = user.email || "";
  if (sidebarAdminEmail) {
    sidebarAdminEmail.textContent = user.email || "Super Admin";
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function companyName(data) {
  return data.companyName ||
    data.name ||
    data.businessName ||
    data.company ||
    "Unnamed Company";
}

function companyOwner(data) {
  return data.ownerName ||
    data.ownerEmail ||
    data.ownerUid ||
    "Not provided";
}

function businessType(data) {
  return data.businessType ||
    data.type ||
    "Not specified";
}

function companyStatus(data) {
  return String(data.status || "pending").toLowerCase();
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = value.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString();
}

function statusBadge(status) {
  const allowed = ["pending", "approved", "rejected", "suspended"];
  const safeStatus = allowed.includes(status)
    ? status
    : "pending";

  return `<span class="status ${safeStatus}">
    ${escapeHTML(safeStatus)}
  </span>`;
}

// =====================================================
// SUPER ADMIN VERIFICATION
// =====================================================

async function verifySuperAdmin(user) {
  try {
    const adminRef = doc(db, "admins", user.uid);
    const adminSnap = await getDoc(adminRef);

    if (!adminSnap.exists()) {
      await signOut(auth);
      showLogin();
      showMessage("Access denied. You are not a Super Admin.");
      return;
    }

    const adminData = adminSnap.data();

    if (
      adminData.active !== true ||
      adminData.role !== "superadmin"
    ) {
      await signOut(auth);
      showLogin();
      showMessage("Your Super Admin account is inactive or unauthorized.");
      return;
    }

    showDashboard(user);
    await loadDashboard();

  } catch (error) {
    console.error("Admin verification error:", error);

    await signOut(auth);
    showLogin();
    showMessage("Unable to verify administrator access.");
  }
}

// =====================================================
// DASHBOARD DATA
// =====================================================

async function loadDashboard() {
  await Promise.allSettled([
    loadCompanies(),
    loadUsers()
  ]);

  renderOverview();
}

async function loadCompanies() {
  const tbody = document.getElementById("allCompanies");
  const pendingBody = document.getElementById("approvalCompanies");

  try {
    const snapshot = await getDocs(collection(db, "companies"));

    companies = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    renderCompanies();
    renderApprovals();

  } catch (error) {
    console.error("Company loading error:", error);

    companies = [];

    if (tbody) {
      tbody.innerHTML = `
        <tr><td colspan="5">
          Unable to load companies. Check Firestore Rules.
        </td></tr>`;
    }

    if (pendingBody) {
      pendingBody.innerHTML = `
        <tr><td colspan="5">
          Unable to load pending companies.
        </td></tr>`;
    }
  }
}

async function loadUsers() {
  const tbody = document.getElementById("allUsers");

  try {
    const snapshot = await getDocs(collection(db, "users"));

    users = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    renderUsers();

  } catch (error) {
    console.error("User loading error:", error);

    users = [];

    if (tbody) {
      tbody.innerHTML = `
        <tr><td colspan="4">
          Unable to load users. Check Firestore Rules.
        </td></tr>`;
    }
  }
}

// =====================================================
// OVERVIEW
// =====================================================

function renderOverview() {
  const total = companies.length;

  const pending = companies.filter(
    item => companyStatus(item) === "pending"
  ).length;

  const approved = companies.filter(
    item => companyStatus(item) === "approved"
  ).length;

  const rejected = companies.filter(
    item => companyStatus(item) === "rejected"
  ).length;

  document.getElementById("totalCompanies").textContent = total;
  document.getElementById("pendingCompanies").textContent = pending;
  document.getElementById("approvedCompanies").textContent = approved;
  document.getElementById("totalUsers").textContent = users.length;

  document.getElementById("pendingNavCount").textContent = pending;

  const recent = [...companies]
    .sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  const recentBody = document.getElementById("recentCompanies");

  if (!recent.length) {
    recentBody.innerHTML = `
      <tr><td colspan="3">No companies registered yet.</td></tr>`;
  } else {
    recentBody.innerHTML = recent.map(item => `
      <tr>
        <td>${escapeHTML(companyName(item))}</td>
        <td>${escapeHTML(businessType(item.data || item))}</td>
        <td>${statusBadge(companyStatus(item))}</td>
      </tr>
    `).join("");
  }

  const activity = document.getElementById("recentActivities");

  if (activity) {
    activity.innerHTML = `
      <p>Company records: ${total}</p>
      <p>Pending approvals: ${pending}</p>
      <p>Approved companies: ${approved}</p>
      <p>Rejected companies: ${rejected}</p>
      <p>Registered user records: ${users.length}</p>
      <small>Activity history will be connected after its Firestore rules are configured.</small>
    `;
  }
}

// =====================================================
// COMPANY TABLE
// =====================================================

function renderCompanies() {
  const tbody = document.getElementById("allCompanies");
  if (!tbody) return;

  if (!companies.length) {
    tbody.innerHTML = `
      <tr><td colspan="5">No companies found.</td></tr>`;
    return;
  }

  tbody.innerHTML = companies.map(item => {
    const status = companyStatus(item);

    let action = "";

    if (status === "approved") {
      action = `
        <button class="table-action danger"
          data-action="suspend"
          data-id="${escapeHTML(item.id)}">
          Suspend
        </button>`;
    } else if (status === "suspended") {
      action = `
        <button class="table-action success"
          data-action="activate"
          data-id="${escapeHTML(item.id)}">
          Activate
        </button>`;
    } else {
      action = `
        <button class="table-action"
          data-action="view"
          data-id="${escapeHTML(item.id)}">
          Review
        </button>`;
    }

    return `
      <tr>
        <td>${escapeHTML(companyName(item))}</td>
        <td>${escapeHTML(companyOwner(item))}</td>
        <td>${statusBadge(status)}</td>
        <td>${escapeHTML(businessType(item))}</td>
        <td>${action}</td>
      </tr>
    `;
  }).join("");
}

// =====================================================
// PENDING APPROVALS
// =====================================================

function renderApprovals() {
  const tbody = document.getElementById("approvalCompanies");
  if (!tbody) return;

  const pending = companies.filter(
    item => companyStatus(item) === "pending"
  );

  if (!pending.length) {
    tbody.innerHTML = `
      <tr><td colspan="5">No pending approvals.</td></tr>`;
    return;
  }

  tbody.innerHTML = pending.map(item => `
    <tr>
      <td>${escapeHTML(companyName(item))}</td>
      <td>${escapeHTML(item.ownerUid || "Not available")}</td>
      <td>${escapeHTML(businessType(item))}</td>
      <td>${escapeHTML(formatDate(item.createdAt))}</td>
      <td>
        <button class="table-action success"
          data-action="approve"
          data-id="${escapeHTML(item.id)}">
          Approve
        </button>

        <button class="table-action danger"
          data-action="reject"
          data-id="${escapeHTML(item.id)}">
          Reject
        </button>
      </td>
    </tr>
  `).join("");
}

// =====================================================
// USER TABLE
// =====================================================

function renderUsers() {
  const tbody = document.getElementById("allUsers");
  if (!tbody) return;

  if (!users.length) {
    tbody.innerHTML = `
      <tr><td colspan="4">No user records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = users.map(item => `
    <tr>
      <td>${escapeHTML(item.id)}</td>
      <td>${escapeHTML(item.displayName || item.name || "Not provided")}</td>
      <td>${escapeHTML(item.email || "Not provided")}</td>
      <td>${statusBadge(item.active === false ? "suspended" : "approved")}</td>
    </tr>
  `).join("");
}

// =====================================================
// COMPANY ACTIONS
// =====================================================

async function changeCompanyStatus(companyId, newStatus) {
  const company = companies.find(item => item.id === companyId);

  if (!company) {
    alert("Company not found.");
    return;
  }

  const confirmed = confirm(
    `Are you sure you want to set ${companyName(company)} to ${newStatus}?`
  );

  if (!confirmed) return;

  try {
    await updateDoc(doc(db, "companies", companyId), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });

    alert(`Company status updated to ${newStatus}.`);

    await loadDashboard();

  } catch (error) {
    console.error("Company update error:", error);

    alert(
      "Unable to update company. Check Firestore Security Rules and document permissions."
    );
  }
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (!id) return;

  if (action === "approve") {
    await changeCompanyStatus(id, "approved");
  }

  if (action === "reject") {
    await changeCompanyStatus(id, "rejected");
  }

  if (action === "suspend") {
    await changeCompanyStatus(id, "suspended");
  }

  if (action === "activate") {
    await changeCompanyStatus(id, "approved");
  }

  if (action === "view") {
    navigateTo("approvals");
  }
});

// =====================================================
// NAVIGATION
// =====================================================

function navigateTo(page) {
  document.querySelectorAll(".admin-page").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === `page-${page}`
    );
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const titles = {
    overview: "Dashboard Overview",
    approvals: "Company Approvals",
    companies: "Company Management",
    users: "User Management",
    activities: "Activity Logs",
    settings: "System Settings"
  };

  document.getElementById("pageTitle").textContent =
    titles[page] || "Dashboard";
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.page);
  });
});

// =====================================================
// LOGIN
// =====================================================

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginBtn.disabled = true;
  loginBtn.textContent = "Signing in...";
  showMessage("");

  try {
    await signInWithEmailAndPassword(auth, email, password);

  } catch (error) {
    console.error("Login error:", error);

    showMessage(
      error.code === "auth/invalid-credential"
        ? "Incorrect email or password."
        : error.message
    );

  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In";
  }
});

// =====================================================
// AUTH SESSION
// =====================================================

onAuthStateChanged(auth, async user => {
  if (user) {
    await verifySuperAdmin(user);
  } else {
    showLogin();
  }
});

// =====================================================
// LOGOUT
// =====================================================

logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showLogin();

  } catch (error) {
    console.error("Logout error:", error);
    alert("Unable to sign out. Please try again.");
  }
});
