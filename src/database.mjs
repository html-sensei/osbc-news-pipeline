import { DatabaseSync } from 'node:sqlite';
import { ensureParentDir } from './config.mjs';

export function openDatabase(dbPath) {
  ensureParentDir(dbPath);
  const db = new DatabaseSync(dbPath);
  migrate(db);
  return db;
}

export function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      source_key TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      geography TEXT NOT NULL,
      topics_json TEXT NOT NULL,
      reliability_tier TEXT NOT NULL,
      original_url TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      published_at TEXT,
      fetched_at TEXT NOT NULL,
      normalized_title TEXT NOT NULL,
      dedupe_hash TEXT NOT NULL,
      reliability_score INTEGER NOT NULL DEFAULT 0,
      engagement_score INTEGER NOT NULL DEFAULT 0,
      attention_score INTEGER NOT NULL DEFAULT 0,
      total_score INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'candidate',
      wordpress_post_id INTEGER,
      editor_notes TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_items_dedupe_hash ON items(dedupe_hash);
    CREATE INDEX IF NOT EXISTS idx_items_status_score ON items(status, total_score DESC);
    CREATE INDEX IF NOT EXISTS idx_items_geography_score ON items(geography, total_score DESC);
  `);

  const columns = db.prepare('PRAGMA table_info(items)').all().map((column) => column.name);
  if (!columns.includes('attention_score')) {
    db.exec('ALTER TABLE items ADD COLUMN attention_score INTEGER NOT NULL DEFAULT 0');
  }
}

export function upsertItem(db, item) {
  db.prepare(`
    INSERT INTO items (
      id, source_key, source_name, source_url, geography, topics_json, reliability_tier,
      original_url, title, description, published_at, fetched_at, normalized_title, dedupe_hash,
      reliability_score, engagement_score, attention_score, total_score, status, editor_notes
    ) VALUES (
      :id, :source_key, :source_name, :source_url, :geography, :topics_json, :reliability_tier,
      :original_url, :title, :description, :published_at, :fetched_at, :normalized_title, :dedupe_hash,
      :reliability_score, :engagement_score, :attention_score, :total_score, :status, :editor_notes
    )
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      published_at = excluded.published_at,
      fetched_at = excluded.fetched_at,
      reliability_score = excluded.reliability_score,
      engagement_score = excluded.engagement_score,
      attention_score = excluded.attention_score,
      total_score = excluded.total_score,
      editor_notes = excluded.editor_notes
  `).run(item);
}

export function getCandidateItems(db) {
  return db.prepare(`
    SELECT * FROM items
    WHERE status IN ('candidate', 'scored')
    ORDER BY total_score DESC, published_at DESC
  `).all();
}

export function updateScores(db, item) {
  db.prepare(`
    UPDATE items
    SET reliability_score = :reliability_score,
        engagement_score = :engagement_score,
        attention_score = :attention_score,
        total_score = :total_score,
        status = :status,
        editor_notes = :editor_notes
    WHERE id = :id
  `).run({
    id: item.id,
    reliability_score: item.reliability_score,
    engagement_score: item.engagement_score,
    attention_score: item.attention_score || 0,
    total_score: item.total_score,
    status: item.status,
    editor_notes: item.editor_notes
  });
}

export function markDrafted(db, id, wordpressPostId) {
  db.prepare(`
    UPDATE items
    SET status = 'drafted',
        wordpress_post_id = :wordpress_post_id
    WHERE id = :id
  `).run({ id, wordpress_post_id: wordpressPostId });
}

