import { type Statement } from 'better-sqlite3';
import db from '../db';
import type { Link, LinkWithStats } from '../types';

// ─── links table ─────────────────────────────────────────────────────────────

export const stmtInsertLink: Statement<[string, string, string | null]> = db.prepare(`
  INSERT INTO links (code, original_url, expires_at)
  VALUES (?, ?, ?)
`);

export const stmtGetLinkByCode: Statement<[string], Link> = db.prepare(`
  SELECT * FROM links WHERE code = ?
`);

export const stmtGetLinkById: Statement<[number], Link> = db.prepare(`
  SELECT * FROM links WHERE id = ?
`);

export const stmtListLinks: Statement<[number, number], LinkWithStats> = db.prepare(`
  SELECT l.*, COUNT(v.id) AS visit_count
  FROM links l
  LEFT JOIN visits v ON v.link_id = l.id
  GROUP BY l.id
  ORDER BY l.created_at DESC
  LIMIT ? OFFSET ?
`);

export const stmtCountLinks: Statement<[], { total: number }> = db.prepare(`
  SELECT COUNT(*) AS total FROM links
`);

export const stmtGetLinkDetail: Statement<[string], LinkWithStats> = db.prepare(`
  SELECT l.*, COUNT(v.id) AS visit_count
  FROM links l
  LEFT JOIN visits v ON v.link_id = l.id
  WHERE l.code = ?
  GROUP BY l.id
`);

export const stmtUpdateLink: Statement<[string, string | null, number]> = db.prepare(`
  UPDATE links SET original_url = ?, expires_at = ? WHERE id = ?
`);

export const stmtDeleteLink: Statement<[string]> = db.prepare(`
  DELETE FROM links WHERE code = ?
`);

// ─── visits table ─────────────────────────────────────────────────────────────

export const stmtInsertVisit: Statement<[number]> = db.prepare(`
  INSERT INTO visits (link_id) VALUES (?)
`);

export const stmtGetRecentVisits: Statement<[number], { visited_at: string }> = db.prepare(`
  SELECT visited_at FROM visits
  WHERE link_id = ?
  ORDER BY visited_at DESC
  LIMIT 50
`);
