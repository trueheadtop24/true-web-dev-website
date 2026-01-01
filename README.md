# True Web Dev official Website

## Running the code

Run `npm i` to install the dependencies.

Run `npm run dev` to start the development server.

## Backend (MongoDB)

This repo includes a small Express API under `server/` used by:
- Web Hosting Portal auth + customer/admin dashboards
- Quote requests inbox
- Let's Connect inbox

1) Install backend deps:
- `npm --prefix server i`

2) Create `server/.env` (at minimum):
- `MONGODB_URI=...`
- `JWT_SECRET=...`
- `ADMIN_EMAIL=...`
- `ADMIN_PASSWORD=...`

3) Run both API + web:
- `npm run dev:all`

Notes:
- The Vite dev server proxies `/api/*` to `http://localhost:3001`.
- Default web URL for `dev:all` is `http://localhost:5500/`.
