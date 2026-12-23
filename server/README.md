# BizPilot AI: Server (Phase 1)

Pakistani wholesalers/retailers ke liye multi-tenant business platform ka backend.
Stack: Node (ESM), Express 5, MongoDB (Mongoose), zod, JWT + refresh cookie, argon2, pino.

## Chalane ka tareeqa

```bash
npm install
cp .env.example .env     # phir .env mein MONGODB_URI aur JWT_ACCESS_SECRET bharo
npm run dev              # nodemon, http://localhost:3000
```

- MongoDB **replica set** chahiye (Atlas ya local `rs0`), kyunke sales/purchases transactions use karte hain.
- `GET /health` se server check karo.

## Scripts

| Command | Kaam |
|---|---|
| `npm run dev` | nodemon ke saath chalao |
| `npm start` | production start |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run check` | syntax + lint |

## Folder structure

```
src/
  server.js          DB connect, listen, graceful shutdown
  app.js             middleware ka order + routes
  config/            env (zod), db, permissions (RBAC)
  middleware/        authenticate, authorize, validate, rateLimiters, errorHandler, notFound
  utils/             AppError, logger, tokens, password, money (paisa), pagination, transaction
  modules/
    auth/ users/ organizations/        identity
    categories/ products/ suppliers/ customers/   master data
    inventory/ sales/ purchases/       stock aur transactions
    dashboard/ audit/
    common/          generic CRUD (controller, routes, schema, service)
```

Har module mein: `*.model.js` (DB), `*.schema.js` (zod), `*.service.js` (logic), `*.controller.js` (HTTP), `*.routes.js` (URL).

## Request ka safar

```
Request
  -> helmet, cors, json, cookies, logger, rate limiter       (app.js)
  -> authenticate      token verify + user DB se check  -> req.auth { userId, orgId, role }
  -> requirePermission 'product:write' jaisi permission check
  -> validate          zod: body/query/params check     -> req.validated
  -> controller        req.validated + req.auth ko service ko deta hai
  -> service           business logic, har query mein orgId
  -> model             MongoDB
Error kahin bhi -> errorHandler (Express 5 async errors khud bhejta hai)
```

## `common/crud*` kya hai?

Category, Product, Supplier, Customer ke 5 standard routes (list/get/create/update/delete) ek jaisi hain, to ek baar `common/` mein likhi hain:

- `createCrudService(Model, { searchFields, buildFilter })` har query mein `orgId` lagata hai.
- `createCrudController(service, 'Entity')` service ko call karke audit row likhta hai.
- `createCrudRouter({ controller, schema, permission })` 5 routes + authenticate + permission lagata hai.
- `makeCrudSchemas(fields, listQuery)` zod schemas banata hai.

Kisi module ko special logic chahiye to wo `{ ...service, remove() {...} }` karke sirf wo method override karta hai (dekho `products/product.service.js`).

## Security rules (tod mat dena)

1. **Tenant isolation:** `orgId` hamesha `req.auth.orgId` se, body se kabhi nahi. Har query mein `orgId` filter.
2. **Tokens:** access token chhota (JWT); refresh token httpOnly cookie mein, DB mein sirf hash, har use par rotate, reuse par poori family band.
3. **Role/isActive har request par DB se** (`authenticate`), token se nahi.
4. **Passwords:** argon2. Login ka error hamesha ek jaisa.
5. **Validation:** zod strict, extra field = 400.
6. **RBAC:** `config/permissions.js`; owner = `*`. Sale void aur purchase cancel ki alag permission.
7. **Money:** hamesha integer **paisa** (Rs 150.50 = 15050). Float kabhi nahi.
8. **Stock:** sirf `inventory.service.adjustStock` se badalta hai, transaction mein.
9. **Delete safety:** history wale records delete nahi hote (409); users deactivate hote hain.
10. **Audit:** login, register, user/role changes, deletes, sale void, purchase cancel, stock adjustments.

## API (prefix `/api/v1`)

| Area | Routes |
|---|---|
| auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| organizations | `GET/PATCH /organizations` (naam badalna sirf owner) |
| users | CRUD `/users` (DELETE = deactivate) |
| categories, products, suppliers, customers | CRUD + `?search=`; products par `categoryId`, `isActive`, `lowStock` |
| inventory | `GET /inventory` (movements), `POST /inventory/adjustments` |
| sales | `GET/POST /sales`, `PATCH /sales/:id` (status `void` ke liye `sale:void`) |
| purchases | `GET/POST /purchases`, `PATCH /purchases/:id` (status `cancelled` ke liye `purchase:cancel`) |
| dashboard | `GET /dashboard` |
| audit | `GET /audit` (owner, admin) |

List routes `?page=1&limit=20` leti hain. Response: `{ data, pagination }`.

## Naya module kaise banayein

1. `x.model.js`: schema (`orgId` required) + index `{ orgId: 1, createdAt: -1 }`.
2. `x.schema.js`: `makeCrudSchemas({...fields}, { ...filters })`.
3. `x.service.js`: `createCrudService(Model, { searchFields })`.
4. `x.controller.js`: `createCrudController(service, 'X')`.
5. `x.routes.js`: `createCrudRouter({ controller, schema, permission: 'x' })`.
6. `config/permissions.js` mein `x:read` / `x:write` roles ko do.
7. `app.js` mein mount karo.

## Testing

Abhi manual: Postman/Thunder Client (cookies khud save hoti hain). Do organizations se check karo ke ek ka data doosri ko nahi dikhta.

## Abhi ke known limits

- Ek email = ek organization (login sirf email se).
- Email verification aur password reset nahi.
- Costing "latest purchase price" hai (weighted average Phase 3 mein).
- Mahina UTC ke hisaab se (org timezone baad mein).
- Sales/purchases ke list filters (status, date) Phase 3 ke reports mein.
