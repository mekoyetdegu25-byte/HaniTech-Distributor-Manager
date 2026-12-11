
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
  addDoc,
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

const $ = id => document.getElementById(id);

const loginForm = $("loginForm");
const loginPanel = $("loginPanel");
const dashboardPanel = $("dashboardPanel");
const message = $("message");
const loginBtn = $("loginBtn");
const logoutBtn = $("logoutBtn");

const adminEmail = $("adminEmail");
const sidebarAdminEmail = $("sidebarAdminEmail");

let companies = [];
let users = [];
let activities = [];

let currentAdmin = null;

// =====================================================
// HELPERS
// =====================================================

function showMessage(text, type = "error") {
  if (!message) return;

  message.textContent = text;
  message.className = type;
}

function showLogin() {
  if (loginPanel) loginPanel.hidden = false;
  if (dashboardPanel) dashboardPanel.hidden = true;
}

function showDashboard(user) {
  if (loginPanel) loginPanel.hidden = true;
  if (dashboardPanel) dashboardPanel.hidden = false;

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

function userStatus(data) {
  return String(data.status || "active").toLowerCase();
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
  const allowed = [
    "pending",
    "approved",
    "rejected",
    "suspended",
    "active"
  ];

  const safeStatus = allowed.includes(status)
    ? status
    : "pending";

  return `<span class="status ${safeStatus}">
    ${escapeHTML(safeStatus)}
  </span>`;
}

function showTableMessage(tbody, columns, text) {
  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="${columns}">${escapeHTML(text)}</td>
    </tr>
  `;
}

// =====================================================
// ACTIVITY LOGGING
// =====================================================

async function logActivity(action, targetType, targetId, targetName) {
  if (!currentAdmin) return;

  try {
    await addDoc(collection(db, "activityLogs"), {
      action,
      targetType,
      targetId,
      targetName,
      adminUid: currentAdmin.uid,
      adminEmail: currentAdmin.email || "",
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.error("Activity log error:", error);
  }
}

async function loadActivities() {
  try {
    const snapshot = await getDocs(
      collection(db, "activityLogs")
    );

    activities = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    activities.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    });

    renderActivities();

  } catch (error) {
    console.error("Activity loading error:", error);
    activities = [];

    const tbody =
      $("allActivities") ||
      $("activityLogsTable") ||
      $("activityTable");

    showTableMessage(
      tbody,
      5,
      "Unable to load activity logs. Check Firestore Rules."
    );
  }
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
      showMessage(
        "Your Super Admin account is inactive or unauthorized."
      );
      return;
    }

    currentAdmin = user;

    showDashboard(user);
    await loadDashboard();

  } catch (error) {
    console.error("Admin verification error:", error);

    await signOut(auth);
    currentAdmin = null;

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
    loadUsers(),
    loadActivities()
  ]);

  renderOverview();
}

async function loadCompanies() {
  const tbody = $("allCompanies");
  const pendingBody = $("approvalCompanies");

  try {
    const snapshot = await getDocs(
      collection(db, "companies")
    );

    companies = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    renderCompanies();
    renderApprovals();

  } catch (error) {
    console.error("Company loading error:", error);

    companies = [];

    showTableMessage(
      tbody,
      5,
      "Unable to load companies. Check Firestore Rules."
    );

    showTableMessage(
      pendingBody,
      5,
      "Unable to load pending companies."
    );
  }
}

async function loadUsers() {
  const tbody = $("allUsers");

  try {
    const snapshot = await getDocs(
      collection(db, "users")
    );

    users = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    renderUsers();

  } catch (error) {
    console.error("User loading error:", error);

    users = [];

    showTableMessage(
      tbody,
      4,
      "Unable to load users. Check Firestore Rules."
    );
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

  if ($("totalCompanies")) {
    $("totalCompanies").textContent = total;
  }

  if ($("pendingCompanies")) {
    $("pendingCompanies").textContent = pending;
  }

  if ($("approvedCompanies")) {
    $("approvedCompanies").textContent = approved;
  }

  if ($("totalUsers")) {
    $("totalUsers").textContent = users.length;
  }

  if ($("pendingNavCount")) {
    $("pendingNavCount").textContent = pending;
  }

  const recent = [...companies]
    .sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  const recentBody = $("recentCompanies");

  if (recentBody) {
    if (!recent.length) {
      showTableMessage(
        recentBody,
        3,
        "No companies registered yet."
      );
    } else {
      recentBody.innerHTML = recent.map(item => `
        <tr>
          <td>${escapeHTML(companyName(item))}</td>
          <td>${escapeHTML(businessType(item))}</td>
          <td>${statusBadge(companyStatus(item))}</td>
        </tr>
      `).join("");
    }
  }

  const activity = $("recentActivities");

  if (activity) {
    const recentLogs = activities.slice(0, 5);

    activity.innerHTML = `
      <p>Company records: ${total}</p>
      <p>Pending approvals: ${pending}</p>
      <p>Approved companies: ${approved}</p>
      <p>Rejected companies: ${rejected}</p>
      <p>Registered user records: ${users.length}</p>
      <hr>
      <strong>Recent activities</strong>
      ${
        recentLogs.length
          ? recentLogs.map(item => `
              <p>
                ${escapeHTML(item.action || "Activity")}
                — ${escapeHTML(item.targetName || item.targetId || "")}
              </p>
            `).join("")
          : "<p>No activities recorded yet.</p>"
      }
    `;
  }
}

// =====================================================
// COMPANY TABLE
// =====================================================

function renderCompanies() {
  const tbody = $("allCompanies");
  if (!tbody) return;

  if (!companies.length) {
    showTableMessage(tbody, 5, "No companies found.");
    return;
  }

  tbody.innerHTML = companies.map(item => {
    const status = companyStatus(item);

    let action = "";

    if (status === "approved") {
      action = `
        <button class="table-action danger"
          data-action="suspend-company"
          data-id="${escapeHTML(item.id)}">
          Suspend
        </button>`;
    } else if (status === "suspended") {
      action = `
        <button class="table-action success"
          data-action="activate-company"
          data-id="${escapeHTML(item.id)}">
          Activate
        </button>`;
    } else {
      action = `
        <button class="table-action"
          data-action="view-company"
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
// COMPANY APPROVALS
// =====================================================

function renderApprovals() {
  const tbody = $("approvalCompanies");
  if (!tbody) return;

  const pending = companies.filter(
    item => companyStatus(item) === "pending"
  );

  if (!pending.length) {
    showTableMessage(tbody, 5, "No pending approvals.");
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
          data-action="approve-company"
          data-id="${escapeHTML(item.id)}">
          Approve
        </button>

        <button class="table-action danger"
          data-action="reject-company"
          data-id="${escapeHTML(item.id)}">
          Reject
        </button>
      </td>
    </tr>
  `).join("");
}

// =====================================================
// USER MANAGEMENT
// =====================================================

function renderUsers() {
  const tbody = $("allUsers");
  if (!tbody) return;

  if (!users.length) {
    showTableMessage(tbody, 4, "No user records found.");
    return;
  }

  const searchInput =
    $("userSearch") ||
    $("userSearchInput");

  const search = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  const filtered = users.filter(item => {
    const searchable = [
      item.id,
      item.companyId,
      item.companyName,
      item.role,
      item.status
    ].join(" ").toLowerCase();

    return searchable.includes(search);
  });

  if (!filtered.length) {
    showTableMessage(tbody, 4, "No matching users found.");
    return;
  }

  tbody.innerHTML = filtered.map(item => {
    const status = userStatus(item);

    const action = status === "suspended"
      ? `
        <button class="table-action success"
          data-action="activate-user"
          data-id="${escapeHTML(item.id)}">
          Activate
        </button>`
      : `
        <button class="table-action danger"
          data-action="suspend-user"
          data-id="${escapeHTML(item.id)}">
          Suspend
        </button>`;

    return `
      <tr>
        <td>${escapeHTML(item.id)}</td>
        <td>${escapeHTML(item.companyName || item.companyId || "Not provided")}</td>
        <td>${escapeHTML(item.role || "Not assigned")}</td>
        <td>
          ${statusBadge(status)}
          ${action}
        </td>
      </tr>
    `;
  }).join("");
}

// =====================================================
// ACTIVITY LOG TABLE
// =====================================================

function renderActivities() {
  const tbody =
    $("allActivities") ||
    $("activityLogsTable") ||
    $("activityTable");

  if (!tbody) return;

  if (!activities.length) {
    showTableMessage(tbody, 5, "No activity logs found.");
    return;
  }

  tbody.innerHTML = activities.map(item => `
    <tr>
      <td>${escapeHTML(item.action || "Activity")}</td>
      <td>${escapeHTML(item.targetType || "—")}</td>
      <td>${escapeHTML(item.targetName || item.targetId || "—")}</td>
      <td>${escapeHTML(item.adminEmail || item.adminUid || "—")}</td>
      <td>${escapeHTML(formatDate(item.createdAt))}</td>
    </tr>
  `).join("");
}

// =====================================================
// COMPANY STATUS ACTION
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

  const changes = {
    status: newStatus,
    updatedAt: serverTimestamp()
  };

  if (newStatus === "approved") {
    changes.approvedAt = serverTimestamp();
  }

  if (newStatus === "rejected") {
    changes.rejectedAt = serverTimestamp();
  }

  if (newStatus === "suspended") {
    changes.suspendedAt = serverTimestamp();
  }

  try {
    await updateDoc(
      doc(db, "companies", companyId),
      changes
    );

    await logActivity(
      `Company ${newStatus}`,
      "company",
      companyId,
      companyName(company)
    );

    alert(`Company status updated to ${newStatus}.`);

    await loadDashboard();

  } catch (error) {
    console.error("Company update error:", error);

    alert(
      "Unable to update company. Check Firestore Rules and document permissions."
    );
  }
}

// =====================================================
// USER STATUS ACTION
// =====================================================

async function changeUserStatus(uid, newStatus) {
  const user = users.find(item => item.id === uid);

  if (!user) {
    alert("User record not found.");
    return;
  }

  const confirmed = confirm(
    `Are you sure you want to ${newStatus} this user?`
  );

  if (!confirmed) return;

  const changes = {
    status: newStatus,
    updatedAt: serverTimestamp()
  };

  if (newStatus === "suspended") {
    changes.suspendedAt = serverTimestamp();
  } else {
    changes.activatedAt = serverTimestamp();
  }

  try {
    await updateDoc(
      doc(db, "users", uid),
      changes
    );

    await logActivity(
      `User ${newStatus}`,
      "user",
      uid,
      user.companyName || user.companyId || uid
    );

    alert(`User ${newStatus} successfully.`);

    await loadDashboard();

  } catch (error) {
    console.error("User status update error:", error);

    alert(
      "Unable to update user status. Check Firestore Rules and user document."
    );
  }
}

// =====================================================
// ACTION HANDLERS
// =====================================================

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (!id) return;

  button.disabled = true;

  try {
    switch (action) {
      case "approve-company":
        await changeCompanyStatus(id, "approved");
        break;

      case "reject-company":
        await changeCompanyStatus(id, "rejected");
        break;

      case "suspend-company":
        await changeCompanyStatus(id, "suspended");
        break;

      case "activate-company":
        await changeCompanyStatus(id, "approved");
        break;

      case "suspend-user":
        await changeUserStatus(id, "suspended");
        break;

      case "activate-user":
        await changeUserStatus(id, "active");
        break;

      case "view-company":
        navigateTo("approvals");
        break;
    }
  } finally {
    button.disabled = false;
  }
});

// =====================================================
// SEARCH
// =====================================================

[
  "userSearch",
  "userSearchInput"
].forEach(id => {
  const input = $(id);

  if (input) {
    input.addEventListener("input", renderUsers);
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

  if ($("pageTitle")) {
    $("pageTitle").textContent = titles[page] || "Dashboard";
  }

  if (page === "activities") {
    loadActivities();
  }
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.page);
  });
});

// =====================================================
// LOGIN
// =====================================================

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("email")?.value.trim() || "";
    const password = $("password")?.value || "";

    if (loginBtn) {
      loginBtn.disabled = true;
      loginBtn.textContent = "Signing in...";
    }

    showMessage("");

    try {
      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

    } catch (error) {
      console.error("Login error:", error);

      showMessage(
        error.code === "auth/invalid-credential"
          ? "Incorrect email or password."
          : error.message
      );

    } finally {
      if (loginBtn) {
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign In";
      }
    }
  });
}

// =====================================================
// AUTH SESSION
// =====================================================

onAuthStateChanged(auth, async user => {
  if (user) {
    await verifySuperAdmin(user);
  } else {
    currentAdmin = null;
    companies = [];
    users = [];
    activities = [];
    showLogin();
  }
});

// =====================================================
// LOGOUT
// =====================================================

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    try {
      await signOut(auth);
      currentAdmin = null;
      showLogin();

    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to sign out. Please try again.");
    }
  });
}
