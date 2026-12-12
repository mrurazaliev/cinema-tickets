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
cp .env.example .env   # set DATABASE_URL to your postgres user/password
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
  schema.sql    tables: users, tokens, movies, genres, movie_genres, halls, sessions, bookings, uploads
  seed-data.js  sample movies, halls, showtimes, bookings
  auth.js       password hash + tokens
web/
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
