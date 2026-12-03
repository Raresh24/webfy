CREATE TABLE deploys (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  file_count INTEGER NOT NULL,
  bytes INTEGER NOT NULL
);
CREATE INDEX idx_deploys_site_created ON deploys (site_id, created_at);

ALTER TABLE sites ADD COLUMN active_deploy_id TEXT NULL;

CREATE TABLE publish_log (
  user_id TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX idx_publish_log_user_at ON publish_log (user_id, at);
