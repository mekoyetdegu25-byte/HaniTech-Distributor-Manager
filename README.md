# HY Distributor Manager

A lightweight bilingual (**English / አማርኛ**) Distributor, Inventory, Credit, and Financial Management web application built with Vanilla JS, Tailwind CSS, and Firebase (with automatic LocalStorage Demo Mode).

## Features Included
- **Dashboard:** Live KPIs for Total Sales, Estimated Gross Profit (Admin only), Available Stock, Unpaid Credit, and Recent Dispatches.
- **Suppliers & Stock-In:** Manage suppliers, record stock-in deliveries, track supplier payables, record supplier payments, and view supplier account statements.
- **Warehouse Stock:** Track SKUs, cost prices (Admin only), selling prices, and low-stock threshold alerts.
- **Distributors:** Manage distributor territories, credit limits, credit usage meters, and full statements of account.
- **Stock & Dispatch:** Multi-item dispatch builder with automatic stock deduction, credit limit enforcement, status tracking (`Pending` / `In Transit` / `Delivered`), search/date filters, CSV export, and printable PDF invoices.
- **Sales Returns:** Record returned goods, restore stock, and automatically credit distributor balances.
- **Credit & Receivables:** Track credit aging (`Overdue`, `Due Soon`, `Active`), search by distributor/phone, filter by zone or aging status, record follow-up notes & next promise dates, and apply payments oldest-first (FIFO).
- **Payments & Collections:** Record payments from distributors and payments made to suppliers across Cash, Telebirr, and Bank Transfer.
- **Reports & Analytics:** Quick date presets (`Today`, `This Week`, `This Month`, `All Time`), custom date ranges, Gross & Net Profit (after returns), Payment Method breakdown, Returns & Supplier Payables summary, Product Sales & Profit breakdown, Distributor rankings, and multi-type CSV exports.
- **Settings & Backup:** Configure company profile, custom logo, currency, receipt footer note, low-stock threshold, credit terms, Admin PIN protection for role switching, full JSON backup export/import, and live Firebase configuration.

## Setup
1. Open `index.html` using a local web server (e.g. VS Code Live Server or `npx serve .`).
2. To connect live cloud sync, paste your Firebase Web App JSON config inside the **Settings** tab or update `firebase-config.js`.
