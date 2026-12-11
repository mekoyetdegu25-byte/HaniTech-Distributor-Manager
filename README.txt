# HaniTech Distributor Manager — starter package

## Included
- `public/index.html`: mobile-friendly login/register, company selection, create-company UI, and starter dashboard.
- `firestore.rules`: rules matching the agreed company-scoped collections.
- `functions/index.js`: secure callable Cloud Function that creates a company and assigns its creator the admin role using Firebase Admin SDK.
- `firebase.json`, `functions/package.json`.

## Important status
This is a deployable starter project, not a fully deployed live app. Company creation will work only after the callable Cloud Function is deployed to the Firebase project. The browser app must be hosted on HTTPS (Firebase Hosting is recommended). The dashboard cards are UI placeholders; Products, Customers, Orders, Payments, Credits, Delivery, Reports, and role-based permissions still need their feature implementations.

## Deploy requirements
- Firebase project: `hanitech-distributor-manager`
- Firebase CLI and Node.js 20
- Cloud Functions deployment may require the Firebase Blaze billing plan. Check current pricing and enable billing only if you accept possible charges.
- Do not put service-account private keys in this folder or in browser code.

## Suggested deployment (computer or Cloud Shell)
1. Extract this ZIP.
2. In the project root, run `firebase login`.
3. Run `firebase use hanitech-distributor-manager`.
4. Run `npm install --prefix functions`.
5. Run `firebase deploy --only firestore:rules,functions`.
6. Host `public/index.html` using Firebase Hosting or another HTTPS host.

## Firestore collections
Top-level: `users`, `companies`.
Company-scoped subcollections:
`companies/{companyId}/members`,
`products`, `customers`, `suppliers`, `orders`, `purchases`,
`deliveries`, `payments`, `customerCredits`, `supplierCredits`,
`commissions`.

Membership index:
`users/{uid}/companies/{companyId}`.

## Notes
- The rules intentionally block client-side creation of companies and membership documents. Only the trusted Admin SDK function can create them.
- The generic company collection rule currently allows any authenticated company member to read/write documents in direct company subcollections. Before adding staff accounts or production use, implement role-specific authorization and field validation for each collection.
- The app uses Firebase modular Web SDK 11.6.1 and the Firebase project config supplied by the project owner.
