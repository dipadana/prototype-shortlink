import { Request, Response, NextFunction } from 'express';
import { isExpired } from '../helpers/link.helpers';
import { stmtGetLinkByCode, stmtInsertVisit } from '../models/link.model';

// ─── GET /:code ───────────────────────────────────────────────────────────────

/**
 * Look up a short code, log the visit, and 302-redirect to the original URL.
 * Returns 410 Gone if the link has expired, 404 if the code doesn't exist.
 */
export function redirectToUrl(req: Request, res: Response, next: NextFunction): void {
  try {
    const code = req.params['code'] as string;
    const link = stmtGetLinkByCode.get(code);

    if (!link) {
      res.status(404).json({ error: 'Short link not found' });
      return;
    }

    if (isExpired(link)) {
      res.status(410).json({
        error: 'This link has expired',
        expired_at: link.expires_at,
      });
      return;
    }

    stmtInsertVisit.run(link.id);
    res.redirect(302, link.original_url);
  } catch (err) {
    next(err);
  }
}
