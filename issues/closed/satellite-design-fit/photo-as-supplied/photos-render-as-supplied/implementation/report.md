# Implementation report: photos-render-as-supplied

Mode: delegated (`implement: subagents`), one wave of 2 units. Base: `915c373d08` (refreshed from `f92ad6b21e` before the wave; test commit replayed `f678ba07c8` → `0fd585262c`). Committed head: `9fa7e9858b`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/site-design.ts` — D1–D3: `packageCssSources` + `checkPackageCssDecls` (one source list, one parse per source, one `walkDecls` emitting both rules); `PHOTO_PIXEL_PROPS`, `cssPropName` (unescape + lowercase + `-webkit-` strip), `photoPixelsValueOk` (var() at any depth refuses; none or drop-shadow()/blur() lists; normal blend modes; empty refuses; `!important` free via postcss `decl.important`); `checkPackageCssContent` filters to `SITE_PACKAGE_CSS_CONTENT`; `validateSitePackage` pushes the unfiltered walk; one `SITE_PACKAGE_PHOTO_PIXELS:` rules line appended after `SITE_PACKAGE_CSS_CONTENT:`. Worker commit `4a75ef11b3` → cherry-picked `14f0354a2b`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — D4: imagery aspect bullet redefined verbatim (framing/placement + artwork; subject/colour/tone out, subject keeps Step 4). Worker commit `56732a58bf` → cherry-picked `9fa7e9858b`. One-line diff.
- `.claude/skills/_shared/libraries/site-design.test.ts`, `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — planned tests, committed at plan `0fd585262c` (Test-Change trailers).
- Untouched per criteria 6–7: `network-text/gate.ts`, `check-site-design.ts`, `site-design.md`, `site-design-repair.md`, fixture `site-packages/`, `renderers/*/`, `recording/`, `08-review/` files.

## Commands run and results

- Refresh: `git fetch origin` + `git rebase origin/main` — clean, `f92ad6b21e` → `915c373d08`; recorded in plan notes.
- U1 (worktree `...-u1`, detached at `0fd585262c`): worker tests `check site-design-tests: 0` (49 pass / 0 fail, log `check-site-design-tests-1795512619172-3874876.log`), `check typecheck: 0` (`check-typecheck` log in worker worktree — superseded by lane verify).
- U2 (worktree `...-u2`): one-line diff, commit `56732a58bf`. Both worker worktrees removed.
- After cherry-pick 1: `check u1-pick-tests: 0` (42 pass / 0 fail, `implementation/check-u1-pick-tests-1795512669363-3877911.log`).
- Criterion 1–3, 6 tests: `akrogon run-check --name crit-123-tests -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` → `check crit-123-tests: 0` on `9fa7e9858b` (42 pass / 0 fail, `implementation/check-crit-123-tests-1795512686428-3879974.log`). Covers: save refusal of `filter: grayscale(1) contrast(1.08)` (c1); 4 refused props × 3 sources, `-webkit-`, escaped, var() (c2); passing values + global keywords/nested var() (c3); `checkPackageCssContent` reports nothing for a refused photo property (c6 gate contract); unparseable source reports once as CSS_CONTENT.
- Criterion 4: `akrogon run-check --name crit-4-rules-context -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` → `check crit-4-rules-context: 0` on `9fa7e9858b` (7 pass / 0 fail). `SITE_PACKAGE_PHOTO_PIXELS:` once in export and built context.
- Criterion 5: diff proof — variety.md shows exactly the one bullet changed; `akrogon run-check --name crit-5-chain-review -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` → `check crit-5-chain-review: 0` (15 pass / 0 fail): the three committed `variety-findings.json` still parse and cover every pair.
- Criterion 6: diff proof — `git diff 915c373d08..HEAD` touches no `gate.ts`, `check-site-design.ts` or other gate caller; gate's export contract guarded by the c6 test above.
- Criterion 7: diff proof — changed paths are only the four files above; no `site-packages/`, `recording/`, `renderers/*/`, `08-review/`.
- `akrogon verify` on committed head `9fa7e9858b`: `verify cheap: 0` (`implementation/check-cheap-1795512726863-3881119.log`), `verify leaf 9fa7e9858b: green`. No `merge_checks` run (land run owns them).

## Worker returns folded

- U1: brief-1 fulfilled; noted it spawned in the main worktree cwd but worked in `u1` per the task; commit verified on u1's detached HEAD before cherry-pick.
- U2: flagged a backtick judgment — kept `` `imagery` `` backticked to match the four sibling aspect bullets (criterion quote couldn't encode inner backticks). Accepted: style-consistent with the file.

## check.fix round 1 (review-B F1 + F2, both `Handed to A`)

Before (reviewed head): `9fa7e9858b`. After: `15a79ea481`. Refresh: fetched, `origin/main` still `915c373d08` — no rebase needed.

- **F1 escaped identifiers**: `postcss-value-parser` splits identifiers at escape boundaries (`drop-shadow(v\61r(--s))` evaded the var() refusal; `n\6f ne`, `drop-sha\64 ow`, `n\6f rmal` were refused). Fix: unescape the declared value once before parsing so every identifier judges on its resolved spelling — matching the browser's tokenization B demonstrated. No per-node unescape (impossible: the escape splits the token).
- **F2 comment between functions**: `drop-shadow(...)/* outline */drop-shadow(...)` left a `comment` node failing the all-functions check. Fix: `comment` nodes filtered like `space`.
- Case commits: `b1e64cc74e` (tests, red on `9fa7e9858b` — `check-fix-cases-red: 1`, 2 fails, `implementation/check-fix-cases-red-1795513148384-366335.log`); `15a79ea481` (repair). Under the check.fix exception: one case per handed criterion on the runner and helpers B named (`withPackage`, `site-design.test.ts`), Test-Change trailer cites review-B F1/F2.
- Reruns on `15a79ea481`: `check crit-123-rerun: 0` (44 pass, `check-crit-123-rerun-1795513197878-375188.log` — both new cases green); `check crit-4-rerun: 0` (7 pass, `check-crit-4-rerun-1795513196854-375190.log`); `akrogon verify` `verify leaf 15a79ea481: green` (`check-cheap-1795513223663-375935.log`). Criteria 5–7 unchanged (untouched inputs).
- Intermediate state: first repair attempt unescaped per-node — wrong, escapes split the token (red, `check-fix-green: 1`, `check-fix-green-1795513161152-367209.log`); the committed form unescapes once over the whole value.

## check.fix round 2 (review-B F3, `Handed to A`)

Before: `15a79ea481`. After: `c132a3e683`. Refresh: fetched, `origin/main` still `915c373d08` — no rebase needed.

- **F3 escape inside comment**: round-1's whole-value unescape decoded `\2a/` inside a comment as `*/`, closing it early so `drop-shadow(0 0 #000/* \2a/ ( */) grayscale(1) contrast(1.08)` was accepted. Repair: `cssUnescapeOutsideComments` scans the value, copies comment atoms verbatim (escape atoms skipped during the scan so `\/` never opens a comment) and unescapes only the runs between — the browser's tokenize-then-unescape order. `skipCssEscape` mirrors `cssUnescape`'s atom grammar (1-6 hex + optional whitespace, `\r?\n`, else one char).
- Case commit: `29f39981f6` (F3 case, red on `15a79ea481` — `check-fix3-case-red: 1`, `check-fix3-case-red-1795513476472-495020.log`; Test-Change trailer cites review-B F3). Repair commit `c132a3e683`.
- Reruns on `c132a3e683`: `check crit-123-rerun2: 0` (45 pass — F1, F2, F3 cases all green, `check-crit-123-rerun2-1795513542489-518986.log`); `check crit-4-rerun2: 0` (7 pass, `check-crit-4-rerun2-1795513540191-518988.log`); `akrogon verify` `verify leaf c132a3e683: green` (`check-cheap-1795513589872-521690.log`). Criteria 5–7 unchanged.

## check.fix round 3 (review-B F4, `Handed to A`)

Before: `c132a3e683`. After: `cd025e5fa1`. Refresh: fetched, `origin/main` still `915c373d08` — no rebase needed.

- **F4 `/*` inside a string**: the round-2 comment scanner opened a comment on `/*` inside a quoted string, so `v\61r(--color)` after the string evaded the refusal and `drop-sha\64 ow` went unresolved. Repair: `skipCssString` copies quoted strings verbatim (escape atoms skipped inside them so `\"` cannot close the string) — strings atomize before comments, matching the browser; the scanner now preserves both atom kinds and unescapes only the runs outside.
- Case commit: `7dc29d53c8` (F4 case covering both directions, red on `c132a3e683` — `check-fix4-case-red: 1`, `check-fix4-case-red-1795513783893-672165.log`; Test-Change trailer cites review-B F4). Repair commit `cd025e5fa1`.
- Reruns on `cd025e5fa1`: `check crit-123-rerun3: 0` (46 pass — F1–F4 cases all green, `check-crit-123-rerun3-1795513815388-728449.log`); `check crit-4-rerun3: 0` (7 pass, `check-crit-4-rerun3-1795513814174-728452.log`); `akrogon verify` `verify leaf cd025e5fa1: green` (`check-cheap-1795513842942-730134.log`). Criteria 5–7 unchanged.

## Known limitations and unverified criteria

- Stated gap (design): `opacity`, overlay tints, overlay `backdrop-filter: blur()` over a photo — judged by the review model, not this rule.
- Criterion 5's model-choice reading (plan notes): the new `imagery` wording's effect on a reviewing model is unproven — a paid variety review, denied at charting (N5). Record paths for the reviewing seat: the .md diff, `fixture-network/homepage-chain/review/{accept,favicon,negative}/variety-findings.json`.
- Escaped function names inside a passing shape (e.g. `drop-sha\64 ow`) pass as ordinary function names — same gap class the content rule accepts; nothing in the criteria reaches it.
- `backdrop-filter` accepts a `blur()` list (not only single `blur()`) — D2's call, blur-family only.
- A package saved earlier holding a refused property halts `SITE_PACKAGE_INVALID` when its site moves to the next renderer version (design stated cost).
- Wall time: every command seconds-scale; no minutes/hours/unknown runs.
