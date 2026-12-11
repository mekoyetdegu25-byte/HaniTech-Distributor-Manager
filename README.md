# HY Distributor Manager

A lightweight, modern, bilingual (**English / አማርኛ**) distribution management web application designed with a metallic gold & silver theme and powered by **Firebase Firestore**.

## Folder Structure

```text
hy-distributor-manager/
├── index.html          # Main responsive UI (Desktop Sidebar + Mobile Bottom Nav)
├── style.css           # Custom styling (Gold, Silver & Clean Off-White theme)
├── app.js              # Bilingual engine, KPI calculations & Firebase real-time sync
├── firebase-config.js  # Paste your Firebase SDK configuration here
├── firestore.rules     # Firestore database security rules
└── README.md           # Deployment & setup instructions
```

## Setup & GitHub Pages Deployment

1. **Add Your Firebase Keys:**
   Open `firebase-config.js` and replace the placeholder values (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with your actual Firebase Web App configuration from the Firebase Console.
2. **Enable Firestore Database:**
   In your Firebase Console, go to **Build > Firestore Database**, create a database, and apply the rules from `firestore.rules`.
3. **Upload to GitHub:**
   Create a new GitHub repository and upload all files inside this folder (`index.html`, `style.css`, `app.js`, `firebase-config.js`, `firestore.rules`, `README.md`).
4. **Activate GitHub Pages:**
   Go to your repository **Settings > Pages**, select the `main` branch (`/(root)`), and click **Save**. Your live web app URL will be ready within a minute.
