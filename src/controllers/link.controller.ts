import { Request, Response, NextFunction } from 'express';
import { generateUniqueCode } from '../utils/generateCode';
import { CUSTOM_CODE_RE, expiresAtFromMinutes } from '../helpers/link.helpers';
import {
  stmtInsertLink,
  stmtGetLinkByCode,
  stmtListLinks,
  stmtCountLinks,
  stmtGetLinkDetail,
  stmtGetRecentVisits,
  stmtUpdateLink,
  stmtDeleteLink,
} from '../models/link.model';
import type { Link, LinkDetail, CreateLinkBody, UpdateLinkBody } from '../types';

// ─── POST /api/links ─────────────────────────────────────────────────────────

/**
 * Create a new short link.
 * Body: { url: string, customCode?: string, expiresIn?: number (minutes) }
 */
export function createLink(req: Request, res: Response, next: NextFunction): void {
  try {
    const body = req.body as CreateLinkBody;
    const { url, customCode, expiresIn } = body;

    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: '`url` is required' });
      return;
    }

    try {
      new URL(url);
    } catch {
      res.status(400).json({ error: 'Invalid URL format' });
      return;
    }

    let code: string;

    if (customCode !== undefined) {
      if (typeof customCode !== 'string' || !CUSTOM_CODE_RE.test(customCode)) {
        res
          .status(400)
          .json({ error: 'customCode must be 3-30 alphanumeric characters or hyphens' });
        return;
      }
      if (stmtGetLinkByCode.get(customCode)) {
        res.status(409).json({ error: `Code "${customCode}" is already taken` });
        return;
      }
      code = customCode;
    } else {
      code = generateUniqueCode();
    }

    const expires_at =
      typeof expiresIn === 'number' && expiresIn > 0
        ? expiresAtFromMinutes(expiresIn)
        : null;

    stmtInsertLink.run(code, url, expires_at);

    const link = stmtGetLinkByCode.get(code) as Link;
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';

    res.status(201).json({ ...link, short_url: `${baseUrl}/${link.code}` });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/links ──────────────────────────────────────────────────────────

/**
 * List all short links with visit counts.
 * Query: ?page=1&limit=20
 */
export function listLinks(req: Request, res: Response, next: NextFunction): void {
  try {
    const page = Math.max(1, parseInt(req.query['page'] as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query['limit'] as string) || 20));
    const offset = (page - 1) * limit;

    const links = stmtListLinks.all(limit, offset);
    const { total } = stmtCountLinks.get() as { total: number };
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';

    res.json({
      data: links.map((l) => ({ ...l, short_url: `${baseUrl}/${l.code}` })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/links/:code ────────────────────────────────────────────────────

/**
 * Get details of a single link: metadata, visit count, and recent visit timestamps.
 */
export function getLinkDetail(req: Request, res: Response, next: NextFunction): void {
  try {
    const code = req.params['code'] as string;
    const link = stmtGetLinkDetail.get(code);

    if (!link) {
      res.status(404).json({ error: 'Link not found' });
      return;
    }

    const recentVisits = stmtGetRecentVisits.all(link.id).map((v) => v.visited_at);
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';
    const detail: LinkDetail = { ...link, recent_visits: recentVisits };

    res.json({ ...detail, short_url: `${baseUrl}/${link.code}` });
  } catch (err) {
    next(err);
  }
}

// ─── PUT /api/links/:code ────────────────────────────────────────────────────

/**
 * Update the original URL and/or expiration of a link.
 * Body: { url?: string, expiresIn?: number | null }
 *   expiresIn = null → remove expiration
 *   expiresIn = N    → set expiration to N minutes from now
 */
export function updateLink(req: Request, res: Response, next: NextFunction): void {
  try {
    const code = req.params['code'] as string;
    const link = stmtGetLinkByCode.get(code);

    if (!link) {
      res.status(404).json({ error: 'Link not found' });
      return;
    }

    const body = req.body as UpdateLinkBody;

    let newUrl = link.original_url;
    if (body.url !== undefined) {
      if (typeof body.url !== 'string') {
        res.status(400).json({ error: '`url` must be a string' });
        return;
      }
      try {
        new URL(body.url);
      } catch {
        res.status(400).json({ error: 'Invalid URL format' });
        return;
      }
      newUrl = body.url;
    }

    let newExpiresAt = link.expires_at;
    if ('expiresIn' in body) {
      if (body.expiresIn === null) {
        newExpiresAt = null;
      } else if (typeof body.expiresIn === 'number' && body.expiresIn > 0) {
        newExpiresAt = expiresAtFromMinutes(body.expiresIn);
      } else {
        res.status(400).json({ error: '`expiresIn` must be a positive number or null' });
        return;
      }
    }

    stmtUpdateLink.run(newUrl, newExpiresAt, link.id);

    const updated = stmtGetLinkByCode.get(code) as Link;
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';
    res.json({ ...updated, short_url: `${baseUrl}/${updated.code}` });
  } catch (err) {
    next(err);
  }
}

// ─── DELETE /api/links/:code ─────────────────────────────────────────────────

/**
 * Delete a link and all its visit logs (cascade handled by SQLite FK).
 */
export function deleteLink(req: Request, res: Response, next: NextFunction): void {
  try {
    const code = req.params['code'] as string;
    const link = stmtGetLinkByCode.get(code);

    if (!link) {
      res.status(404).json({ error: 'Link not found' });
      return;
    }

    stmtDeleteLink.run(code);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
