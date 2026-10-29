# Implementation report: link-paragraph-coverage

Serial-solo pass (one unit in one wave), 2026-10-28.

## Base / head

- Initial refresh: rebased `ce97a1db3` onto `origin/main` `565f50ed0` → fixture commit rebased to `876189c6d`. AKROGON_BASE `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`.
- Post-implementation refresh: branch already current on `565f50ed0`, no move.
- Committed head: `17ea871af` (fix) on `876189c6d` (fixtures) on base `565f50ed0`.

## Changed files

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (+48/−2): new paragraph-link coverage block in `synthesize` after the link pass, before `direct` is built; `embeddedPairs` entries now carry `key`/`group` for owner attribution; one header doc line. A paragraph holding ≥1 markdown link whose text outside the links is only whitespace and `·` `•` `|` `/` `,` `;` `-` `–` `—` certifies when every parsed pair's label and href sit in distinct leaves of one extracted record (leaf-path record prefix) or in one embedded markdown pair.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/{pass-link-paragraph,fail-link-paragraph,fail-link-paragraph-symbol,fail-link-paragraph-words,pass-link-forms}/` — committed at plan stage (`876189c6d`), unchanged since.

Mid-implementation defect found and fixed before commit: `sourceFitsValue('alpha','/alpha/')` is a substring hit, so a single href leaf satisfied both sides of a pair and `crossed.json` falsely passed; the record check now requires the label and href evidence in two distinct items of the record.

## Commands and results

- `akrogon run-check --name link-paragraph-head -- env CHECK_EXTRACTED_FIXTURE_ROOT=/tmp/lpc-fixtures bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` on rebased pre-fix head → `check link-paragraph-head: 1 .../implementation/check-link-paragraph-head-1793223862722-2905130.log` — `pass-link-paragraph ok.json` red (`unbound-unit related#paragraph-1`), negatives green.
- `akrogon run-check --name link-paragraph-fixtures -- <same>` on fixed working tree → `check link-paragraph-fixtures: 0 .../implementation/check-link-paragraph-fixtures-1793224019448-3057523.log` — all five cases green.
- `akrogon run-check --name test-check-extracted-entries -- bun run test:check-extracted-entries` on fixed working tree (identical content to `17ea871af`) → `check test-check-extracted-entries: 0 .../implementation/check-test-check-extracted-entries-1793224026622-3061365.log` — all 25 cases pass (19 existing + 5 new + final line).
- `akrogon verify` on `17ea871af` → `verify leaf 17ea871afcb1f0825d51839530d2b8c05d6c3d2e: green` (wall time ~9 min; runs every `checks` command on a fresh checkout, receipt written).

## Done-criteria proof map

1. Link-only paragraph on label/href records passes: `pass-link-paragraph` `ok.json` (record route), `embedded.json` (embedded-pair route), `joint.json` (preserved joint coverage) — green after fix; `ok.json`/`embedded.json` red before (see head/base logs).
2. Missing link, wrong href, crossed pairs (one array and different parents): `fail-link-paragraph` four runs, exact finding counts (`missing-link`/`wrong-href` → `paragraph-1`+`link-2`; `crossed`/`crossed-parents` → `paragraph-1` only).
3. `=` separator: `fail-link-paragraph-symbol` — `ok-links.json` unbound, `full-text.json` passes via direct full-text match (direct coverage unchanged).
4. Words outside links: `fail-link-paragraph-words/ok-links.json` unbound.
5. One-link and no-link paragraphs: `pass-link-forms` both runs green before and after.

Condition cases (temp-edit reds from planning, discarded): loose pair association let `crossed.json` exit 0 (`check-link-paragraph-loose-pairs`); removed separator test let symbol/words runs exit 0 (`check-link-paragraph-loose-sep`).

## check.fix — red merge ending disposition (2026-10-28)

Merge attempt `a7847638-290f-41f8-a68c-ef8b2e92375f` rebased the branch onto `7ed70ac92334aa2478378b756869d587391290cf` (new AKROGON_BASE) producing head `e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47` (fixture `d4af5d8fb` + fix `e1339b09d`; `git range-diff` shows both commits unchanged). The rejected merge run `a12ea610-8e66-4593-b329-0c1d956f8e65` ran `bun run framework:verify`, exit 1 (`check-verify-1793225318123-3702457.log`), and the unchanged-head retry also red (`check-verify-1793225607012-3912703.log`), each failing:

- R1 `test:cf-workers-deploy` `capture waits for the current document load after a previous document loads during goto` (`deploy-core.test.ts:10259`, expected SHA of `/loaded.txt` response, got undefined)
- R2 (retry run only) `capture-verify.ts --case record keeps failure evidence at caller and default holders` (`capture-failure-mode.test.ts`, no-new-entries assertion saw `seo/`)

`akrogon verify --attempt a7847638... --known-red` (run `bdcd34d3-089c-415b-b81d-a7e7a3b61ae4`) found the base green on the same tests (base evidence `check-verify-1793224362830-3098815.log`) — runner completeness established, no base red; none filed.

Reproducing commands (narrowest boundary, `review-B.md` handoff) and results on the rejected head `e1339b09d`:

- `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'` → `check repro-capture-waits-load: 0 .../implementation/check-repro-capture-waits-load-1793225718271-4175697.log` — GREEN (1 pass; first attempt without deps failed module-load, `bun install` via install lock then pass).
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/capture-failure-mode.test.ts --test-name-pattern 'capture-verify.ts --case record keeps failure evidence at caller and default holders'` → `check repro-capture-failure-record: 0 .../implementation/check-repro-capture-failure-record-1793225759483-4188236.log` — GREEN (1 pass, 38.7s).

Both reproduce green in isolation: the merge reds are flaky under suite concurrency (R2 watches checkout-wide git status; R1 is timing-sensitive capture). No repair needed; the green rerun returns the leaf to review. Done-criterion proofs rerun (checker file unchanged since their green run; fixture inputs unchanged): `test-check-extracted-entries` green stands from `17ea871af`, identical content at `e1339b09d`. `akrogon verify` rerun on committed head `e1339b09d` → `verify leaf e1339b09d37ed17fbc2b5c0713c2cb671fbe7d47: green` (wall ~9 min).

## Known limitations / unverified

- None against the brief. The route never claims a paragraph whose text outside links holds non-separator words; combined single-leaf `{text:'Alpha /alpha/'}` values do not certify by design (brief F10 record semantics).
