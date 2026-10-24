# Brief 1: add `checking your browser` to BOT_CHECK_TOKENS

## 1. Goal

Implement plan decisions D1, D3: add exactly `'checking your browser'` to `BOT_CHECK_TOKENS` in `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, appended after `'verify you are human'`. Nothing else in the file changes; `probe-source.ts` is untouched.

## 2. Acceptance criteria

1. `BOT_CHECK_TOKENS` reads `['attention required', 'just a moment', 'verify you are human', 'checking your browser']` — order preserved, one token added, zero existing tokens moved or reworded.
2. The committed test `2xx reCAPTCHA interstitial title halts POOLS_SOURCE_REJECTED naming the url with reason bot-check:checking your browser` in `test/build-pools.test.ts` turns green: exit 1, `HALT: POOLS_SOURCE_REJECTED:` naming the url with `-> bot-check:checking your browser`, zero writes.
3. The committed test `reCAPTCHA article title builds and keeps the fetched title in citations.json` stays green.
4. Every existing test in the file stays green, unchanged.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` lines ~145–170: `BOT_CHECK_TOKENS`, `ERROR_PAGE_TOKENS`, `citationRejection`, `assertCitationsAccepted`. The pattern to copy is the existing token literal — a lowercase plain string in the array.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` describe `probe-gated citation rejection (plan D2/D3/D4)` — the already-committed planned tests you run, never edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` only.
- Change: append `'checking your browser'` as the fourth element of `BOT_CHECK_TOKENS`. The comment on it mentions Plan D4 — leave it as is or extend minimally if the file's comment style warrants; do not restructure.
- Interfaces unchanged: `main(argv, stdout, stderr)`, `HaltError`, halt detail `url -> bot-check:<token>`.
- No prerequisite chunks; no shared test resource. Sibling unit U2 edits a different file in its own worktree.

## 5. Do-not, reasons and exceptions

- Do not add other tokens or change `citationRejection` order — the locked design (Q1=1a) adds exactly one token; wider lists risk false rejects. Exception: none without a revised brief.
- Do not edit `probe-source.ts` — design Q2 rejected a probe verdict field. Exception: none.
- Do not edit any test file — tests are committed and owned by A; a red or wrong test after your correct code is a mismatch return, not a test fix. Exception: a revised brief authorizing it.
- Do not touch `search-pools-citations.md` or `build-pools-file.md` — owned by U2 / out of scope. Exception: none.
- Do not widen matching to body, URL, or exact-title comparison — locked as substring on `fetched_title`. Exception: none.

Restated: scope is one array element; return a mismatch with evidence instead of changing scope, interfaces, or tests.

## 6. Ordered steps

1. Open `scripts/build-pools.ts`, locate `BOT_CHECK_TOKENS` (line ~149), append `'checking your browser'`. (Criterion 1.)
2. Install dependencies in this worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
3. Run the targeted commands in section 7; all must be green. (Criteria 2–4.)
4. Commit only `scripts/build-pools.ts` with message `fix(build-pools): reject bot-walled citations whose fetched title says checking your browser` (or equivalent). Return the commit id.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run through `akrogon run-check`, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'probe-rejection' -- bun test -t 'reCAPTCHA' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `akrogon run-check --name 'build-pools-file' -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — expect the `step 7` doc test in this file to FAIL; that is U2's unit, not yours. Everything else must pass.

## 8. Done-when, evidence and report

Done when: criterion 1 holds in the file, the two reCAPTCHA tests pass, every non-step7 test passes, the commit exists, and the report below is filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
