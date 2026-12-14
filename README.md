# cinema-tickets

Cinema ticket sales: Next.js (web) + plain Node.js API (server, no Express).

## Run

Needs Node.js 22+ and PostgreSQL 14+.

```bash
# 0. PostgreSQL: check it runs, then create the database
psql -U postgres -c "select version();"
createdb -U postgres cinema

# 1. API on :4000
cd server
cp .env.example .env   # set DATABASE_URL, and JWT_ACCESS_SECRET + JWT_REFRESH_SECRET (two different random strings, 32+ chars)
npm install
npm run dev            # creates the tables and sample data on first start
npm run seed           # (any time) drops all tables and fills them again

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
  routes.js     auth, movies, genres, halls, sessions, bookings, payments, uploads
  db.js         PostgreSQL pool (pg), transactions, table setup + sample data
  schema.sql    tables: users, refresh_tokens, movies, genres, movie_genres, halls, sessions, bookings, uploads
  seed-data.js  sample movies, halls, showtimes, bookings
  auth.js       password hash, JWT access/refresh tokens (jsonwebtoken), login try limit
web/
  proxy.ts      gets a new access token with the refresh token when the short one runs out
  app/          pages (Server Components): /, /movies/[id], /sessions/[id], /checkout, /halls, /halls/[id],
                /login, /register, /my-tickets, /admin/{movies,genres,halls,sessions,sessions/[id],bookings}
  features/     movies, halls, sessions (seat map, Zustand store, TanStack Query), auth, bookings, admin
  shared/       api (server fetch, client fetch, queryKeys, types), lib (format, i18n ru/tj/en), layout
```

Hall status: `normal`, `luxury` (price ×1.5), `wip` (booking closed).

UI kit: shadcn/ui-style components in `web/shared/ui` (button, card, menu, dropdown, table, skeleton, icons). `components.json` is set up, so `npx shadcn add <name>` puts new ones in the same folder.

Tip: `npm run dev` compiles each page the first time you open it, so the first click can take a few seconds. `npm run build && npm start` shows real speed.

## Data

Movies are real films with info and posters from [TMDB](https://www.themoviedb.org) (posters load from image.tmdb.org). `npm run seed` in `server/` resets the data: 17 movies (each with its YouTube trailer), 6 halls, 5 days of showtimes and some sold seats.

Trailers: the movie page has a "Watch trailer" button that opens the YouTube trailer in a popup. Admins paste a YouTube link in the movie form.

Data is stored in PostgreSQL (`DATABASE_URL` in `server/.env`, plain SQL with the `pg` package). Deleting a movie or hall also deletes its showtimes and their bookings. Booking a seat locks the showtime row (`SELECT ... FOR UPDATE`), so two people can't buy the same seat at once.

Pricing: base price per showtime; VIP seats cost ×1.5. In a `luxury` hall every seat is VIP, in a `normal` hall the last 2 rows are VIP. `wip` halls can't be booked.

Bookings: a client can pay right away (demo payment: card, Alif, DC, cash; no money is charged and card numbers are not sent or saved) or reserve the seats and pay later from My tickets. A reserved ticket has no QR code until it's paid.

Admin poster upload stores the image in PostgreSQL (`uploads` table) and serves it at `/uploads/...`, so posters survive redeploys.

## Deploy

Web on Vercel, API on Render, PostgreSQL on Neon. Step by step: [DEPLOY.md](DEPLOY.md).

## Login (JWT, same scheme as the task manager backend)

- `POST /auth/login` and `/auth/register` return `{ access_token, refresh_token, expires_in, refresh_expires_in, user }`.
- `access_token`: JWT `{ sub }` signed with `JWT_ACCESS_SECRET`, lives `JWT_ACCESS_TTL` (15m). Sent as `Authorization: Bearer ...`.
- `refresh_token`: JWT `{ sub, jti }` signed with `JWT_REFRESH_SECRET`, lives `JWT_REFRESH_TTL` (7d). `jti` is a row in `refresh_tokens`.
- `POST /auth/refresh { refresh_token }` gives a new pair and revokes the old refresh token (10 s grace for pages opened at once).
- `POST /auth/logout { refresh_token }` revokes it.
- The site keeps both in httpOnly cookies; `web/proxy.ts` refreshes the pair before a page loads.
