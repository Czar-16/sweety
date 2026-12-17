ALTER TABLE users ADD COLUMN reading_revision bigint NOT NULL DEFAULT 0;

CREATE FUNCTION update_reading_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE users SET reading_revision = reading_revision + 1
  WHERE id IN (
    CASE WHEN TG_OP <> 'INSERT' THEN OLD.user_id END,
    CASE WHEN TG_OP <> 'DELETE' THEN NEW.user_id END
  );
  RETURN NULL;
END;
$$;

CREATE TRIGGER readings_update_report_revision
AFTER INSERT OR UPDATE OR DELETE ON readings
FOR EACH ROW EXECUTE FUNCTION update_reading_revision();
