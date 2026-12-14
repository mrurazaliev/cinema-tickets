-- Tables for the cinema app. Safe to run again: it only creates what is missing.

CREATE TABLE IF NOT EXISTS users (
  id       serial PRIMARY KEY,
  name     text NOT NULL,
  email    text NOT NULL UNIQUE,
  role     text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  password text NOT NULL
);

-- refresh tokens: one row per issued token (its id is the JWT "jti"); revoked_at is set on logout / rotation.
-- Access tokens are JWTs and are not stored.
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    integer NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  logged_out boolean NOT NULL DEFAULT false, -- logout: no grace period
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS refresh_tokens_user ON refresh_tokens (user_id);

-- the old login tokens (before JWT): everyone logs in again once
DROP TABLE IF EXISTS tokens;

CREATE TABLE IF NOT EXISTS movies (
  id             serial PRIMARY KEY,
  title          text NOT NULL,
  title_ru       text NOT NULL DEFAULT '',
  genre          text NOT NULL DEFAULT '',
  year           integer NOT NULL,
  duration       integer NOT NULL,
  age_limit      text NOT NULL DEFAULT '0+',
  rating         double precision NOT NULL DEFAULT 0,
  poster         text NOT NULL DEFAULT '',
  description    text NOT NULL DEFAULT '',
  description_ru text NOT NULL DEFAULT '',
  director       text NOT NULL DEFAULT '',
  cast_list      text NOT NULL DEFAULT '',
  tmdb_id        integer,
  trailer        text NOT NULL DEFAULT ''
);

-- databases made before trailers existed
ALTER TABLE movies ADD COLUMN IF NOT EXISTS trailer text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS halls (
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  rows          integer NOT NULL CHECK (rows > 0),
  seats_per_row integer NOT NULL CHECK (seats_per_row > 0),
  status        text NOT NULL CHECK (status IN ('normal', 'wip', 'luxury')),
  features      text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessions (
  id        serial PRIMARY KEY,
  movie_id  integer NOT NULL REFERENCES movies ON DELETE CASCADE,
  hall_id   integer NOT NULL REFERENCES halls ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  price     integer NOT NULL,
  format    text NOT NULL DEFAULT '2D',
  subtitles boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS bookings (
  id         serial PRIMARY KEY,
  session_id integer NOT NULL REFERENCES sessions ON DELETE CASCADE,
  user_id    integer NOT NULL REFERENCES users ON DELETE CASCADE,
  seats      text[] NOT NULL,
  total      integer NOT NULL,
  status     text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- genres are managed in the admin panel; a movie can have several
CREATE TABLE IF NOT EXISTS genres (
  id      serial PRIMARY KEY,
  name    text NOT NULL UNIQUE,
  name_ru text NOT NULL DEFAULT '',
  name_tj text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS movie_genres (
  movie_id integer NOT NULL REFERENCES movies ON DELETE CASCADE,
  genre_id integer NOT NULL REFERENCES genres ON DELETE CASCADE,
  PRIMARY KEY (movie_id, genre_id)
);

CREATE INDEX IF NOT EXISTS sessions_starts_at ON sessions (starts_at);
-- poster images uploaded from the admin panel
CREATE TABLE IF NOT EXISTS uploads (
  name text PRIMARY KEY,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_session ON bookings (session_id);
CREATE INDEX IF NOT EXISTS bookings_user ON bookings (user_id);

-- databases made before payments existed
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment text NOT NULL DEFAULT 'cash';

-- unpaid reservations end after 1 day ('expired'); a hall change can move or cancel a booking ('notice' tells the client)
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check CHECK (status IN ('active', 'cancelled', 'expired'));
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS notice jsonb;

-- phone number: asked at registration; name + phone asked again for each booking (the person who comes to the show)
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS contact_name text NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS contact_phone text NOT NULL DEFAULT '';

-- guest bookings (no account): user_id is empty, guest_token proves the booking is yours (kept in the browser's cookie)
ALTER TABLE bookings ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guest_token text;
CREATE UNIQUE INDEX IF NOT EXISTS bookings_guest_token ON bookings (guest_token);
