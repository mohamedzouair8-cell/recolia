# Récolia

Récolia is a French-language prototype for a local agricultural marketplace. It contains two connected interfaces:

- **Customer storefront:** browse products, filter/search, add items to a cart, use “Acheter maintenant”, enter delivery details, and confirm an order.
- **Operations dashboard:** see order KPIs, open each order, view customer/contact/delivery information, update its status, manage product availability and stock, adjust estimated delivery fees, and export order data.

## Run locally

No build step or package installation is required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Use the **Espace gestion** navigation item to open the dashboard.

The project is plain HTML, CSS, and JavaScript. It can also be hosted as a static GitHub Pages site.

## Demo data and persistence

The initial catalogue and prices are illustrative. Replace them with verified products, units, prices, availability, delivery areas, and business contact details before showing the prototype as a live offer.

This version stores its data in the browser's `localStorage` under `recolia.demo.v1`. That means:

- A test order appears in the dashboard only in the **same browser profile and device** where it was placed.
- Opening the site in another browser, private window, or device does not share the order.
- Clearing browser data can remove the demonstration data.
- The dashboard is **not password-protected**. It is a prototype screen, not a private production admin panel.
- No online payment, SMS, WhatsApp, email notification, or carrier integration is connected. “Paiement à la livraison” is only the demo payment option.

Do not enter or store real customer personal information in this public prototype.

## Order workflow

1. A customer adds available products to the cart. The UI prevents the cart quantity from exceeding the displayed stock.
2. Checkout records the customer's name, phone, city, delivery address, optional delivery note, products, unit prices, subtotal, configured delivery estimate, total, and order timestamp.
3. On confirmation, the order is added to the local dashboard and the product stock is reduced.
4. The operator can move an order through **Nouvelle → En préparation → Expédiée → Livrée**. Marking an order as **Annulée** restores its reserved quantities. Reopening a cancelled order checks the available stock first.
5. The dashboard can export orders as CSV and the complete local demo state as JSON.

## Before production

A real Récolia operation needs a shared backend and a private admin area. At minimum:

- **Backend/API:** validate checkout server-side, calculate prices and delivery fees server-side, create order IDs, and prevent concurrent stock overselling.
- **Database:** persist products, stock movements, customers, orders, order items, delivery zones, and status history. Suggested entities: `products`, `orders`, `order_items`, `customers`, `stock_movements`, `settings`, and `admin_users`.
- **Authentication and authorization:** protect the operations dashboard; use server-side role checks. Do not rely on hiding an admin link in the browser.
- **Notifications:** notify the operations team when an order is received and provide the customer with an order reference/status update (email, SMS, or WhatsApp provider, once selected).
- **Delivery operations:** confirm service zones, delivery pricing, delivery partner handoff, and delivery status updates.
- **Privacy/security:** publish clear privacy and order terms, collect only necessary personal data, restrict access, use HTTPS, validate/sanitize input, and define retention/deletion practices.
- **Payments:** integrate a payment provider only after the business chooses a supported payment method and completes the provider's onboarding.

A practical next stack could be a small API plus PostgreSQL (or a managed database), with an authenticated admin role. Keep the storefront and dashboard as separate views backed by the same API.

## Repository structure

```
.
├── index.html   # Storefront, cart, checkout, dashboard and dialogs
├── styles.css   # Responsive visual system
├── app.js       # Demo state, cart/order logic and dashboard interactions
└── README.md
```

## Current scope

This is an interactive MVP/prototype to validate the customer journey and the order-management workflow. It is not yet a multi-user e-commerce platform, and it does not claim that an order has been transmitted to Récolia's team or to a delivery company.
