const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const {randomUUID} = require("crypto");

initializeApp();
const db = getFirestore();

exports.createCompany = onCall({region: "us-central1"}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Please sign in first.");
  }

  const uid = request.auth.uid;
  const name = String(request.data?.name || "").trim();
  const businessType = String(request.data?.businessType || "Other").trim();
  const phone = String(request.data?.phone || "").trim();
  const address = String(request.data?.address || "").trim();

  if (!name || name.length > 80) {
    throw new HttpsError("invalid-argument", "Company name is required (max 80 characters).");
  }
  if (phone.length > 25 || address.length > 160 || businessType.length > 40) {
    throw new HttpsError("invalid-argument", "One or more fields are too long.");
  }

  const companyRef = db.collection("companies").doc();
  const memberRef = companyRef.collection("members").doc(uid);
  const userCompanyRef = db.collection("users").doc(uid)
    .collection("companies").doc(companyRef.id);

  const batch = db.batch();
  batch.set(companyRef, {
    name,
    businessType,
    phone,
    address,
    ownerUid: uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  });
  batch.set(memberRef, {
    uid,
    role: "admin",
    status: "active",
    joinedAt: FieldValue.serverTimestamp()
  });
  batch.set(userCompanyRef, {
    companyName: name,
    role: "admin",
    companyId: companyRef.id,
    createdAt: FieldValue.serverTimestamp()
  });

  await batch.commit();
  return {companyId: companyRef.id, name};
});
