# GadgetHub – Everything Tech. One Hub.

A full-stack MERN electronics store for Pakistan (PKR · Easypaisa · Cash on Delivery).
**React + Vite + Tailwind** · **Node + Express** · **MongoDB Atlas (Mongoose)** · **Cloudinary** · JWT in HTTP-only cookies.

Owner: Uzair · 03466520321 · uzairf89@gmail.com

---
## 1. Features
**Customer site:** home, shop (search / filters / sorting / pagination), categories, product details with gallery, specs, verified reviews and related items, guest cart (merged on login) and DB cart, wishlist, checkout with COD or manual Easypaisa, order tracking, profile and password change, contact form + FAQ, about page.

**Admin panel (`/admin/login`):** dashboard (live stats, recent orders, low-stock alerts), products CRUD with Cloudinary multi-image upload, categories, **discount engine**, orders, Easypaisa payment verification, customers + contact messages, inventory, review moderation, analytics charts, store settings.

### Discount rules (calculated on the server only)
Only **one** discount applies to a product, never stacked. Priority:
1. Active **selected-products** campaign → 2. Active **global** discount → 3. **Individual** product discount → 4. none.
Campaigns have start/expiry dates; expired or future campaigns are ignored automatically. Cart, checkout and orders always re-price from the database. Order items store an immutable snapshot (name, price, discount, qty).

### Payments
* **COD** – payment status *Pending*; becomes *Paid* automatically when the admin marks the order *Delivered*.
* **Easypaisa** – manual verification. Customer sends the exact amount, enters the transaction ID and uploads a screenshot (Cloudinary). Status = *Awaiting Verification*. Admin opens Payments → views the screenshot → Approve / Reject (with reason). Rejected payments can be re-submitted by the customer. An Easypaisa order cannot be processed/shipped until payment is *Paid*. Nothing is auto-marked as paid. There is **no** Easypaisa API integration; the payment layer is isolated in `orderService` / `adminController.updatePayment` so a real gateway can be added later.

### Stock safety
Stock is reserved with atomic conditional updates (`stock >= qty`), rolled back if order creation fails, and restored exactly once on cancellation.

---
## 2. Run locally
Prerequisites: Node 18+, a MongoDB Atlas connection string (or local MongoDB), a Cloudinary account (free).

```bash
# Backend
cd backend
cp .env.example .env        # fill in every value (see section 3)
npm install
npm run seed:admin          # creates the single owner admin from ADMIN_* in .env
npm run seed                # 12 categories + 40 demo products (safe to re-run)
npm run dev                 # http://localhost:5000/api/health

# Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```
Admin: http://localhost:5173/admin/login (email/password = your `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

### Seed commands
| Command | What it does |
|---|---|
| `npm run seed:admin` | Creates the owner admin once. Never overwrites a password, never promotes a customer. |
| `npm run seed` | Adds missing demo categories/products. Idempotent. Creates a **disabled** demo global discount (10%). |
| `npm run seed:reset` | After you type `RESET`, deletes only **demo** (`isDemo`) products/categories/campaigns (+ their reviews, cart/wishlist entries) and re-seeds. Never touches users, admin or orders. |

Demo products have **no photos** by design (no unverified third-party image links). The shop shows a category-specific illustration until you upload real photos in *Admin → Products → Edit*. Demo prices are illustrative, not market prices.

---
## 3. Environment variables
`backend/.env`
| Variable | Meaning |
|---|---|
| `NODE_ENV` | `development` / `production` |
| `PORT` | default 5000 (Render sets it) |
| `CLIENT_URL` | exact frontend origin(s), comma-separated, no trailing slash, e.g. `https://gadgethub.vercel.app` |
| `MONGODB_URI` | Atlas connection string (include the DB name `gadgethub`) |
| `JWT_SECRET` | random string, **min 32 chars** (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `JWT_EXPIRES_IN`, `COOKIE_EXPIRES_DAYS` | "remember me" lifetime (default 7d) |
| `ADMIN_NAME/EMAIL/PASSWORD` | used only by `seed:admin` (password ≥ 10 chars) |
| `CLOUDINARY_*` | cloud name, API key, API secret |

`frontend/.env`: `VITE_API_URL=/api` (keep as is).
Never commit `.env`. Rotate any secret you ever pasted into chat or git.

---
## 4. Deployment (Vercel + Render + Atlas + Cloudinary)
1. **MongoDB Atlas** – create an account → *Create* a free **M0** cluster.
2. **Database user** – *Database Access → Add user* (username + strong password, "Read and write to any database").
3. **Network access** – *Network Access → Add IP* → `0.0.0.0/0` (Render free instances have no fixed IP; the DB user password is your protection).
4. **Connection string** – *Connect → Drivers* → copy `mongodb+srv://…`, replace `<password>`, add `/gadgethub` before `?`.
5. **Cloudinary** – sign up, open *Dashboard*, copy Cloud name, API key, API secret.
6. **Push to GitHub** – `git init && git add . && git commit -m "GadgetHub" ` and push to a new repo (`.gitignore` already excludes secrets).
7. **Render (backend)** – *New → Web Service* → connect the repo → Root directory `backend`, Build `npm install`, Start `npm start`, Health check `/api/health`. Add env vars from section 3 with `NODE_ENV=production`. Set `CLIENT_URL` after step 8 (you may use a temporary value and edit it). Deploy; note the URL, e.g. `https://gadgethub-api.onrender.com`. (`render.yaml` is provided as an optional blueprint.)
8. **Vercel (frontend)** – *Add New → Project* → import the repo → Root directory `frontend`, framework Vite. **Before deploying**, edit `frontend/vercel.json` and replace `YOUR-RENDER-SERVICE` with your real Render hostname (commit + push). Deploy. Note the URL, e.g. `https://gadgethub.vercel.app`.
9. **API URL** – nothing else to set: `VITE_API_URL=/api` and Vercel proxies `/api/*` to Render.
10. **CORS** – on Render set `CLIENT_URL=https://gadgethub.vercel.app` (your exact Vercel URL; add a custom domain too, comma-separated) and redeploy.
11. **Production cookies** – already handled: in production cookies are `HttpOnly; Secure; SameSite=None`. Because Vercel proxies `/api`, the browser sees one domain, so logins also work in Safari/Brave.
12. **Create the admin** – Render → *Shell* (or locally with the production `MONGODB_URI` in `.env`): `npm run seed:admin`. Optionally `npm run seed` for demo products.
13. **Test login** – open `https://<vercel-url>/admin/login`.
14. **Test product creation** – Admin → Add Product.
15. **Test image upload** – attach photos in the product form (needs working Cloudinary keys).
16. **Test discounts** – Admin → Discounts: enable the global discount, check a product page; create a selected-products campaign and confirm it overrides.
17. **Test cart & checkout** – register a customer, add to cart, place a COD order.
18. **Test orders & payments** – place an Easypaisa order with a screenshot, then Admin → Payments → verify; move the order through Confirmed → Delivered; then review the product as the customer.

### Hosting limitations to know
* Render **free** web services sleep after ~15 min idle; the first request can take 30–60 s. Use a paid plan (or an uptime pinger) for a live demo day.
* Render's disk is ephemeral, which is why all images go to **Cloudinary** (never local disk). Cloudinary/Atlas free tiers have storage/bandwidth caps.
* Atlas M0 has no backups; export data before important demos.
* Rate limits are per IP (1500 requests/15 min general, 25/15 min for login/register).

---
## 5. Tests
```bash
cd backend && npm run seed:admin && npm run seed && npm run dev   # terminal 1
cd backend && npm test                                            # terminal 2 – 100 API checks
```
Covers: admin auth, role escalation attempts, product/category CRUD, validation, all discount rules (priority, no stacking, expiry, scheduling), cart merge, server-side pricing, stock/delivery, Easypaisa + COD flows, payment approve/reject/resubmit, cancellation + stock restore, order isolation between customers, reviews (verified only), settings, analytics.
On real MongoDB run with `REAL_MONGO=1 npm test` to also assert exact no-oversell behaviour under concurrency.

## 6. Security summary
bcrypt (cost 12) · JWT in HTTP-only cookies · role read from DB on every request · every `/api/admin/*` route re-checks auth + admin role · no public admin signup · customers cannot set role · server-side pricing, stock and totals · Helmet · CORS allow-list · rate limiting · upload type/size/magic-byte checks · Cloudinary-only screenshot URLs · other customers' orders return 404 · safe error messages (no stack traces in production) · no secrets in the repo.

## 7. Folder structure
```
GadgetHub/
├─ backend/  config · controllers · middleware · models · routes · services · utils · scripts · tests · server.js
├─ frontend/ src/{components,pages,context,hooks,services,routes,utils} · vercel.json
├─ render.yaml  README.md  .gitignore
```
