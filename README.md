# Ecom

React storefront and admin dashboard backed by Express and MySQL. Currency is USD. Orders and payments are local simulations only. No external payment service is connected.

## Local setup

Use Node 24, npm and a local MySQL server with InnoDB. The QA run used Windows, Node 24.21.0 and npm 11.19.0. Install both lockfiles from the repository root.

    npm ci
    npm --prefix backend ci

Create backend/.env from backend/.env.example only if it does not exist. Keep the actual file out of Git. Set DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD for a local database. The existing local schema is ecom. Never apply the fresh-install scripts over an existing installation. Follow [database setup and recovery](DATABASE.md). Ensure backend/uploads/products and backend/uploads/brands exist and are writable by the server.

Set NODE_ENV to development, PORT to 5000 and FRONTEND_ORIGINS to the exact local browser origins, comma separated. Keep ENABLE_TEST_ORDERS and ENABLE_TEST_PAYMENTS false unless deliberately exercising [local mock payments](PAYMENTS.md). PAYMENT_PROVIDER, PAYMENT_MODE and PAYMENT_CURRENCY support mock, test and USD respectively.

The frontend uses localhost port 5000 in development and /api in a production build. Optional public build overrides are VITE_API_URL and VITE_PRODUCTS_API_URL. The latter overrides only the product list. Never include secrets in Vite variables. Use the same hostname for both local services.

Run these in separate terminals from the root.

    npm --prefix backend run dev
    npm run dev

Open [the storefront](https://ecom-psi-lovat.vercel.app). The API binds to IPv4 loopback. Visit [liveness](http://localhost:5000/health/live) and [database readiness](http://localhost:5000/health/ready) for status. Node watch restarts the development backend on code changes.

For a new installation with no administrator, run `npm run create-admin` once from an interactive terminal. Enter the requested identity and hidden password at the prompts. Never pass passwords on a command line. Sign in at /admin/login to use /admin/dashboard. Customer registration never grants administrator access.

## Operational references

- [Security model](SECURITY.md)
- [Regression testing](TESTING.md)
- [Order reporting](REPORTING.md)
- [Mock payment architecture](PAYMENTS.md)
- [Release gates](DEPLOYMENT_CHECKLIST.md)
- [Step 31 evidence and limitations](STEP31.md)

This repository has not been deployed as part of Step 31.
