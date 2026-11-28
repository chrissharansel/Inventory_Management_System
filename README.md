# Stockwise — Inventory Management System

A React + Express + MongoDB inventory workspace with public basic-user registration, controlled administrator provisioning, product catalog management, stock receipts/issues/adjustments, reorder alerts, dashboard KPIs, movement history and CSV export.

## Requirements
- Node.js 18+ and npm
- MongoDB local instance or MongoDB Atlas

## Configure and run
1. Backend: `cd Backend_Inventory_Management`, copy `.env.example` to `.env`, set `MONGO_URI` and a strong `JWT_SECRET`, then run `npm install` and `npm run dev`.
2. Frontend: `cd Frontend_Inventory_Managment`, copy `.env.example` to `.env`, run `npm install` and `npm start`.
3. Open `http://localhost:3000`. API health check: `http://localhost:4000/api/health`.
4. Open the Sign in page and select **Create an account**. Public registration asks only for name, email and password. The server always assigns `userType: "user"`; it ignores any role supplied by a client. Passwords are bcrypt-hashed and duplicate email addresses are rejected.
5. Configure `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the backend environment (Render → Backend Service → Environment). On backend startup, Stockwise automatically creates the admin account if it does not exist. The password must be at least 12 characters. Existing accounts are never promoted or overwritten; if the configured admin email belongs to a normal user, startup stops with a clear error. `npm run create-admin` is also available for a one-time manual bootstrap.
6. Public registration creates only `user` accounts. The registration form contains no role selector, and the API ignores any role sent by a client. The administrator is provisioned only from backend environment variables. Both user and admin accounts can sign in; role-based administrative controls should be applied to any future privileged-only features.

## Main features
- Overview KPIs: active products, total units, retail stock value, low-stock and out-of-stock counts.
- Product catalog: create, edit, search, filter and archive products. Product IDs and SKUs are unique.
- Stock control: receive, issue or set exact stock. Negative inventory is rejected; each operation creates an immutable movement record.
- Reorder levels per product, category breakdown, recent activity and CSV export.
- JWT-protected `/api/inventory/*` endpoints; `/api/auth/register` creates basic users only and `/api/auth/login` authenticates registered users.

## Important migration notes
- Existing product documents remain compatible; new fields receive defaults. Existing `quantity`, `price`, `category` and `productId` are retained.
- The original customer storefront, payment and legacy order routes are not mounted in this focused inventory release. This prevents the old unauthenticated endpoints from remaining exposed; those features would need a separate security and workflow upgrade before being reintroduced.
- For production, configure HTTPS, strict CORS, backups, rate limiting, audit retention, secure secrets, and a transactional stock update strategy (MongoDB replica set transactions) before exposing the service publicly.
- Do not commit `.env` files.
