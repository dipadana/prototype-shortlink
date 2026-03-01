import crypto from 'crypto';
import db from '../db';

const CODE_LENGTH = 7;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomCode(): string {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  return Array.from(bytes)
    .map((b) => ALPHABET[b % ALPHABET.length])
    .join('');
}

const checkCode = db.prepare<[string], { code: string }>(
  'SELECT code FROM links WHERE code = ?'
);

/**
 * Generate a unique short code that does not already exist in the DB.
 * Re-rolls on collision (extremely unlikely).
 */
export function generateUniqueCode(): string {
  let code: string;
  do {
    code = randomCode();
  } while (checkCode.get(code) !== undefined);
  return code;
}
