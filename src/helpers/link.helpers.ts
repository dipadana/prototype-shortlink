import type { Link } from '../types';

/** Regex for validating user-supplied custom short codes. */
export const CUSTOM_CODE_RE = /^[a-zA-Z0-9-]{3,30}$/;

/**
 * Returns true if the link has an expiry date that has already passed.
 */
export function isExpired(link: Link): boolean {
  if (!link.expires_at) return false;
  // SQLite stores as UTC without 'Z'; append it before parsing
  return new Date(link.expires_at + 'Z') <= new Date();
}

/**
 * Converts a duration in minutes into a UTC datetime string compatible with
 * SQLite's datetime() format: "YYYY-MM-DD HH:MM:SS".
 */
export function expiresAtFromMinutes(minutes: number): string {
  const d = new Date(Date.now() + minutes * 60 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}
