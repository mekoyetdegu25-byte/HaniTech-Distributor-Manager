// HaniTech Firebase setup. Keep your existing Firebase project configuration.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDQe35VGSOVhbvsSxHOFBXy7OZ1-w-Vr8Q",
  authDomain: "hanitech-distributor-manager.firebaseapp.com",
  projectId: "hanitech-distributor-manager",
  storageBucket: "hanitech-distributor-manager.firebasestorage.app",
  messagingSenderId: "910462085192",
  appId: "1:910462085192:web:bc4c8a72455de1c94ed07d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
