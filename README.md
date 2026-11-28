# Stockwise — Inventory Management System

A React + Express + MongoDB inventory workspace with authenticated admin access, product catalog management, stock receipts/issues/adjustments, reorder alerts, dashboard KPIs, movement history and CSV export.

## Requirements
- Node.js 18+ and npm
- MongoDB local instance or MongoDB Atlas

## Configure and run
1. Backend: `cd Backend_Inventory_Management`, copy `.env.example` to `.env`, set `MONGO_URI` and a strong `JWT_SECRET`, then run `npm install` and `npm run dev`.
2. Frontend: `cd Frontend_Inventory_Managment`, copy `.env.example` to `.env`, run `npm install` and `npm start`.
3. Open `http://localhost:3000`. API health check: `http://localhost:4000/api/health`.
4. Create an admin account once: fill `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the backend `.env`, then run `npm run create-admin`. The password must be at least 12 characters. The script creates a bcrypt-hashed `admin` user and will not overwrite an existing account.
5. Sign in at `http://localhost:3000`. Existing users with `userType` `admin` or `manager` can also sign in (case-insensitive); their passwords must already be bcrypt hashes.

## Main features
- Overview KPIs: active products, total units, retail stock value, low-stock and out-of-stock counts.
- Product catalog: create, edit, search, filter and archive products. Product IDs and SKUs are unique.
- Stock control: receive, issue or set exact stock. Negative inventory is rejected; each operation creates an immutable movement record.
- Reorder levels per product, category breakdown, recent activity and CSV export.
- JWT-protected `/api/inventory/*` endpoints and role-gated inventory login.

## Important migration notes
- Existing product documents remain compatible; new fields receive defaults. Existing `quantity`, `price`, `category` and `productId` are retained.
- The original customer storefront, payment and legacy order routes are not mounted in this focused inventory release. This prevents the old unauthenticated endpoints from remaining exposed; those features would need a separate security and workflow upgrade before being reintroduced.
- For production, configure HTTPS, strict CORS, backups, rate limiting, audit retention, secure secrets, and a transactional stock update strategy (MongoDB replica set transactions) before exposing the service publicly.
- Do not commit `.env` files.
