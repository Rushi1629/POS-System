# The Secret Cafe POS

The Secret Cafe is a responsive cafe point-of-sale and operations dashboard built with Next.js and React. It supports staff workflows, customer table ordering, billing, inventory control, discounts, role-based access, and Android packaging through Capacitor.

The frontend is a static Next.js export. It connects to a separate HTTP API and uses cookie-based authentication.

## Features

- Role-based login and navigation for Super Admin, Admin, Chef, Waiter, and Customer
- Super Admin analytics dashboard with:
  - Revenue, orders, active tables, items sold, time charges, and outstanding balances
  - Sales trends, order status, top-selling items, payment methods, and inventory levels
  - Recent orders and low-stock alerts
- Category, menu, and submenu management
- Table setup and table management
- Customer-facing menu and cart
- Table-token based customer ordering
- Order and order-item status management
- Kitchen-friendly order workflows
- Billing and discount management
- Inventory tracking and low-stock monitoring
- Staff and role management
- Application activity logs
- Responsive desktop and mobile navigation
- PWA support for browser deployments
- Android app build support through Capacitor

## Tech Stack

- Next.js 16 with the App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Redux Toolkit
- TanStack Query
- React Hook Form
- TanStack Table
- ApexCharts and Recharts
- Radix UI and shadcn/ui
- IndexedDB (`idb`) for cart persistence
- next-pwa
- Capacitor 8 for Android and iOS packaging

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Cafe landing page |
| `/login` | Staff authentication |
| `/register` | Registration |
| `/dashboard` | Super Admin analytics dashboard |
| `/category` | Category management |
| `/menu` | Menu management |
| `/submenu` | Submenu management |
| `/table` | Table configuration |
| `/tables-management` | Active table operations |
| `/customer` | Customer-facing cafe experience |
| `/customer/cart` | Customer cart |
| `/customer-order` | Customer order management |
| `/orders-management` | Order management |
| `/order-item-status-management` | Kitchen and waiter order-item workflow |
| `/billing` | Billing |
| `/discounts` | Discount configuration |
| `/inventory` | Inventory management |
| `/user-management` | Staff and role management |
| `/application-logs` | Application logs |

Access to navigation items is filtered by the authenticated user's role.

## Prerequisites

- Node.js 20 or newer
- npm
- A running POS backend API
- Android Studio and JDK 21 for Android builds

## Environment Configuration

Create `.env.local` in the project root:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000
```

`NEXT_PUBLIC_API_URL` is used as the base URL for frontend API requests. If it is not set, the app defaults to `http://localhost:4000`.

The API client sends requests with credentials included and expects cookie-based authentication.

## Local Development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The Turbopack development server is available with `next dev --turbopack`.

## Production Build

Create the static export:

```bash
npm run build
```

The static site is written to `out/`.

Serve or deploy the exported directory with any static web host or Node-compatible reverse proxy. The project is configured with `output: "export"` and unoptimized Next.js images.

Preview the export locally with a static file server:

```bash
npx serve out
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create the static production export |
| `npm run start` | Start Next.js in production mode |
| `npm run lint` | Run ESLint |
| `npm run build:android` | Export the web app and sync it to the Android project |
| `npm run release:android` | Build the web app and signed Android App Bundle |
| `npm run icons:android` | Generate Android icons and splash assets |

## Android Build

The Android app uses the package ID `com.secretcafe.pos` and app name `The Secret Cafe`.

Build and sync the web export:

```bash
npm run build:android
```

Open or run the Android project:

```bash
npx cap open android
npx cap run android
```

Create a signed release bundle:

```bash
npm run release:android
```

The bundle is created at:

```text
android/app/build/outputs/bundle/release/app-release.aab
```

Before publishing, read [RELEASE.md](./RELEASE.md) for signing-key backup, Google Play setup, store assets, privacy and data-safety requirements, and release updates.

For native builds, `CAPACITOR_BUILD=1` disables the PWA service worker and removes cached service-worker artifacts. This prevents the Android WebView from serving an older exported app shell after an update.

## Project Structure

```text
app/                    Next.js App Router pages and layouts
components/             Shared UI and feature components
client/services/        API endpoint functions
client/hooks/           TanStack Query hooks
lib/                    Client utilities and IndexedDB cart storage
store/                  Redux Toolkit state
types/                  Shared TypeScript types
Schema/                 Zod and form schemas
utils/                  Formatting and utility helpers
scripts/                Android build automation
assets/                 Source icons and splash artwork
android/                Capacitor Android platform
public/                 Static images and PWA assets
shot/                   Project screenshots
```

## API Integration

The frontend API client is located in `client/client.ts`. API calls are organized under `client/services/` for authentication, users, categories, menus, submenus, tables, orders, customers, billing, discounts, inventory, logs, and dashboard data.

Set `NEXT_PUBLIC_API_URL` to the base URL of the backend. The frontend does not include the backend server implementation.

## PWA and Native Builds

The PWA service worker is enabled for browser builds and disabled for native Capacitor builds. Regenerate app icons or splash assets after updating the SVG sources:

```bash
npm run icons:android
```

## Linting

Run:

```bash
npm run lint
```

## License

See [LICENSE](./LICENSE).
