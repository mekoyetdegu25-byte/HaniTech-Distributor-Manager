
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getAuth} = require("firebase-admin/auth");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();
const auth = getAuth();

// Only this UID can become HaniTech Super Admin.
const SUPER_ADMIN_UID = "JZN51WjpQsRURS2lHv4KcPKYAw92";

// One-time Super Admin setup.
exports.bootstrapSuperAdmin = onCall(
  {region: "us-central1"},
  async (request) => {
    if (!request.auth ||
        request.auth.uid !== SUPER_ADMIN_UID) {
      throw new HttpsError(
        "permission-denied",
        "Not authorized."
      );
    }

    const user = await auth.getUser(SUPER_ADMIN_UID);

    await auth.setCustomUserClaims(SUPER_ADMIN_UID, {
      ...(user.customClaims || {}),
      superAdmin: true
    });

    return {success: true};
  }
);

// Company registration: pending until payment is approved.
exports.createCompany = onCall(
  {region: "us-central1"},
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in first."
      );
    }

    const uid = request.auth.uid;
    const name = String(request.data?.name || "").trim();
    const businessType = String(
      request.data?.businessType || "Other"
    ).trim();
    const phone = String(request.data?.phone || "").trim();
    const address = String(request.data?.address || "").trim();

    if (!name || name.length > 80) {
      throw new HttpsError(
        "invalid-argument",
        "Company name is required (max 80 characters)."
      );
    }

    if (
      phone.length > 25 ||
      address.length > 160 ||
      businessType.length > 40
    ) {
      throw new HttpsError(
        "invalid-argument",
        "One or more fields are too long."
      );
    }

    const companyRef = db.collection("companies").doc();
    const uidRef = db.collection("users").doc(uid);
    const memberRef = companyRef.collection("members").doc(uid);
    const userCompanyRef = uidRef
      .collection("companies")
      .doc(companyRef.id);

    const batch = db.batch();

    batch.set(companyRef, {
      name,
      businessType,
      phone,
      address,
      ownerUid: uid,
      subscriptionStatus: "pending",
      paymentStatus: "unpaid",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });

    batch.set(memberRef, {
      uid,
      role: "admin",
      status: "pending",
      joinedAt: FieldValue.serverTimestamp()
    });

    batch.set(userCompanyRef, {
      companyName: name,
      role: "admin",
      companyId: companyRef.id,
      status: "pending",
      createdAt: FieldValue.serverTimestamp()
    });

    await batch.commit();

    return {
      companyId: companyRef.id,
      name,
      status: "pending"
    };
  }
);
