# Unit 1 brief: contract derivation

## 1. Goal

Implement plan decisions D1 and D2: one exported `deriveRankingLabel` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, consumed by `parseRanking` and `validateDossierRanking`. Fixes the #528/#539 failure where a frozen dossier with a custom label-less criterion, or a stored label byte-equal to its criterion, halts `PROVIDERS_SCHEMA_INVALID` or prints the raw criterion.

## 2. Acceptance criteria

The planned tests (already committed on the leaf branch, red on base) pass:

- `parseRanking` on `criterion: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories'` with no label returns label `treatment menu breadth`.
- A stored `label` byte-equal to `criterion` derives (custom → identifier head with spaces; `google_rating` → `Google rating`; `google_review_count` → `number of Google reviews`).
- A stored label that differs by one character, or a stored label on a headless criterion, is kept trimmed.
- `parseRanking` and `loadProvidersDossier` halt `PROVIDERS_SCHEMA_INVALID` when the criterion has no identifier head (`'42 treatment categories'`), with or without a byte-equal stored label; the loader halt message still names the dossier path, the geography cause and the criterion.
- A stored label that is not byte-equal loads/keeps verbatim (trimmed); blank stored labels still fail schema validation.
- No behavior change for Google criteria label-less loads.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `DossierRanking` (~line 418), `parseRanking` (~525), `validateDossierRanking` (~537), `providersInvalid` (~455). Pattern to copy: `providersInvalid` throws; callers keep `never`-returning style.
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — the committed expected behavior.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` only. No other file. Prerequisite: none (tests already committed on HEAD; do not touch them).

- Export `deriveRankingLabel(criterion: string, stored?: string): string | null`:
  - `stored !== undefined && stored !== criterion` → `stored.trim()`
  - else `criterion === 'google_rating'` → `'Google rating'`; `criterion === 'google_review_count'` → `'number of Google reviews'`
  - else leading `/^[A-Za-z][A-Za-z0-9_]*/` head with `_` → space, trimmed; `null` when no head matches or the result is empty.
- `parseRanking` returns `{ ...ranking, label: derived ?? providersInvalid(\`ranking criterion ${ranking.criterion} requires a label\`) }`; keep its doc comment updated to the new rule (stored non-equal wins; missing or byte-equal derives; headless halts).
- `validateDossierRanking`: replace the Google-only label-less clause with a derivation check — when `raw.label === undefined || raw.label === raw.criterion`, require `deriveRankingLabel(raw.criterion, raw.label) !== null`, else `providersInvalid(\`${providersPath}: ${cause} criterion ${raw.criterion} requires a label\`)` (same message shape as before).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are A's; a planned test that is wrong or stays red once your code is correct returns a mismatch, never a test fix.
- Do not touch `build-providers.ts`, schemas, `assemble-page.ts`, `verify-network.ts`, or `lanes/satellite.md` — owned by other units or out of scope; changing them breaks the wave's path ownership.
- Do not widen the derivation (no fuzzy matching, no case folding beyond the head rule): the locked decision is byte-equal only, because near-equal labels are real labels.
- If the committed tests demand an interface other than above, return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Exclusions restated: no test edits (A owns tests), no out-of-scope files (ownership), no wider derivation (locked decision); any conflict returns a mismatch with evidence, resolved only by a revised brief from A.

## 6. Ordered steps

1. Read `content-weaver-contract.ts` around lines 410–640 and the committed test file.
2. Add `deriveRankingLabel` and rewire `parseRanking` plus `validateDossierRanking` per section 4; update the `parseRanking` doc comment.
3. Run the targeted commands in section 7; expect all green.

Advisory size: 1 file, under 12 turns.

## 7. Commands

From the worktree root:

- `bun test --isolate ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Install deps first if imports fail: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

All commands in section 7 exit 0, with cited check lines. Commit only `content-weaver-contract.ts` on the detached HEAD with a `fix(derived-criterion-label):` message (no Test-Change trailer — this file is not a test file). Return the commit ID and the report fields below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
