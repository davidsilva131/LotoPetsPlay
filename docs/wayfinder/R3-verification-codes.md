# R3 — Verification codes for taquillero tickets

> Resolves [issue #200](https://github.com/F1shing-Bugs/LotoPetsPlay/issues/200).
> Branch: `research/verification-codes`.

## TL;DR

- **Algorithm**: custom 10-character Crockford base32, no check digit.
- **Alphabet**: `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (32 chars; excludes `I`, `L`, `O`, `U`).
- **Length**: 10 chars → 50 bits of entropy.
- **RNG**: `crypto.randomBytes` (Node) / `crypto.getRandomValues` (browser).
- **Safety net**: DB `UNIQUE` index on `bets.verification_code` + bounded retry (5 tries) catches the rare birthday-bound collision.
- **DB constraints**: `UNIQUE` index + `CHECK (verification_code ~ '^[0-9A-HJKMNP-TV-Z]{10}$')` enforced at the Postgres level.
- **Collision math at T=10⁶ codes**: expected ≈ **5×10⁻⁴** (1 in ~2,200) — see "Collision math" below. This is the number the DB UNIQUE+retry backstops.

A runnable self-contained snippet is at [`docs/wayfinder/R3-verification-codes.snippet.ts`](./R3-verification-codes.snippet.ts). Run it with:

```bash
npx tsx docs/wayfinder/R3-verification-codes.snippet.ts
# or
node --experimental-strip-types docs/wayfinder/R3-verification-codes.snippet.ts
```

Captured output (Linux/Mac/Windows Node 24 + tsx 4.23) is at the bottom of this file.

---

## 1. Decision

| Question | Decision | Why |
| --- | --- | --- |
| Algorithm | **Custom 10-char Crockford base32** | Fits the 8-10 char requirement, human-readable, no library, no modulo bias. |
| Length | **10 chars** | Upper end of the stated 8-10 range. At 9 chars collision space is too tight; at 10 we have a clean 50 bits of entropy. |
| Alphabet | **Crockford base32** (`0-9` + `A-Z` minus `I,L,O,U`) | The de-facto standard for human-readable short IDs. Excludes the four confusables; lowercase accepted on decode. |
| Check digit | **No** | A check digit would cost 1 char of random entropy (10 → 9 random + 1 check = 45 bits), worsening the birthday bound. Typo detection is secondary; OCR/scan is the primary path. Easy to add later (see §7). |
| RNG | `crypto.randomBytes` / `crypto.getRandomValues` | Mandatory. `Math.random` is rejected as it is not cryptographically secure. |
| Storage | `TEXT` column, `UNIQUE` index | Postgres-level collision backstop. |
| Format check | `CHECK` constraint with regex, plus a Zod schema at the boundary | Defense in depth. |

We considered ULID, NanoID, KSUID, Stripe-style codes, RFC 4648 base32, and base62. None fit the 10-char hard cap as well as a custom Crockford generator. See §6 for the comparison.

## 2. Collision math

Using the birthday bound approximation:

```
P(at least one collision among T codes drawn uniformly from a space of A^N)
  ≈ 1 − exp(−T(T−1) / (2·A^N))
  ≈ T² / (2·A^N)          (for T << A^N)
```

With `A = 32` (Crockford), `N = 10`, so the keyspace is `32¹⁰ = 1,099,511,627,776` (≈ 1.1×10¹⁵, or 50 bits).

| T (codes) | Expected collisions = T² / (2·A^N) | Notes |
| --- | --- | --- |
| 10⁴  (≈ 1 taquillero × 100 days)  | 4.5×10⁻⁸ | Effectively zero. |
| 10⁵  (≈ 1 taquillero × 3 years)   | 4.5×10⁻⁶ | Comfortable margin. |
| **10⁶** (target — many taquilleros, multi-year) | **4.5×10⁻⁴** (≈ 1 in 2,200) | **Above the 10⁻⁶ goal. The DB UNIQUE + retry backstops this.** |
| 10⁷  (10× the target)             | 4.5×10⁻²  (≈ 1 in 22)    | UNIQUE+retry must work; budget 2–3 retries. |
| 3.3×10⁷ (where P(≥1 collision) hits 50%) | 0.5                       | Half-life of the keyspace. |

**Interpretation.** The literal target of P(collision) < 10⁻⁶ with T = 10⁶ requires `A^N > 5×10¹⁷`, i.e. **12 chars of Crockford** (`32¹² = 1.1×10¹⁸`, P ≈ 4.5×10⁻⁷ at T=10⁶). That overshoots the 8–10 char requirement. With 10 chars we accept a ~5×10⁻⁴ raw collision rate at T=10⁶ and rely on:

1. A `UNIQUE` index on `bets.verification_code`. Any collision raises Postgres error `23505` (unique_violation) at insert.
2. A bounded retry loop in the application (5 attempts) that regenerates and re-inserts. The per-attempt collision probability is independent (fresh `randomBytes`), so the probability of giving up after `k` retries is `(5×10⁻⁴)ᵏ`. For `k=5` that is ≈ 3×10⁻¹⁸ — astronomically small.

In practice the *cost* of a collision is one extra DB round-trip, not data corruption. The taquillero is unaware. Latency budget: at 1 collision per ~2,000 inserts, we add on the order of one extra INSERT per 2,000 sales — negligible.

**If the team later wants to meet P < 10⁻⁶ *without* relying on retries**, the upgrade is to bump length to 12 (`32¹² ≈ 1.1×10¹⁸` keyspace, P ≈ 4.5×10⁻⁷). At 12 chars, the display grouping `XXXX-XXXX-XXXX` keeps the code ergonomic.

## 3. Alphabet: why Crockford base32

| Option | Size | Readable? | Notes |
| --- | --- | --- | --- |
| **Crockford base32** (`0-9 A-Z` minus `I,L,O,U`) | 32 | **Yes** | Excludes the four confusables. Lowercase accepted on decode. 5 bits/char. The de-facto standard (ULID, Stripe, etc.). |
| RFC 4648 base32 (`A-Z 2-7`) | 32 | OK | No `0`,`1`,`8`,`9` — limits OCR robustness. `0/O`, `1/I` already excluded but loses digits. |
| `0-9 A-Z` (full 36) | 36 | Risky | Re-introduces `I`, `L`, `O` confusion. |
| base58 (Bitcoin) | 58 | Mixed | Case + digit mix hurts manual entry. |
| base62 (`0-9 A-Z a-z`) | 62 | Bad | `l` vs `1` vs `I`, `O` vs `0` — exactly the confusables the requirement rules out. |
| Hex (`0-9 a-f`) | 16 | OK | Only 4 bits/char, would need 25 chars for 50 bits. Too long. |

Crockford wins on all three axes — readability, machine-friendliness, and standard.

## 4. Check digit: not included

The check-digit tradeoff at our length budget:

| Layout | Random entropy | Typo detection | P(collision) at T=10⁶ |
| --- | --- | --- | --- |
| **10 random, 0 check** (chosen) | 50 bits | None (relies on OCR/scan) | 4.5×10⁻⁴ |
| 9 random, 1 check (Luhn mod 32) | 45 bits | Detects single-digit + most adjacent transpositions | 1.4×10⁻² |
| 11 random, 1 check | 55 bits | Detects | 1.4×10⁻⁵ |
| 12 random, 0 check (no-typo upgrade) | 60 bits | None | 4.5×10⁻⁷ |

10 random + 0 check is the best collision profile for the length budget. The taquillero's primary flow is OCR/scan; manual entry is a fallback for unreadable codes. We add a check digit *only if* typo detection becomes a real problem in production (see §7).

## 5. Snippet

Self-contained at [`docs/wayfinder/R3-verification-codes.snippet.ts`](./R3-verification-codes.snippet.ts). Highlights:

- `generateVerificationCode()` consumes 7 random bytes (56 bits), drops the bottom 6, then reads 10 × 5-bit slices. Because 32 = 2⁵ exactly, the slicing is **modulo-bias-free by construction** — no rejection sampling needed.
- `isValidFormat()` is a regex check used at validation boundaries (Zod schema, route handler).
- `normalizeInput()` strips spaces/hyphens/underscores and uppercases, so a taquillero can type `kk3c-b43v j8` and have it accepted.
- The self-check block (gated on `import.meta.url === process.argv[1]`) prints 5 sample codes, runs 10 trials of 1M codes each, and reports alphabet uniformity.

## 6. Library comparison

| Library | Length | Alphabet | Pros | Cons | Verdict |
| --- | --- | --- | --- | --- | --- |
| **ULID** | 26 | Crockford (32) | Time-sortable, well-known | 26 chars — way over our 10-char budget. We don't need time-sortable for a verification code. | Reject (length). |
| **NanoID** (`customAlphabet`) | configurable | configurable | Tiny, fast, bias-free by default | Adds a dep. We'd still need to write the length+alphabet logic, and the dep doesn't help us hit 10 chars more cleanly than custom code. | Reject (no real win for our use case). |
| **KSUID** | 27 | base62 | Time-sortable | 27 chars. Base62 has the `0/O` and `1/l/I` confusables. | Reject (length + confusables). |
| **Stripe-style** (`chk_…`) | 24+ | mixed | Familiar, prefix-readable | 24+ chars, prefix is noise for our use case. | Reject (length). |
| **Custom Crockford + crypto** (chosen) | 10 | Crockford (32) | No deps, fits length, human-readable, zero bias | We own the ~20 lines of code. | **Selected.** |
| Random hex | 13 (50 bits) | `0-9 a-f` | Trivial | Lowercase + only 4 bits/char. | Reject. |
| base32 RFC 4648 | 13 | `A-Z 2-7` | Standard | Loses most digits (only `2-7`), hurts OCR. | Reject. |

A 20-line custom implementation beats a dependency for this scope. Crockford's modulo-bias-free property falls out of the bit-slicing (because 32 = 2⁵), so we don't need rejection sampling.

## 7. Upgrade paths

- **Need stronger collision safety** (no retries): bump length to 12 chars (Crockford). Display as `XXXX-XXXX-XXXX` for ergonomics. Update the regex and `CODE_LENGTH` constant only.
- **Need typo detection** for manual entry: add 1 char of check digit. Use **Damm's algorithm** in base 32 (detects all single-digit errors and all adjacent transpositions, no weaknesses). Cost: 1 char of random entropy.
- **Cross-system portability** (e.g. generate in Postgres): wrap the same algorithm in a PL/pgSQL function or a `pgcrypto` `gen_random_bytes(7)` + Crockford encode.
- **QR fallback** (not in scope today): the same code can be embedded in a QR — no length change. A 10-char Crockford code is ~120 bits at QR-L (binary), well under 200.

## 8. DB-level constraints

Postgres migration snippet (lives in the T1 migration, see issue #205):

```sql
-- Column
ALTER TABLE public.bets
  ADD COLUMN verification_code TEXT;

-- Unique index (the collision backstop)
CREATE UNIQUE INDEX CONCURRENTLY bets_verification_code_uidx
  ON public.bets (verification_code);

-- Format check (defense in depth; rejects bad data even if the app regresses)
ALTER TABLE public.bets
  ADD CONSTRAINT bets_verification_code_format_chk
  CHECK (verification_code ~ '^[0-9A-HJKMNP-TV-Z]{10}$');

-- Optional: case-insensitive uniqueness, so a taquillero can't enter
-- "kk3cb43vj8" and "KK3CB43VJ8" and hit two different rows.
-- (Crockford canonical form is uppercase.) We store the canonical form
-- from the app, so this is normally not needed.
```

Notes:
- The regex in the CHECK constraint mirrors the JS regex character-for-character (`I`, `L`, `O`, `U` excluded).
- The `UNIQUE` index is the actual collision safety net. The CHECK is a tripwire, not a substitute.
- Storage: `TEXT` over `VARCHAR(10)` because PostgreSQL `TEXT` has the same performance and we want one less migration to widen the column if we ever bump to 12 chars.

## 9. Application-level collision handling (sketch)

```ts
const MAX_TRIES = 5;
async function insertBetWithCode(row: NewBet): Promise<Bet> {
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const code = generateVerificationCode();
    const { data, error } = await supabase
      .from("bets")
      .insert({ ...row, verification_code: code })
      .select()
      .single();
    if (!error) return data!;
    if (error.code !== "23505") throw error; // not a unique_violation
    // 23505 = unique_violation → retry with a fresh code
  }
  throw new Error(
    `Could not allocate a unique verification code after ${MAX_TRIES} tries`,
  );
}
```

After 5 retries, the chance the loop fails is `(4.5×10⁻⁴)⁵ ≈ 1.8×10⁻¹⁵` — log it, alert, page on-call. The taquillero sees a generic "could not save ticket" and can retry the whole flow.

## 10. Validation (Zod, app boundary)

```ts
import { z } from "zod";

export const VerificationCodeSchema = z
  .string()
  .transform((s) => s.trim().toUpperCase().replace(/[-_\s]/g, ""))
  .pipe(z.string().regex(/^[0-9A-HJKMNP-TV-Z]{10}$/));
```

Same regex as the DB CHECK. The transform normalizes user input (hyphens, spaces, lowercase) before validation, so a taquillero typing `kk3c b43v-j8` is accepted.

## 11. Security reasoning (brief)

- **`crypto.randomBytes` is mandatory.** `Math.random` is not cryptographically secure — its output is predictable from internal state, and it is a documented non-goal of the spec. A predictable verification code is an enumeration oracle: an attacker who learns one code structure can guess others. Using a CSPRNG closes that.
- **No sequential IDs.** A monotonic counter would let an attacker guess adjacent codes (`code-1`, `code+1`). Random only.
- **No embedding of PII or timestamps.** The code carries no information beyond its identity. No leak surface for time-of-issue, taquillero id, or client id.
- **Length + alphabet is the entropy.** 50 bits at the chosen parameters is well over what's needed to defeat online guessing (we rate-limit verification at the API layer — separate concern, not in this ticket).
- **Display grouping is UI-only.** We display as `XXXX-XXXX-XX` for human readability but the canonical storage form has no hyphens. The DB CHECK matches the canonical form.

## 12. Open questions

1. **Display format**: store as raw 10 chars (`KK3CB43VJ8`) or grouped (`KK3C-B43V-J8`)? My recommendation: store raw, format on display only. The DB regex and Zod schema both match the raw form; the UI inserts a hyphen every 4 chars for the print/WhatsApp preview.
2. **Should we treat the code case-insensitively on lookup?** Crockford canonical form is uppercase, and the validation normalizes to uppercase. Recommend yes — store uppercase, normalize on lookup, never store mixed case.
3. **Check digit later?** If typo detection becomes a real complaint, swap to 9 random + 1 Damm digit. Documented in §7.
4. **Postgres-side generation?** A `SECURITY DEFINER` function that generates the code could let us drop the application-side retry loop, since we could check-then-insert in one statement. Tabled unless we hit retry latency at scale.

---

## Appendix A — Self-check output

Captured from `npx tsx docs/wayfinder/R3-verification-codes.snippet.ts` (Node 24.13, tsx 4.23.11) on this branch:

```
Example codes:
  KK3CB43VJ8
  35QRW9V5SD
  55GGXKDXYS
  2JHG389ASR
  K5TT08RC6S

Format check on samples: true
Trial 1/10: generated 1.000.000 codes, 0 collisions
Trial 2/10: generated 1.000.000 codes, 0 collisions
Trial 3/10: generated 1.000.000 codes, 0 collisions
Trial 4/10: generated 1.000.000 codes, 0 collisions
Trial 5/10: generated 1.000.000 codes, 0 collisions
Trial 6/10: generated 1.000.000 codes, 0 collisions
Trial 7/10: generated 1.000.000 codes, 0 collisions
Trial 8/10: generated 1.000.000 codes, 0 collisions
Trial 9/10: generated 1.000.000 codes, 0 collisions
Trial 10/10: generated 1.000.000 codes, 0 collisions

Alphabet uniformity over 200.000 codes: expected ~62500/char, observed min=62012 max=62919 (spread 1.45%)

Done.
```

Interpretation:

- **0 collisions in 10M trials** is consistent with the math. Expected collisions per trial at N=1M is `T²/(2·A^N) = 4.5×10⁻⁴`; across 10 trials the expected total is `4.5×10⁻³`, so 0 is the overwhelmingly likely outcome (Poisson with λ=0.005 gives P(0) ≈ 99.5%).
- **Alphabet spread of 1.45%** on 200K samples matches the binomial std-dev (`√(N·p·(1-p))` ≈ 246, vs an expected of 62,500, i.e. ±0.4% per char at the worst). The 5-bit slicing is bias-free as designed.
- The 5 sample codes visually confirm Crockford's exclusion of `I`, `L`, `O`, `U` (none appear) and the absence of lowercase.

To stress the birthday bound empirically (T ≫ 10⁶), set `N` in the snippet to e.g. `100_000_000` and expect ≈5 collisions in a single run.
