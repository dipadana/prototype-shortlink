/**
 * Seeder — populates the database with sample short links using
 * well-known public websites so developers can explore the app immediately.
 *
 * Usage:
 *   npm run seed           (runs once, skips entries that already exist)
 *   npm run seed -- --fresh  (drops all existing links first)
 */

import 'dotenv/config';
import db from './db';

// ─── CLI flags ───────────────────────────────────────────────────────────────

const FRESH = process.argv.includes('--fresh');

// ─── Seed data ───────────────────────────────────────────────────────────────

interface SeedEntry {
  code: string;
  url: string;
  expiresInMinutes?: number; // undefined = no expiry
}

const seeds: SeedEntry[] = [
  // Major platforms
  { code: 'gh', url: 'https://github.com' },
  { code: 'yt', url: 'https://youtube.com' },
  { code: 'wiki', url: 'https://wikipedia.org' },
  { code: 'so', url: 'https://stackoverflow.com' },
  { code: 'npm', url: 'https://npmjs.com' },
  { code: 'mdn', url: 'https://developer.mozilla.org' },
  { code: 'reddit', url: 'https://reddit.com' },
  { code: 'tw', url: 'https://x.com' },

  // Developer tools & references
  { code: 'ts', url: 'https://www.typescriptlang.org/docs/' },
  { code: 'node', url: 'https://nodejs.org/docs/latest/api/' },
  { code: 'expr', url: 'https://expressjs.com/en/4x/api.html' },
  { code: 'sqlite', url: 'https://www.sqlite.org/docs.html' },

  // Short-lived demo links (expire in 1 hour from seeding)
  { code: 'deal1', url: 'https://news.ycombinator.com', expiresInMinutes: 60 },
  { code: 'deal2', url: 'https://dev.to', expiresInMinutes: 60 },

  // Disabled / long-lived
  { code: 'canary', url: 'https://www.google.com/chrome/canary/', expiresInMinutes: 43200 }, // 30 days
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function expiresAtFromMinutes(minutes: number): string {
  return new Date(Date.now() + minutes * 60 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
}

// ─── Prepared statements ─────────────────────────────────────────────────────

const deleteAll = db.prepare('DELETE FROM links');
const insertLink = db.prepare<[string, string, string | null]>(
  'INSERT OR IGNORE INTO links (code, original_url, expires_at) VALUES (?, ?, ?)'
);
const countLinks = db.prepare<[], { n: number }>('SELECT COUNT(*) AS n FROM links');

// ─── Run ─────────────────────────────────────────────────────────────────────

if (FRESH) {
  deleteAll.run();
  console.log('🗑  Cleared existing links (--fresh)');
}

const insertMany = db.transaction((entries: SeedEntry[]) => {
  let inserted = 0;
  for (const entry of entries) {
    const expires_at = entry.expiresInMinutes
      ? expiresAtFromMinutes(entry.expiresInMinutes)
      : null;

    const result = insertLink.run(entry.code, entry.url, expires_at) as { changes: number };
    if (result.changes > 0) {
      const tag = expires_at ? ` (expires ${expires_at})` : '';
      console.log(`  ✅  /${entry.code}  →  ${entry.url}${tag}`);
      inserted++;
    } else {
      console.log(`  ⚠️   /${entry.code}  skipped (already exists)`);
    }
  }
  return inserted;
});

console.log('\n🌱 Running seeder…\n');
const inserted = insertMany(seeds);
const { n: total } = countLinks.get() as { n: number };

console.log(`\nDone — inserted ${inserted}/${seeds.length} entries. Total links in DB: ${total}`);
console.log(`\nBase URL: ${process.env.BASE_URL ?? 'http://localhost:3000'}\n`);

db.close();
