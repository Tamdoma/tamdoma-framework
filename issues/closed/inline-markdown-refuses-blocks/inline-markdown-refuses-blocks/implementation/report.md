# Implementation report: inline-markdown-refuses-blocks

Seat: A, phase=implement. Base at plan: `1e5c405049`; refreshed to `9f7c505bc6` after the units landed (rebase of 4 commits, no conflicts). Committed head: `6b470dbaeb`.

## What landed

| Commit | Unit | Content |
|--------|------|---------|
| `6dd16dccea` | tests (planner commit) | `pattern-markdown-guard.test.ts`, `blockquote-markers.test.js`, markdown-leak fixture additions, `marked` devDependency — red at base |
| `12f487f186` | U1 | `kit/pattern-markdown-guard.ts` (new), `pattern-package.json` pins (`marked` 18.2.1, `sanitize-html` 2.18.2), `content-rendering-helpers.md` copy step + `mdInline` → `inlineMarkdown`, `whole-skill-default.md` Step 3b block deleted + pointer, `kit/README.md`/`quickref.md` lines |
| `1fe4835e41` | U4 | `blockquote-leak` rule `/> ["“]/g` in `LEAK_PATTERNS`, one contract clause in `markdown-leak-walker.md` |
| `6b470dbaeb` | U3 | `lib/architecture/markdown-guard-check.js` (new: byte-equal guard + `inlineMarkdown` import via `loadTypeScript`), Check 30 in `verify-astro-architecture.js` + five `markdown-guard-*` self-test cases + header line + summary line, `test:markdown-guard` script + `rest-c` membership |

Delegation: wave 1 ran U1 (`823d6ef980` → `12f487f186` after rebase) and U4 (`d9b2e5ee2d` → `1fe4835e41`) in two detached worktrees; wave 2 ran U3 (`35db4555eb` → `6b470dbaeb`) after U1 landed. All three worker worktrees removed; each unit returned one commit cherry-picked cleanly.

## Criterion proofs (all on head `6b470dbaeb` unless noted)

- **Criterion 1** — `bun test --isolate ./.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts`: 9 pass 0 fail. `check c1-kit-test: 0 implementation/check-c1-kit-test-1795389966114-3597904.log`. (Worker green pre-rebase: `check u1-kit-test: 0`.) Intended red recorded at plan: `check inline-markdown-kit-red: 1` (module absent).
- **Criterion 2** — `bun run test:sb-arch-selftests` incl. `--self-test-source-checks`: all `[PASS]`; the five `markdown-guard-*` cases assert exit 0/`[PASS]` for absent-markdown.ts and kit-shaped, exit 1/`[FAIL]` for guard-differs, guard-missing, no-import. `check c2-arch-selftests: 0 implementation/check-c2-arch-selftests-1795389984307-4101594.log`. Intended red recorded at plan: CLI crash `Cannot find module './lib/architecture/markdown-guard-check.js'` under discarded temporary wiring.
- **Criterion 3** — `bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/`: 32 pass 0 fail — positives `> "`/`> “` (visible + `alt` attribute) report `blockquote-leak`, negatives (crumbs, `->`, `=>`, `> 50%`, attribute comparison) report nothing. `check c3-walker: 0`. `bun run test:sb-markdown-leak`: exit 0 `[PASS] markdown leak fixtures verified`; the fail fixture's two new lines report `blockquote-leak` at 19:10 and 20:10. `check c3-sb-leak: 0`. Intended red at plan: `check walker-blockquote-red: 1` (4 positives, 0 findings).
- **Criterion 4** — the three named commands pass: `test:markdown-leak-walker` and `test:sb-markdown-leak` (above), `test:sb-arch-selftests` (above).
- **`checks.cheap`** — `akrogon verify` on `6b470dbaeb`: `verify leaf 6b470dbaeb89a6595fd02829d0b913052ea57c39: green` (`check-setup`, `check-cheap` logs in `implementation/`).

## Changed files and reasons

16 files vs base `9f7c505bc6` (+287/−33): the four units above. `dev-create-pitch/scripts/verify-markdown-leak.js` untouched — it consumes the shared walker.

## Plan deviations

- Plan said "all 10 tests" for the kit unit; the committed file has 9 (7 throw + 2 pass). Wording slip in brief-1 §7, no criterion impact.
- `pattern-package.json` pins placed at end of `dependencies` (file order is grouped, not strictly alphabetical) — cosmetic.
- Criterion-2 self-test lives inside `runSourceChecksSelfTest` as planned (no new flag/script).

## Known limitations

- `a\n\nb` (paragraph+space tokens) is permitted by `inlineMarkdown` and returns `parseInline` output — locked design's six-token set, recorded in plan.md.
- Rule covers `"` and `“` only; `'`/`'`/`«` leak shapes are out of locked scope; no line-start `> ` rule (breaks linked crumbs).
- `akrogon run-check` runs queued behind other leaves' land holds several times (10+ min waits); no evidence impact.
- No `merge_checks` run — they belong to the land run only.

## check.fix round 1 (2026-11-23)

Reviews: `review-A.md` fix (F1 + N1/N2), `review-B.md` fix (F1, F2). B repaired F1 itself (`35fc782e0f`, doc link to the canonical helper phase). B handed A one item:

- **F2** — criterion 2 lacked a self-test case for an `inlineMarkdown` value import from another module and a type-only import. Repaired under the check.fix missing-case exception: `16f7b36837` adds `markdown-guard-wrong-source` (byte-equal guard + `./other-guard` import → Check 30 `[FAIL]`, exit 1) and `markdown-guard-type-only` (`import type` from the real guard → `[FAIL]`, exit 1) to `runSourceChecksSelfTest`. Each shown red against a deliberate break before commit (source comparison removed → `[FAIL] markdown-guard-wrong-source got: exit 0`; `isTypeOnly` accepted → `[FAIL] markdown-guard-type-only got: exit 0`), restored green, `Test-Change` trailer carried.

Refresh: rebased onto `0ee676c325` (B's `5cfe65804` → `35fc782e0f`). Proofs after repair on `16f7b36837`:
- `check c2-arch-selftests-fix: 0` — all 7 `markdown-guard-*` cases pass (`check-c2-arch-selftests-fix-1795392829799-3294169.log`).
- `akrogon verify`: `verify leaf 16f7b36837a1d98c298367e3a5dab85358f6236b: green`.
- Criteria 1 and 3 proofs unchanged inputs → earlier greens stand (`c1-kit-test`, `c3-walker`, `c3-sb-leak` on pre-rebase head `6b470dbaeb`; rebase touched none of those files).

## Unverified criteria

None.
