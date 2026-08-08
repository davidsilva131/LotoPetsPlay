#!/usr/bin/env bash
# verify-schema-sync.sh — exits 0 if `supabase db pull --linked` produces no
# drift in supabase/migrations/. Exits non-zero (prints the diff) otherwise.
# T1.4 spec: this script is the operational guarantee that the local migration
# snapshot matches the live remote schema.
# ponytail: plain `git diff --exit-code` against the migrations dir — no clever
# plumbing. Add a "compare with previous HEAD" check when we need a PR gate.

set -euo pipefail

supabase db pull --linked >/dev/null

# `git diff --exit-code` exits 1 on diff, 0 on no diff; ||true keeps `set -e`
# from aborting before we print the message below.
diff_output=$(git diff --exit-code -- supabase/migrations/ || true)
if [[ -n "$diff_output" ]]; then
  echo "verify-schema-sync: drift detected. Re-run after reviewing the diff:" >&2
  echo "$diff_output" >&2
  exit 1
fi

echo "verify-schema-sync: supabase/migrations/ matches remote."
