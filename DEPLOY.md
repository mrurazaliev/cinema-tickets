# Deploy

Web on **Vercel**, API on **Render**, PostgreSQL on **Neon**. All three have free plans. Do the steps in this order, because each one needs an address from the step before.

You need: this repo pushed to GitHub (`main` up to date), and a GitHub account to sign in to all three sites.

## 1. Database on Neon

1. Go to https://neon.tech and sign up with GitHub.
2. Create a project. Name: `cinema`. Postgres version: latest. Region: **AWS Europe Central (Frankfurt)**, the closest one to Dushanbe.
3. On the project dashboard, click **Connect**. Copy the connection string. It looks like
   `postgresql://neondb_owner:xxxx@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`
   Keep it secret: it holds the database password.

You don't need to create tables. The API creates them and fills in the sample movies the first time it starts.

## 2. API on Render

1. Go to https://render.com and sign up with GitHub. When it asks, let Render see the `cinema-tickets` repo (it's private, so it must be allowed).
2. Click **New > Blueprint**, pick the `cinema-tickets` repo, and keep branch `main`. Render reads `render.yaml` from the repo and shows one service, `cinema-api`.
3. It asks for two values:
   - `DATABASE_URL`: the Neon string from step 1.
   - `WEB_ORIGIN`: put `http://localhost:3000` for now. You change it in step 4.

   `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are made by Render itself (random values). If the service already
   exists, add them by hand in **Environment**: two different random strings of 32+ characters, e.g. from
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`. Without them the API does not start.
4. Click **Apply**. The first deploy takes 2 to 3 minutes.
5. When it says **Live**, copy the address at the top, like `https://cinema-api-xxxx.onrender.com`.
6. Check it: open `https://cinema-api-xxxx.onrender.com/health` in the browser. It should show `{"ok":true}`, and `/movies` should show the movie list.

Free Render services sleep after 15 minutes without visits. The first visit after that waits about 30 to 50 seconds while it wakes up; after that it's fast.

## 3. Web on Vercel

1. Go to https://vercel.com and sign up with GitHub.
2. Click **Add New > Project** and import `cinema-tickets`.
3. Set **Root Directory** to `web` (click Edit next to it). Framework is detected as Next.js; leave the build settings as they are.
4. Open **Environment Variables** and add both, with the Render address from step 2 (no `/` at the end):
   - `API_URL` = `https://cinema-api-xxxx.onrender.com`
   - `NEXT_PUBLIC_API_URL` = `https://cinema-api-xxxx.onrender.com`
5. Click **Deploy**. When it's done, copy your site address, like `https://cinema-tickets-xxxx.vercel.app`.

## 4. Connect the two

1. In Render, open `cinema-api` > **Environment**.
2. Change `WEB_ORIGIN` to your Vercel address. To keep local development working too, separate with a comma:
   `https://cinema-tickets-xxxx.vercel.app,http://localhost:3000`
3. Save. Render redeploys by itself (about a minute).

Now open the Vercel address and sign in with `admin@cinema.tj / admin123` or `user@cinema.tj / user123`. These test accounts are written in the README, so anyone who reads it can sign in as admin; that's fine for a demo.

## Later

- **Updates**: push to `main` (or merge a PR). Vercel and Render both deploy it by themselves.
- **Reset the data** on the live database: on your computer, in `server/`, run
  `DATABASE_URL="<Neon string>" npm run seed` (Git Bash). This deletes all bookings and users and refills the sample data.
- **Something broken?** Render > `cinema-api` > **Logs** shows API errors. Vercel > project > **Logs** shows web errors. A page that loads forever right after a quiet period is usually Render waking up.
