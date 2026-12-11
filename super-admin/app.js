
import { firebaseConfig } from "../firebase-config.js";

import { initializeApp }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Elements
const loginForm = document.getElementById("loginForm");
const loginPanel = document.getElementById("loginPanel");
const dashboardPanel = document.getElementById("dashboardPanel");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const adminEmail = document.getElementById("adminEmail");

function showMessage(text, type = "error") {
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
  adminEmail.textContent = user.email || "";
}

// Verify Super Admin from Firestore

async function verifySuperAdmin(user) {
  try {
    console.log("AUTH UID:", user.uid);
    console.log("AUTH EMAIL:", user.email);
    console.log("FIREBASE PROJECT:", firebaseConfig.projectId);

    const adminRef = doc(db, "admins", user.uid);
    const adminSnap = await getDoc(adminRef);

    console.log("ADMIN DOCUMENT EXISTS:", adminSnap.exists());

    if (!adminSnap.exists()) {
      console.error(
        "Admin document not found:",
        `admins/${user.uid}`
      );

      await signOut(auth);
      showLogin();
      showMessage("Admin document not found. Check UID.");
      return;
    }

    const adminData = adminSnap.data();

    console.log("ADMIN DATA:", adminData);

    if (
      adminData.active !== true ||
      adminData.role !== "superadmin"
    ) {
      await signOut(auth);
      showLogin();
      showMessage("Admin role or status is incorrect.");
      return;
    }

    showDashboard(user);

  } catch (error) {
    console.error("Admin verification error:", error);

    await signOut(auth);
    showLogin();
    showMessage("Unable to verify administrator access.");
  }
}


// Login
loginForm.addEventListener("submit", async (event) => {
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

// Check existing login session
onAuthStateChanged(auth, async (user) => {
  if (user) {
    loginPanel.hidden = true;
    dashboardPanel.hidden = false;
    await verifySuperAdmin(user);
  } else {
    showLogin();
  }
});

// Logout
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showLogin();
  } catch (error) {
    console.error("Logout error:", error);
    alert("Unable to sign out. Please try again.");
  }
});
