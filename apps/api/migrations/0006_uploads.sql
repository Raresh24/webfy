ALTER TABLE sites ADD COLUMN kind TEXT NOT NULL DEFAULT 'builder';
ALTER TABLE deploys ADD COLUMN spa INTEGER NOT NULL DEFAULT 0;

CREATE TABLE uploads (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  file_count INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_uploads_site ON uploads (site_id);
CREATE INDEX idx_uploads_created ON uploads (created_at);
