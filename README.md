# Récolia — Full-stack marketplace

React storefront + isolated admin UI, Express API, PostgreSQL, cookie-based admin authentication, Docker Compose, GitHub Actions CI and GHCR Docker CD.

## Architecture
- `client/`: React/Vite customer storefront and admin interface at `/admin`. This is a UI boundary only; all authorization is enforced by the API.
- `server/`: Express API. Public endpoints expose the active catalogue and order creation. Every `/api/admin/*` route requires an authenticated admin role.
- PostgreSQL: admin accounts, products, stock, orders and order items. Checkout uses a transaction and row locks to prevent stock overselling.
- WhatsApp: optional WhatsApp Web.js integration for admin order/change alerts and customer confirmation/status messages only when the customer explicitly opts in.
- Docker: Nginx frontend, Express/Chromium API, PostgreSQL, persistent database and WhatsApp session volumes.

## Local development
Requirements: Node.js 22+, npm, Docker Desktop.

1. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`).
2. Set unique values for `POSTGRES_PASSWORD`, `JWT_SECRET` (32+ random characters), `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Install packages: `npm install`.
4. Start PostgreSQL: `docker compose up -d db`.
5. For local API, set `DATABASE_URL=postgresql://recolia:<password>@localhost:5432/recolia`; run `npm run dev`. In another terminal run `npm run dev -w client`.

## Run the full stack with Docker
```bash
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD, JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
docker compose up --build -d
```
Open http://localhost:8080 and http://localhost:8080/admin. The admin account is bootstrapped on first API startup if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured. The seed uses `ON CONFLICT DO NOTHING`; changing the environment password later does not reset an existing account.

## WhatsApp setup
1. Use a dedicated Récolia operations WhatsApp account/number.
2. Set `WHATSAPP_ENABLED=true`, `WHATSAPP_ADMIN_NUMBER=212...` (international digits without plus).
3. Run `docker compose up -d --build api` and inspect `docker compose logs -f api` for the QR.
4. Pair the account using WhatsApp → Linked devices. The Docker `whatsapp_session` volume persists the session.
5. Customer messages require both `WHATSAPP_NOTIFY_CUSTOMERS=true` and explicit consent at checkout. Admin alerts contain the order reference, total, customer name and city, not the full delivery address.

**Important:** WhatsApp Web.js automates WhatsApp Web in a browser and is unofficial. It can break when WhatsApp changes its web client and may expose the account to service restrictions. For a real business, prefer the official WhatsApp Business Platform/Cloud API. Do not use bulk or unsolicited messaging. Keep the session volume private like a password.

## Security model
- Customer endpoints do not expose order records or admin account data. Admin APIs enforce authentication and role checks server-side.
- Admin passwords are hashed with bcrypt. Sessions use signed JWTs in HttpOnly cookies. Login is rate-limited; Helmet and credentialed CORS are enabled.
- In production set `CLIENT_ORIGIN` to the exact HTTPS origin and `COOKIE_SECURE=true`. Do not use wildcard CORS.
- Keep `.env` out of Git. Store deployment secrets in the hosting platform/GitHub Actions secrets; rotate any exposed secrets.
- Before public launch add MFA, admin password reset/user provisioning, CSRF protection, audit logs, backup/restore tests, and a privacy/retention policy. Customer addresses and phone numbers are personal data.
- WhatsApp notifications are best-effort: order creation succeeds even if WhatsApp is offline.

## CI / CD
- CI runs npm install, React production build, server syntax checks/tests and Docker Compose validation.
- Docker CD builds and pushes separate API and web images to GHCR on pushes to `main`, version tags, or manual dispatch.
- This pipeline builds/publishes Docker images; it does not deploy to a production host. Configure a separate deployment job after selecting a hosting provider.

## API
Public: `GET /api/health`, `GET /api/products`, `POST /api/orders`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.

Admin: `GET /api/admin/stats`, `GET /api/admin/orders`, `GET /api/admin/products`, `POST /api/admin/products`, `PATCH /api/admin/products/:id`, `PATCH /api/admin/orders/:id/status`.

## MVP scope / remaining work
Online payment, carrier integration, product image uploads, full product CRUD UI, order detail drawer, audit history, admin user management/MFA, background WhatsApp queue/retry, versioned DB migrations and deployment to a production host remain future work. Delivery price is currently a demo value (15 MAD); verify actual business pricing before launch.
