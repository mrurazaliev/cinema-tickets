# cinema-tickets

Cinema ticket sales: Next.js (web) + plain Node.js API (server, no Express).

## Run

```bash
# 1. API on :4000 (data is kept in server/data/db.json, created with sample data on first start)
cd server
npm run dev          # npm run seed resets the data

# 2. Web on :3000
cd web
cp .env.example .env.local
npm install
npm run dev
```

Test accounts: `admin@cinema.tj / admin123` (admin panel), `user@cinema.tj / user123`.

## Structure

```
server/src
  index.js      node:http server + router
  routes.js     auth, movies, halls, sessions, bookings
  store.js      JSON file store (swap for PostgreSQL later)
  auth.js       password hash + tokens
web/
  app/          pages (Server Components): /, /movies/[id], /sessions/[id], /halls, /halls/[id],
                /login, /register, /my-tickets, /admin/{movies,halls,sessions,bookings}
  features/     movies, halls, sessions (seat map, Zustand store, TanStack Query), auth, bookings, admin
  shared/       api (server fetch, client fetch, queryKeys, types), lib (format, i18n ru/tj/en), layout
```

Hall status: `normal`, `luxury` (price ×1.5), `wip` (booking closed).

UI kit: shadcn/ui-style components in `web/shared/ui` (button, card, badge, input, table, skeleton). `components.json` is set up, so `npx shadcn add <name>` puts new ones in the same folder.

Tip: `npm run dev` compiles each page the first time you open it, so the first click can take a few seconds. `npm run build && npm start` shows real speed.

## Data

Movies are real films with info and posters from [TMDB](https://www.themoviedb.org) (posters load from image.tmdb.org). `npm run seed` in `server/` resets the data: 9 movies, 6 halls, 5 days of showtimes and some sold seats.

Pricing: base price per showtime; VIP seats cost ×1.5. In a `luxury` hall every seat is VIP, in a `normal` hall the last 2 rows are VIP. `wip` halls can't be booked.

Admin poster upload saves files to `server/uploads/` and serves them at `/uploads/...`.
