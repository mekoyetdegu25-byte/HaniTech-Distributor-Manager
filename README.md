# HY Distributor Manager

Responsive, bilingual (English / አማርኛ) distributor, inventory, credit and financial management web application built with Vanilla JavaScript, Tailwind CSS and Firebase, with LocalStorage Demo Mode.

## Design

The interface follows the supplied HY logo and reference mockup:
- Gold / yellow accents, silver surfaces, graphite sidebar and white workspace.
- Full-screen split-panel login page on desktop and a compact mobile login layout.
- Dark desktop navigation, responsive tablet navigation and fixed mobile bottom navigation.
- Dashboard with live business KPIs, six-month dispatch sales visualization, stock alerts, quick actions, recent activity and dispatch table.
- The supplied HY logo is included as `hy-logo.png`.

## Existing application features

- Dashboard: sales, estimated gross profit (Admin only), available stock, unpaid credit, active distributors and recent dispatches.
- Suppliers & Stock-In: supplier directory, stock entries, supplier payables and supplier payments.
- Warehouse Stock: SKUs, cost and selling prices, stock quantities and low-stock alerts.
- Distributors: territories, credit limits, credit usage and account statements.
- Stock & Dispatch: multi-item dispatch, stock deduction, credit limit enforcement, delivery status, filters, CSV export and printable invoices.
- Sales Returns: returned goods, stock restoration and distributor balance adjustment.
- Credit & Receivables: aging, distributor search, zone filters, follow-up notes and FIFO payment application.
- Payments & Collections: Cash, Telebirr and Bank Transfer records.
- Reports & Analytics: date filters, profit summaries, payment breakdowns, product and distributor reports and CSV exports.
- Settings & Backup: company profile, custom logo, currency, receipt footer, thresholds, credit terms, Admin PIN, JSON backup and Firebase configuration.

## Setup

1. Extract the ZIP file.
2. Open the `hy-distributor-manager` folder using a local web server (for example VS Code Live Server or `npx serve .`).
3. Open `index.html` in the browser.
4. To enable Firebase cloud sync, enter your Firebase Web App configuration in the app Settings tab or update `firebase-config.js`.
5. Configure Firebase Authentication (Email/Password) and deploy the Firestore rules appropriate for your production security model.

## Important

- `app.js` and the existing business workflows have been retained; the application shell, styling and dashboard presentation have been redesigned.
- `firebase-config.js` still contains placeholder values. Replace them with your own Firebase project configuration before using cloud authentication.
- The included Firestore rules are the original project rules. Review and tighten them for production; authenticated-only access is not a substitute for company-level authorization.
- The dashboard chart is calculated from dispatch records in the selected six-month window; it is not sample chart data.
