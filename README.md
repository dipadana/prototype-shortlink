# Shortlink

A self-hosted URL shortener API — like bit.ly or s.id — built with **Express**, **TypeScript**, and **SQLite** (via `better-sqlite3`). No ORM, no auth, just fast plain SQL.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack & Dependencies](#tech-stack--dependencies)
3. [Prerequisites](#prerequisites)
4. [Project Structure](#project-structure)
5. [Getting Started](#getting-started)
   - [1. Clone & install](#1-clone--install)
   - [2. Configure environment](#2-configure-environment)
   - [3. Run in development](#3-run-in-development)
   - [4. Build & run in production](#4-build--run-in-production)
6. [Seeder](#seeder)
7. [API Reference](#api-reference)
   - [Create a short link](#post-apilinks)
   - [List all links](#get-apilinks)
   - [Get link detail](#get-apilinkscode)
   - [Update a link](#put-apilinkscode)
   - [Delete a link](#delete-apilinkscode)
8. [How the Redirect Works](#how-the-redirect-works)
9. [What to Prepare Before Shortening a URL](#what-to-prepare-before-shortening-a-url)

---

## Features

| Feature                    | Details                                                               |
| -------------------------- | --------------------------------------------------------------------- |
| Auto-generated short codes | Random 7-char alphanumeric (e.g. `aBc3xYz`)                           |
| Custom aliases             | Supply your own slug (`my-link`, `ghub`, etc.)                        |
| Click tracking             | Every redirect is logged with a UTC timestamp                         |
| Link expiration            | Optional: set `expiresIn` in minutes; expired links return `410 Gone` |
| Full CRUD                  | Create, read, update, and delete short links                          |
| Pagination                 | `GET /api/links` supports `?page=` and `?limit=`                      |
| Visit history              | `GET /api/links/:code` returns last 50 visit timestamps               |

---

## Tech Stack & Dependencies

### Runtime dependencies

| Package          | Version | Purpose                                          |
| ---------------- | ------- | ------------------------------------------------ |
| `express`        | ^5.x    | HTTP server and routing                          |
| `better-sqlite3` | ^12.x   | Synchronous SQLite driver — no callbacks, no ORM |
| `dotenv`         | ^17.x   | Load environment variables from `.env`           |

### Dev dependencies

| Package                 | Version | Purpose                                                         |
| ----------------------- | ------- | --------------------------------------------------------------- |
| `typescript`            | ^5.x    | Type-safe JavaScript                                            |
| `tsx`                   | ^4.x    | Run/watch TypeScript directly without a compile step (dev only) |
| `@types/express`        | ^5.x    | Express type definitions                                        |
| `@types/better-sqlite3` | ^7.x    | better-sqlite3 type definitions                                 |
| `@types/node`           | ^25.x   | Node.js built-in type definitions                               |

---

## Prerequisites

Before you begin, make sure the following are installed on your machine:

- **Node.js** >= 18 (LTS recommended) — [nodejs.org](https://nodejs.org)
- **npm** >= 9 (ships with Node.js)
- A terminal / shell

> **No database installation needed.** SQLite is embedded — the `.db` file is created automatically on first run.

---

## Project Structure

```
shortlink/
├── src/
│   ├── index.ts                      # Express app entry point
│   ├── db.ts                         # SQLite singleton — tables, WAL pragma, FK pragma
│   ├── types.ts                      # Shared TypeScript interfaces
│   ├── seeder.ts                     # Seed script — populates DB with sample data
│   │
│   ├── models/
│   │   └── link.model.ts             # All prepared SQL statements (exported)
│   │
│   ├── helpers/
│   │   └── link.helpers.ts           # Pure utility functions: isExpired, expiresAtFromMinutes
│   │
│   ├── controllers/
│   │   ├── link.controller.ts        # CRUD handlers: createLink, listLinks, getLinkDetail, …
│   │   └── redirect.controller.ts    # redirectToUrl — logs visit and 302-redirects
│   │
│   ├── routes/
│   │   ├── links.ts                  # Mounts controller fns under /api/links
│   │   └── redirect.ts               # Mounts redirectToUrl under /:code
│   │
│   └── utils/
│       └── generateCode.ts           # Cryptographically random short code generator
│
├── dist/                             # Compiled JS output (after `npm run build`)
├── shortlink.db                      # SQLite database (auto-created on first run)
├── .env                              # Environment variables (not committed to git)
├── tsconfig.json
└── package.json
```

---

## Getting Started

### 1. Clone & install

```bash
git clone <your-repo-url>
cd shortlink
npm install
```

### 2. Configure environment

Copy the example below and save it as `.env` in the project root:

```dotenv
PORT=3000
BASE_URL=http://localhost:3000
DB_PATH=./shortlink.db
```

| Variable   | Description                                                  | Default                 |
| ---------- | ------------------------------------------------------------ | ----------------------- |
| `PORT`     | Port the HTTP server listens on                              | `3000`                  |
| `BASE_URL` | Public base URL — used when building short URLs in responses | `http://localhost:3000` |
| `DB_PATH`  | Path to the SQLite database file                             | `./shortlink.db`        |

> If you deploy behind a domain (e.g. `https://go.example.com`), set `BASE_URL=https://go.example.com`.

### 3. Run in development

```bash
npm run dev
```

Uses `tsx watch` — the server restarts automatically on every file change. No compile step needed.

### 4. Build & run in production

```bash
npm run build   # compiles TypeScript → dist/
npm start       # runs dist/index.js with Node
```

---

## Seeder

The seeder inserts a collection of well-known public URLs into the database so you can immediately browse and test the app without creating links manually.

**Included seed links:**

| Short code | URL                              | Note               |
| ---------- | -------------------------------- | ------------------ |
| `/gh`      | https://github.com               |                    |
| `/yt`      | https://youtube.com              |                    |
| `/wiki`    | https://wikipedia.org            |                    |
| `/so`      | https://stackoverflow.com        |                    |
| `/npm`     | https://npmjs.com                |                    |
| `/mdn`     | https://developer.mozilla.org    |                    |
| `/reddit`  | https://reddit.com               |                    |
| `/tw`      | https://x.com                    |                    |
| `/ts`      | https://typescriptlang.org/docs  |                    |
| `/node`    | https://nodejs.org/docs          |                    |
| `/expr`    | https://expressjs.com/api        |                    |
| `/sqlite`  | https://sqlite.org/docs          |                    |
| `/deal1`   | https://news.ycombinator.com     | Expires in 1 hour  |
| `/deal2`   | https://dev.to                   | Expires in 1 hour  |
| `/canary`  | https://google.com/chrome/canary | Expires in 30 days |

### Run the seeder

```bash
# Insert seed data (skips codes that already exist)
npm run seed

# Wipe all links first, then re-seed from scratch
npm run seed:fresh
```

Sample output:

```
🌱 Running seeder…

  ✅  /gh      →  https://github.com
  ✅  /yt      →  https://youtube.com
  ✅  /wiki    →  https://wikipedia.org
  ...
  ✅  /deal1   →  https://news.ycombinator.com  (expires 2026-03-01 13:00:00)
  ⚠️   /reddit  skipped (already exists)

Done — inserted 14/15 entries. Total links in DB: 16
```

> The seeder uses `INSERT OR IGNORE`, so running it multiple times is safe and idempotent.

---

## API Reference

All endpoints return JSON. The base URL used in examples is `http://localhost:3000`.

---

### `POST /api/links`

**Create a short link.**

| Field        | Type     | Required | Description                                                  |
| ------------ | -------- | -------- | ------------------------------------------------------------ |
| `url`        | `string` | ✅       | The original long URL to shorten. Must be a valid URL.       |
| `customCode` | `string` | ❌       | Custom short alias (3–30 chars, alphanumeric + hyphens).     |
| `expiresIn`  | `number` | ❌       | Minutes from now until the link expires. Omit for no expiry. |

**Example — auto-generated code:**

```bash
curl -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html"}'
```

```json
{
  "id": 5,
  "code": "aBc3xYz",
  "original_url": "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html",
  "created_at": "2026-03-01 10:00:00",
  "expires_at": null,
  "short_url": "http://localhost:3000/aBc3xYz"
}
```

**Example — custom code with expiry:**

```bash
curl -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/trending", "customCode": "trending", "expiresIn": 1440}'
```

```json
{
  "id": 6,
  "code": "trending",
  "original_url": "https://github.com/trending",
  "created_at": "2026-03-01 10:00:00",
  "expires_at": "2026-03-02 10:00:00",
  "short_url": "http://localhost:3000/trending"
}
```

**Error responses:**

| Status | Reason                                                   |
| ------ | -------------------------------------------------------- |
| `400`  | Missing or invalid `url`, or invalid `customCode` format |
| `409`  | `customCode` is already taken                            |

---

### `GET /api/links`

**List all short links with visit counts.** Supports pagination.

| Query param | Type     | Default | Description                |
| ----------- | -------- | ------- | -------------------------- |
| `page`      | `number` | `1`     | Page number (1-based)      |
| `limit`     | `number` | `20`    | Results per page (max 100) |

**Example:**

```bash
curl "http://localhost:3000/api/links?page=1&limit=5"
```

```json
{
  "data": [
    {
      "id": 6,
      "code": "trending",
      "original_url": "https://github.com/trending",
      "created_at": "2026-03-01 10:00:00",
      "expires_at": "2026-03-02 10:00:00",
      "visit_count": 0,
      "short_url": "http://localhost:3000/trending"
    },
    {
      "id": 5,
      "code": "aBc3xYz",
      "original_url": "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html",
      "created_at": "2026-03-01 10:00:00",
      "expires_at": null,
      "visit_count": 3,
      "short_url": "http://localhost:3000/aBc3xYz"
    }
  ],
  "pagination": {
    "total": 6,
    "page": 1,
    "limit": 5,
    "totalPages": 2
  }
}
```

---

### `GET /api/links/:code`

**Get full detail for a single link**, including total visit count and the last 50 visit timestamps.

**Example:**

```bash
curl http://localhost:3000/api/links/aBc3xYz
```

```json
{
  "id": 5,
  "code": "aBc3xYz",
  "original_url": "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html",
  "created_at": "2026-03-01 10:00:00",
  "expires_at": null,
  "visit_count": 3,
  "recent_visits": [
    "2026-03-01 10:15:44",
    "2026-03-01 10:12:03",
    "2026-03-01 10:08:21"
  ],
  "short_url": "http://localhost:3000/aBc3xYz"
}
```

| Status | Reason                        |
| ------ | ----------------------------- |
| `404`  | No link with this code exists |

---

### `PUT /api/links/:code`

**Update the destination URL and/or expiry of an existing link.**

| Field       | Type     | Description                                 |
| ----------- | -------- | ------------------------------------------- |
| `url`       | `string` | New destination URL                         |
| `expiresIn` | `number` | Set a new expiry (minutes from now)         |
| `expiresIn` | `null`   | Remove the expiry (make the link permanent) |

**Example — change destination:**

```bash
curl -X PUT http://localhost:3000/api/links/trending \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/trending?since=weekly"}'
```

**Example — remove expiry:**

```bash
curl -X PUT http://localhost:3000/api/links/trending \
  -H "Content-Type: application/json" \
  -d '{"expiresIn": null}'
```

Returns the updated link object.

| Status | Reason                                     |
| ------ | ------------------------------------------ |
| `400`  | Invalid `url` or invalid `expiresIn` value |
| `404`  | No link with this code exists              |

---

### `DELETE /api/links/:code`

**Delete a link and all its visit history.**

```bash
curl -X DELETE http://localhost:3000/api/links/trending
```

Returns `204 No Content` on success. All visit records for this link are also removed (SQLite foreign key cascade).

| Status | Reason                        |
| ------ | ----------------------------- |
| `204`  | Successfully deleted          |
| `404`  | No link with this code exists |

---

## How the Redirect Works

When a user visits a short URL (e.g. `http://localhost:3000/aBc3xYz`), the following happens in order:

```
Browser → GET /aBc3xYz
               │
               ▼
     1. Look up code in DB
               │
       ┌───────┴────────┐
     Found?           Not found
       │                 │
       ▼                 ▼
   2. Check expiry    404 Not Found
       │
   ┌───┴────┐
Expired?  Not expired
   │           │
   ▼           ▼
410 Gone   3. INSERT into visits table
               (link_id, visited_at = NOW())
               │
               ▼
           4. HTTP 302 → Location: <original_url>
               │
               ▼
         Browser follows redirect
         to the original destination
```

**Key details:**

- **302 (Temporary Redirect)** is used intentionally instead of 301 (Permanent). This forces the browser to re-request the server on every visit, ensuring every click is counted. A 301 would be cached by the browser and clicks would never reach the server.
- **Visit logging** happens before the redirect response is sent. Each visit row stores only the `link_id` and `visited_at` timestamp — no IP or user-agent is stored.
- **Expiry check** is done at redirect time (not at creation time). A link is considered expired when `expires_at` (stored as UTC) is in the past.
- **Cascade delete**: when you delete a link via `DELETE /api/links/:code`, SQLite's foreign key constraint automatically removes all related visit records.

**Controller location:** [`src/controllers/redirect.controller.ts`](src/controllers/redirect.controller.ts)

---

## What to Prepare Before Shortening a URL

Before making your first API call to create a short link, check the following:

### 1. The app is running

```bash
npm run dev     # development (hot reload)
# or
npm start       # production (requires `npm run build` first)
```

The server must be listening before any requests can be made.

### 2. The `.env` file is configured

The `BASE_URL` variable determines the prefix of every short URL returned by the API. If it's wrong, the `short_url` in responses will point to the wrong address.

```dotenv
BASE_URL=https://go.yourdomain.com   # production
BASE_URL=http://localhost:3000        # local development
```

### 3. The destination URL is valid and absolute

The API validates URLs using the WHATWG `URL` constructor. The following will be rejected:

- `example.com` — missing scheme → **invalid**
- `/path/only` — relative URL → **invalid**
- `ftp://example.com` — technically valid, but ensure your intent matches

Valid examples:

- `https://example.com`
- `https://github.com/user/repo?tab=readme`
- `http://192.168.1.100:8080/dashboard`

### 4. Your custom code (if used) meets these rules

- Minimum **3 characters**, maximum **30 characters**
- Only letters (`a-z`, `A-Z`), digits (`0-9`), and hyphens (`-`)
- Must not already be taken — the API returns `409 Conflict` if it is

### 5. Understand `expiresIn` (optional)

- Value is in **minutes**
- `expiresIn: 60` → expires in 1 hour
- `expiresIn: 1440` → expires in 24 hours (1 day)
- `expiresIn: 43200` → expires in 30 days
- Omit `expiresIn` entirely (or don't include the field) → **never expires**
- Once expired, visiting the short link returns `410 Gone` — but the record stays in the DB and can be updated via `PUT`

---

> Built with Express · TypeScript · better-sqlite3 · SQLite
