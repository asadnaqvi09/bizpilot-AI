# BizPilot AI: client

Business operations app for wholesalers and retailers (Phase 1: foundation).
React 19 + Vite + Redux Toolkit (RTK Query) + Tailwind CSS 4 + react-hook-form + zod.

## Run

1. `npm install`
2. Create `client/.env` with one line: `VITE_API_URL=/api/v1` (see `.env.example`)
3. Start MongoDB (replica set, needed for transactions) and the server (`server`: `npm run dev`, port 3000)
4. `npm run dev` and open http://localhost:5173

In dev, `/api` is proxied to `http://localhost:3000` (see `vite.config.js`), so the refresh-token cookie works without CORS setup.

## Scripts

| Script            | What it does                       |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Dev server with hot reload         |
| `npm run build`   | Production build into `dist/`      |
| `npm run preview` | Serve the production build locally |
| `npm run lint`    | ESLint                             |
| `npm run format`  | Prettier (write)                   |

## Folder map

```
src/
  app/          store, router, typed hooks
  api/          RTK Query: baseApi, baseQuery (token + auto refresh), one file per module, helpers (errors, CRUD builder)
  components/   ui/ (Button, Input, Table, Modal ...), common/ (PageHeader, SearchInput ...), layout/ (Sidebar, Topbar)
  features/     one folder per module: pages/ and components/ (auth, dashboard, categories, products, ...)
  hooks/        useAuthBootstrap, usePermission, useDebounce, useListParams
  lib/          money (paisa <-> rupees), format, permissions, audit labels
```

## Rules the code follows

- **Access token lives only in memory** (Redux). The refresh token is an httpOnly cookie. Nothing auth-related is in localStorage.
- **Money is integer paisa** everywhere on the wire. Forms use rupees and convert with `lib/money.js`.
- **The client never sends prices for sales** (the server reads them from the product). Purchases send `unitCost`.
- **Stock changes only on the server** (sale, purchase, adjustment). Product forms have no stock field.
- **Permissions in the UI are only for show/hide.** The server checks every request.
- Sales are voided and purchases are cancelled (final); they are never deleted. Users are deactivated, not deleted.

## Manual smoke test (Phase 1)

Do these in order with a fresh database. Open DevTools (Network + Application) while you go.

1. **Register** `/register`: empty form shows errors; password under 12 characters is rejected; a valid form lands on the dashboard. Registering the same email again shows a server error.
2. **Session**: Application > Local Storage is empty; Cookies has `refreshToken` (HttpOnly). Press F5: you stay logged in (`/auth/refresh` then `/auth/me`, once each).
3. **Catalog**: create 2 categories, 2 suppliers, 2 customers (try search, edit, delete; duplicate name shows the server message).
4. **Products**: create 3 products (one with stock alert level 5). Try a duplicate SKU, a price like `1,250.50`, and no category. Stock starts at 0.
5. **Purchase**: `/purchases/new`, add products with quantity and cost, pick a supplier, save. Check Products: stock went up and cost price updated. Inventory > History shows `+qty`.
6. **Sale**: `/sales/new`, add products (quantity above stock is blocked), pick a customer, complete. Open the sale; stock went down.
7. **Search by number**: copy a sale number like `#A1B2C3` from the list and search it in Sales and in Purchases.
8. **Low stock**: reduce a product below its alert level with Inventory > Adjust. Dashboard "Low stock" card opens `/products?lowStock=true` with that product.
9. **Void / cancel**: void the sale (stock returns, button disappears). Cancel a purchase whose stock was already sold: you should get a clear error and nothing changes.
10. **Delete rules**: deleting a category with products, a supplier with purchases, a customer with sales, or a product with stock history shows the server message.
11. **Team**: create a Manager and a Staff user. Log in as each in another browser: Staff cannot see Users/Audit/Organization, cannot void or cancel; Manager can read Users but not edit. Deactivate the Staff user: their next request logs them out.
12. **Organization / Audit**: change the business name as owner (Topbar updates). `/audit` lists everything you did, and sale/purchase rows link to their pages.
13. **Auto refresh**: set the access token expiry to 1 minute on the server, wait, then click any refresh/list action: one 401, then `/auth/refresh`, then the request retried with 200.
14. **Errors**: stop the server and reload a list page: you get "Could not load ..." with Try again. Visit `/nope`: 404 page.
15. **Mobile**: resize to phone width: menu button opens the sidebar, tables scroll sideways, dialogs fit the screen.
