CREATE TABLE reminder_logs (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reminder_date date NOT NULL,
  reading_count smallint NOT NULL CHECK (reading_count >= 0 AND reading_count < 4),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, reminder_date)
);
