# Implementation report: impeccable-html-captures

Mode: serial-solo (one unit, one wave). A implemented with no workers.
Base: `7556d9d9b87339faf32d317eaeb876aaab4a84d1` (origin/main, refresh found the branch up to date, no move). Committed head: `6e484602f2d29fac58cc81b4f1437cf7dfa302c4`.

## Changed files

- `.claude/skills/test-audit-design-impeccable/SKILL.md`: Process step 6 and the browser-evidence checklist line, the consumer hunks from design.md verbatim (D1).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md`: step 6 and the browser-evidence checklist line, verbatim (D1).

The hunks were applied by exact one-match line replacement taken from design.md's fenced diff. No other doc names the changed sentences (plan.md checklist grep).

## Criterion 1

Mechanical part, text equality:
- Command: the `c1-hunks-equal` command in plan.md.
- Red before code, on `7556d9d9b`: `check c1-hunks-equal: 1 implementation/check-c1-hunks-equal-1795096183621-4104713.log` (8 hunk lines missing).
- Green on `6e484602f`: `check c1-hunks-equal: 0 implementation/check-c1-hunks-equal-1795096234358-4111445.log`.

Model part, recorded-output rule: the recorded consumer run Buffalo Exterminators handoff 66cd8352 (`.spec/workspaces/website/logs/testing/test-audit-design-impeccable/2026-11-19-66cd8352-3497-4cb8-aa3e-8138f413f00f.md`, read 2026-11-19) records line 5 `result: DONE`, line 6 `coverage: complete` and line 32 `7. Browser evidence: none required, no audited artifact is HTML.` It ran on the lines this head now holds, because the green C1 diff equals the consumer's `git diff -U0`. No fresh model run was made and no grant was used.

## Verify

`akrogon verify` on `6e484602f`: `verify leaf 6e484602f2d29fac58cc81b4f1437cf7dfa302c4: green` (wall time 24s).

## Limitations

- The model behavior on head is shown only by the one recorded consumer run. It was not re-run on head (readiness proof limits).
- No test was added or changed, so there are no `Test-Change` trailers.

## check.fix after red merge (2026-11-19)

- Refresh: fetched origin, and the branch was already up to date on `origin/main` `7556d9d9b`, so it did not move. Prior reviewed base and head: `7556d9d9b` / `6e484602f`. Handed-off base and head: the same.
- Rejected run: merge attempt `3e106333-edc5-4840-bcbf-c39a20572f21`, base `7556d9d9b`, head `6e484602f`. Its retry failed `hooks:selftest` "each split check is accepted only by its own empty-envelope run, in sequence" at `foundation-split-acceptance.test.ts:453`. The pretool hook rejected `development-foundation-component-verify` as out of sequence while `development-foundation-data-verify` was still expected (review-B.md, `implementation/check-verify-1795098148836-743574.log`). The first attempt's three failures (F1 to F3) all passed on that retry.
- Reproducing command, run after setup on rejected head `6e484602f`, base `7556d9d9b`: `akrogon run-check --name foundation-split-acceptance -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts`. It was green twice:
  - `check foundation-split-acceptance: 0 implementation/check-foundation-split-acceptance-1795099010548-1568648.log` (4 pass, 0 fail)
  - `check foundation-split-acceptance: 0 implementation/check-foundation-split-acceptance-1795099012325-1570748.log` (4 pass, 0 fail)
- Result: the narrow reproduction is green, so no repair was made. The leaf touches only two Markdown instruction files that this test does not read.
- Criterion 1: its proof inputs are unchanged since the green `c1-hunks-equal` run on `6e484602f`, so that green stands.
- `akrogon verify` on `6e484602f` reused receipt `882ca016-a4a8-4cdc-8ac3-99fe86daad1e` (tree `aca0d038d`), which is green.

## check.fix after second red merge (2026-11-19)

- Refresh: fetched origin, and the branch was already up to date on `origin/main` `327272b92`, so it did not move. Prior reviewed base and head: `7556d9d9b` / `6e484602f`. Handed-off base and head: `327272b92` / `9d3f2b801`, from merge's rebase, which range-diff maps to the same single commit.
- Rejected run: merge attempt `ed2016aa-3fbf-4e5a-af0a-2692cef900d6`, base `327272b92`, head `9d3f2b801`. The first run failed `design-instructions.test.ts:143` on a timeout. On the retry that test passed, and two others failed (review-B.md, `implementation/check-verify-1795107076357-1090857.log`):
  - `page-measure.test.ts:437` "a fragment arrival under the pinned header still reports covered", with `CDP Emulation.setFocusEmulationEnabled timed out`.
  - `design-prep.test.ts:1698` "an operator redesign overrides pending review or binding repairs after the rebind saves", which hit the 5000 ms timeout.
- Reproducing commands, run after setup on rejected head `9d3f2b801`, base `327272b92`:
  - `akrogon run-check --name page-measure-covered -- bun test --isolate ./.claude/skills/_shared/libraries/page-measure.test.ts --test-name-pattern 'a fragment arrival under the pinned header still reports covered'` gave `check page-measure-covered: 0 implementation/check-page-measure-covered-1795107132967-1550490.log` (1 pass, 0 fail).
  - `akrogon run-check --name design-prep-rebind -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts --test-name-pattern 'an operator redesign overrides pending review or binding repairs after the rebind saves'` gave `check design-prep-rebind: 0 implementation/check-design-prep-rebind-1795107135717-1552448.log` (1 pass, 0 fail).
- Result: both reproductions are green, so no repair was made. Neither test reads the two changed Markdown files.
- Criterion 1 on `9d3f2b801`: `check c1-hunks-equal: 0 implementation/check-c1-hunks-equal-1795107141608-1556438.log`.
- `akrogon verify` on `9d3f2b801`: `verify leaf 9d3f2b8018f97c5464544aa2f5622bfc81132436: green` (wall time 49s).
