# Baseline gate record - 2026-07-02

Run against worktree `polish-hooks-tests` at branch point `a2895e85` (identical to control-root main), before any test edit.

## Gate results

- `hooks:typecheck` - PASS (exit 0)
- `hooks:parity` - PASS (32 passed, 0 failed, exit 0)
- `hooks:selftest` - FAIL (exit 1), one pre-existing failure, see below
- `framework:verify` - fails through the same embedded `hooks:selftest` failure (recorded at close-out)

## Pre-existing failure (not introduced by this leaf, reproduced on the clean control root at main HEAD)

- File: `.claude/hooks/tests/test-library-injection.ts`
- Test: `dev-build-astro legacy injection remains byte-equivalent`
- Cause: the live injected library content now carries `https://www.googletagmanager.com` in the CSP `style-src` directive (landed with the recent `improve-integrations` merge) while the test's frozen expected snapshot does not (first divergence at snapshot char 48923; expected 150872 chars, actual 150905).
- This leaf's contract freezes all expected values byte-for-byte, so the stale snapshot cannot be repaired here. Recorded as a deferred finding for the leaf that owns `test-library-injection.ts` expectations.
- Gate posture for this leaf: the failure set before and after conversion must be identical (exactly this one test), and every other selftest file must exit 0.

## Stdout gate (consumer grep)

Repo-wide search for consumers of test stdout: no CI configs present (no `.github/`), `package.json` chains scripts with `&&` (exit-code only), `skill-registry.ts selftest` is that CLI's own subcommand, and no script pipes or pattern-matches selftest output (`✓`/`[PASS]`).
Result: **no consumer found** - uniform `test()` output from the shared harness is authorized (one parity note; per-file stdout shape is not preserved).
