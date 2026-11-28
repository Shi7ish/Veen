# VEEN Store

VEEN is a full-stack apparel storefront with a customer-facing shop, an admin
dashboard, and an Express API backed by MongoDB.

## What the application includes

- Product catalog with sizes, colors, availability, and search/filtering.
- Plain add-to-cart and custom-design requests with reference image uploads.
- Customer accounts, order history, and design-preview approval.
- Group orders with shareable size sheets.
- Admin tools for products, catalog imports, order/design management, and store
  settings.
- Optional Razorpay and Stripe payment integrations.

## Project layout

| Directory | Application | Production output |
| --- | --- | --- |
| `client/` | Customer storefront (React + Vite) | `client/dist/` |
| `admin/` | Admin dashboard (React + Vite) | `admin/dist/` |
| `server/` | Express API and MongoDB models | Node.js service |

There is no root-level package manifest. Install and run each application from
its own directory. Each directory has a `package-lock.json`.

## Prerequisites

- Node.js and npm versions supported by the installed project dependencies.
- A MongoDB database and connection string.
- Cloudinary credentials for customer reference-image uploads.
- Admin credentials configured as environment variables.
- Payment-provider credentials only if enabling online payments.

## Local development

Create `server/.env`:

```dotenv
PORT=4000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>
JWT_SECRET_KEY=<long-random-secret>
ADMIN_EMAIL=<admin-email>
ADMIN_PASSWORD=<strong-admin-password>

CLOUDINARY_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_SECRET_KEY=<api-secret>

# Optional payment providers
RAZORPAY_KEY_ID=
RAZORPAY_SECRET_KEY=
STRIPE_SECRET_KEY=

# Manufacturing order emails
MANUFACTURING_EMAIL=<manufacturer-email>
SMTP_HOST=<smtp-host>
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<smtp-username>
SMTP_PASS=<smtp-password>
SMTP_FROM=<sender-email>
```

The server connects to the `e-commerce` database under `MONGODB_URI`.
Manufacturing emails are sent after payment is confirmed (or immediately for
Cash on Delivery). Customized orders are held until the customer approves the
design; group orders are sent after the advance is paid and the design is
approved. Failed email attempts are logged and marked on the order.
The admin Orders page shows delivery status and provides a retry action for
failed manufacturing emails.

Create `client/.env` and `admin/.env`:

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

If using Razorpay, also set the public Razorpay key ID in `client/.env`:

```dotenv
VITE_RAZORPAY_KEY_ID=<razorpay-key-id>
```

Run each command in its own terminal:

```powershell
cd server
npm ci
npm run server
```

```powershell
cd client
npm ci
npm run dev
```

```powershell
cd admin
npm ci
npm run dev
```

Open the URLs printed by Vite. The API listens on port `4000` by default.
Customer accounts can be registered through the storefront; the admin dashboard
uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

### Catalog data

When the database has no products, the server attempts to seed its built-in
sample catalog. To load the current VEEN catalog, sign in to the admin
dashboard, open **Import**, and import `admin/veen-catalogue-import.json` with
replacement enabled. Back up existing catalog data before replacing it.

## Build and start

Build each web app independently:

```powershell
cd client
npm ci
npm run build
```

```powershell
cd admin
npm ci
npm run build
```

Each Vite build writes static files to its directory's `dist/` folder. Start the
API from `server/` with:

```powershell
npm ci
npm start
```

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `PORT` | Server | API listen port; defaults to `4000`. |
| `MONGODB_URI` | Server | MongoDB connection string; the application appends `/e-commerce`. |
| `JWT_SECRET_KEY` | Server | Signs customer and admin authentication tokens. Use a strong private value. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Server | Admin dashboard login credentials. |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY` | Server | Cloudinary image storage for custom-design uploads. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_SECRET_KEY` | Server | Optional Razorpay server credentials. |
| `STRIPE_SECRET_KEY` | Server | Optional Stripe server credential. |
| `VITE_BACKEND_URL` | Client and admin | Public base URL of the API, set before building each app. |
| `VITE_RAZORPAY_KEY_ID` | Client | Public Razorpay key ID; never put payment secrets in a `VITE_` variable. |

Keep server secrets in the server's environment, not in frontend files or
`VITE_` variables. Do not commit `.env` files.

## Deployment notes

The customer storefront, admin dashboard, and API are separate deployable
components. Configure the domain and DNS with the hosting provider, and set
`VITE_BACKEND_URL` to the deployed API URL before building both frontends.
Because the frontends use client-side routes, configure the static hosts to
serve `index.html` for SPA routes. Keep the `client/public/veen-catalogue/`
assets in the storefront deployment.

Before exposing this application publicly:

1. **Protect catalog import endpoints.** The current import router registers
   import, clear, reset, and stock-sync routes without admin-auth middleware.
   Add and verify authorization before public deployment.
2. Restrict the API's current permissive CORS configuration to the deployed
   storefront and admin origins.
3. Use HTTPS, strong unique secrets, production payment credentials, and
   backups for the MongoDB database.
4. Configure the server deployment to include the static product assets it
   serves from `client/src/assets/`, or move those assets to an appropriate
   hosted location.
5. Test customer registration/login, product listing, plain and custom carts,
   image uploads, checkout, admin operations, and payment callbacks against
   the production URLs.

The API responds with `API is working` at `/`. No root-level deployment
configuration or container setup is currently provided; deploy and configure
each component with your hosting provider.
