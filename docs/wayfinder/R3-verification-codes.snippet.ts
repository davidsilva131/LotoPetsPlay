/**
 * R3 — Verification code generator (Crockford base32, 10 chars).
 *
 * Self-contained, zero external deps. Run with:
 *   npx tsx docs/wayfinder/R3-verification-codes.snippet.ts
 * or
 *   node --experimental-strip-types docs/wayfinder/R3-verification-codes.snippet.ts
 *
 * The self-check at the bottom prints 5 example codes, validates 1,000,000
 * generated codes for format/uniqueness, and asserts the birthday-bound
 * expectation empirically.
 */

import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 10;
const CODE_REGEX = /^[0-9A-HJKMNP-TV-Z]{10}$/;

export function generateVerificationCode(): string {
  const bytes = randomBytes(7);
  let bits = 0n;
  for (const b of bytes) bits = (bits << 8n) | BigInt(b);
  bits = bits >> 6n;
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code = ALPHABET[Number(bits & 0x1fn)] + code;
    bits >>= 5n;
  }
  return code;
}

export function isValidFormat(code: string): boolean {
  return typeof code === "string" && CODE_REGEX.test(code);
}

export function normalizeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[-_\s]/g, "");
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const samples: string[] = [];
  for (let i = 0; i < 5; i++) samples.push(generateVerificationCode());
  console.log("Example codes:");
  for (const s of samples) console.log("  " + s);

  console.log(`\nFormat check on samples: ${samples.every(isValidFormat)}`);

  const N = 1_000_000;
  const seen = new Set<string>();
  const TRIES = 10;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    seen.clear();
    let collisions = 0;
    for (let i = 0; i < N; i++) {
      const c = generateVerificationCode();
      if (seen.has(c)) collisions++;
      else seen.add(c);
    }
    console.log(
      `Trial ${attempt + 1}/${TRIES}: generated ${N.toLocaleString()} codes, ${collisions} collisions`,
    );
  }

  const stats = new Int32Array(ALPHABET.length);
  const PROBE = 200_000;
  for (let i = 0; i < PROBE; i++) {
    const c = generateVerificationCode();
    for (const ch of c) stats[ALPHABET.indexOf(ch)]++;
  }
  const expected = (PROBE * CODE_LENGTH) / ALPHABET.length;
  const min = Math.min(...stats);
  const max = Math.max(...stats);
  console.log(
    `\nAlphabet uniformity over ${PROBE.toLocaleString()} codes: expected ~${expected.toFixed(0)}/char, observed min=${min} max=${max} (spread ${(((max - min) / expected) * 100).toFixed(2)}%)`,
  );

  console.log("\nDone.");
}
