# Review A: path-segment-check

check.review, slot A, blind. Base `49d70762bd`, reviewed head `481ba0541` (diff: `path-security.ts` +15/−13, `path-security.test.ts` +77).

## Verification evidence

- Diff matches plan D1–D5 and brief verbatim: one split on `/`+`\` lowercased per segment; refusal set `..` / `.git` / `.env`, `.envrc`, `.env.local`, `^\.env\..*\.local$` / non-final `secret`|`secrets`; `credentials` deleted; check order preserved (windows → UNC → segment pass → prefix); no new export or call site; signature unchanged.
- Kept logs read: `path-security-tests` green 34/34 at `481ba05`; `path-security-tests-red` shows the 12 criterion cases red at `c819b568b` before product code (fail-before/pass-after holds); `path-security-siblings` 344/344; `satellite-rework-review` 3/3; `no-step-added` evidence consistent (0 added `export function`, unchanged caller list); `verify` green on head.
- `Test-Change:` trailer on `c819b568b` names the test path + reason; no product commit touches a test path.

## Judgment against criteria

- Criterion 1: all named passes proven by committed tests (`[...home].astro`, `a..b`, `credentials.astro`, `.env.production`, `.env.example`, `.env.development`; three leading-slash forms under pinned `website` workspace via `setTestSpecRoot`, restored per test). Green at head; red before on six of them.
- Criterion 2: full named refusal set tested; nested `.env`/`.envrc` cases red before, green now — the class fixed, not just literals.
- Criterion 3: diff confined to the function body; single pass; prefix allowlist and `isActiveNamedWorkspaceArtifactPath` untouched.
- Design exclusion: `blueprint-resolution.ts` name check recorded-only, correctly not in diff.
- Standing-design reading: no model-choice criterion present; all values literal-sourced. No `merge_checks` added.

## Edge trace (no source → no Fix)

- `c:..` / `a/.../b` now pass where the old substring refused: no `..` path component exists (single segment, colon/dot names are literal on POSIX) — same relaxation class the decision mandates; no realistic harm found.
- UNC `\\..\x`: `..` segment still refused (before/at UNC branch — traversal in either order).
- `.claude/.env` now refused (nested `.env`, `.gitignore:15` names it): intended tightening per the decision's set; passes .gitignore parity.
- `.env.staging` (no `.local`) passes — matches `.gitignore`; recorded limitation in plan/report.
- Message reorder for `C:\a\..\b` ('absolute windows' over 'traversal'): still refused; no consumer parses text (verified callers).

## Docs

- `.claude/hooks/AREA.md:21` names `path-security.ts` generically — still accurate; no documented behavior changed. No other doc names the removed patterns.

## Verdict

`ready` — no Fixes, no Nits.
