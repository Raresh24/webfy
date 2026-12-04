-- Session ids are now stored as SHA-256 hex; existing (raw-id) sessions can no longer match.
DELETE FROM sessions;

CREATE TABLE form_submissions (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  page TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_form_submissions_site_created ON form_submissions (site_id, created_at);

CREATE TABLE form_log (key TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX idx_form_log_key_at ON form_log (key, at);
