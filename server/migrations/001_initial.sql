CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
    email text NOT NULL CONSTRAINT users_email_unique UNIQUE
        CHECK (email = lower(trim(email)) AND length(email) BETWEEN 3 AND 254),
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE readings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    reading_date date NOT NULL,
    time_slot text NOT NULL CHECK (
        time_slot IN ('morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner')
    ),
    glucose_value smallint NOT NULL CHECK (glucose_value BETWEEN 40 AND 600),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, reading_date, time_slot)
);

CREATE INDEX readings_history_idx ON readings (user_id, reading_date DESC, id DESC);

CREATE TABLE sessions (
    sid varchar PRIMARY KEY,
    sess json NOT NULL,
    expire timestamp(6) NOT NULL
);

CREATE INDEX sessions_expire_idx ON sessions (expire);
