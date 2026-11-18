# Implementation report: catalog-columns

Slot A, implement pass. Base `AKROGON_BASE=1e182f02d26193f653485106a29599e809a1c9fb`; head `95ec11b6235bb78ae339a851dc2960a75e8330ee` (4 commits). No refresh moved the branch: origin/main == base throughout the pass.

## Changed files and reasons

- 44 `.claude/skills/*/SKILL.md` — dropped `key inputs`/`key outputs`/`key inputs/outputs` cells from every `## Subroutines` catalog (commit `892517fa59`, worker U1). 41 standard tables lost the last two cells; `dev-create-pitch`/`dev-index-urls` lost the combined fourth cell; `dev-cf-workers-setup` lost the trailing `key outputs` cell.
- 10 producer files (commit `134ce0405c`, worker U2): `_template/SKILL.md`, `meta-create-skill/kit/{skill-template,partitioned-skill-template}.md`, `meta-create-skill/subroutines/phases/whole-skill-default.md`, `meta-update-skill-subroutines/{SKILL.md,kit/subroutine-spec-template.yaml,libraries/subroutine-spec-schema.md,subroutines/updater/skill-table.md}`, `_shared/common-boilerplate.md`, `.claude/workflow/skill-shape-contract.md` — removed key cells, `key_inputs`/`key_outputs` spec fields, optional-column lines and the contract row.
- `learnings/LESSONS.md` + `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md` (commit `baf52fce73`, worker U3): lesson line deleted, `Applied 2026-11-18 by 638992444c: catalogs no longer restate subroutine inputs or outputs` appended (cites the pre-amend commit object; the landed lane commit is `baf52fce73`).
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (commit `95ec11b623`, A repair): added one line under `## Output` naming the `analysis/toxicity-tiering` output contract (`ToxicLinkRow[]`, `ToxicLinkSummary`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`).

## In-leaf repair (verify red → fixed)

First `akrogon verify` on head `baf52fce73` was red: `test:backlink-toxicity-spam-kits` printed `SKILL.md registration missing: ToxicLinkRow[]`, which cascaded into `test:backlink-disavow-build`'s CRLF sub-copy check. Cause IS in the leaf's diff: `verify-toxicity-and-spam-signals-kits.py:392 assert_skill_registration` greps SKILL.md for five strings; four of them (`ToxicLinkRow[]`, `ToxicLinkSummary`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`) lived only in the removed `key outputs` cell of the `analysis/toxicity-tiering` row. The readiness proof's "no code reads the columns" held for the column structure but not for SKILL.md-level string presence.

Repair: the registration strings now sit in SKILL.md's `## Output` section — the skill's own artifact surface, not a restated per-row column. This is the smallest change keeping the check's mechanism (registration discoverable in SKILL.md) working with one right answer and no locked-decision change.

Evidence: `check kits-check: 0` (was 1) and `check crlf-check: 0` (was 1) on the repaired file; logs under `implementation/`.

## Criterion proof results (head `95ec11b623`)

- C1 (no key column/field anywhere): `akrogon run-check --name c1-grep` on `! grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude --exclude='*.jsonl'` → exit 0, no matches. `implementation/check-c1-grep-1795018857839-3335844.log`.
- C2a (same subroutine ids): `c2-idcompare` diff of base-vs-head catalog id sets → empty diff, exit 0. `implementation/check-c2-idcompare-1795018861937-3336860.log`.
- C2b (shape valid): `c2-scan` `bun run skills:scan` → exit 0, `Summary: compliant=98 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` (base had shape_findings=0). `implementation/check-c2-scan-1795018862206-3337364.log`.
- C3 (lesson stopped): `git diff 1e182f02d2 -- learnings/` shows the LESSONS.md line deleted and the Applied line appended; `check u3-lesson: 0` confirmed both in the worker.

## Commands run

- `akrogon verify` head `95ec11b623` → green (fresh checkout, `framework:verify:cheap`).
- Prior `akrogon verify` head `baf52fce73` → red on `test:backlink-toxicity-spam-kits` + cascading `test:backlink-disavow-build` CRLF case; retried `bun run test:backlink-disavow-build` under run-check — first retry also hit a stale `node_modules` (`js-yaml` missing); setup `bun install --frozen-lockfile --backend=copyfile` run under the repo flock, retry still red on the real CRLF case. `akrogon verify --known-red` judged `fail` (base green did not cover head red) — correctly, since the cause was in the leaf's diff; the repair above resolved it and the head verify is green.
- Worker checks: `check u1-grep/u1-idrows/u1-scan: 0`, `check u2-grep/u2-scan: 0`, `check u3-lesson: 0` (paths in implementation/).

## Refresh record

No branch-moving refresh: `git fetch origin` + `git rebase origin/main` before and after implementation returned "up to date"; `AKROGON_BASE` stayed `1e182f02d2`.

## Grant count lines

`grants[]` empty in readiness.yaml; no paid or live operations. Worker runs (sa-1, sa-2, sa-3) were local edits only.

## check.fix pass (2026-11-18, repair after red merge)

- Rejected merge attempt `ac384e5f-b0d4-4f48-9042-e0c0959bdc45`: reviewed base/head `1e182f02d2`/`95ec11b623`; merge B rebased onto `e5f8edf389` producing tested top `595c677e20`; run `d5a95c31` ran `bun run framework:verify` red (`implementation/check-verify-1795023381222-923525.log`, read via `akrogon log`).
- Recorded command/failing output: full merge verify red on (F1) `hooks:selftest` `analytics-config-contracts.test.ts:351-353` SKILL.md catalog-cell assertions and (F2) `test:playback-probe` `browser_already_running` flake.
- Reproducing command (narrowest, per B): `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts` → red on the rejected head: `check f1-repro: 1 implementation/check-f1-repro-1795023540945-1380088.log` (`SKILL.md preflight row must gain import_path` fail).
- F1 repair: product is correct; the three assertions asserted content that brief criterion 1 removes (the names lived only in the deleted key-outputs cells; subroutine docs still declare and check them). Deleted the three SKILL.md assertions, kept the subroutine-level ones. Commit `ec806a1ad7` with `Test-Change:` trailer. Green: `check f1-fixed: 0 implementation/check-f1-fixed-1795023589225-1438688.log` (5 pass).
- F2 disposition: retry of the exact failing command `bun test --isolate --timeout=150000 playback-probe.test.ts playback-launch-failure.test.ts` on the unchanged head → green, 7 pass: `check f2-retry: 0 implementation/check-f2-retry-1795023583594-1384702.log`. Recorded `inconsistent` (browser-session flake, no cause in leaf diff); per the retry rule the green retry clears the block.
- Refresh after repair: `git fetch origin` + `git rebase origin/main` → up to date; `AKROGON_BASE=e5f8edf389f225d0588e51449fb39f9e35b9945c`; head `ec806a1ad7cf3f384ffe4c2a16e9847ad60d69a3`.
- Criterion proofs rerun on the new head: `check c1-grep: 0 implementation/check-c1-grep-1795023600896-1450697.log`; `check c2-idcompare: 0 implementation/check-c2-idcompare-1795023601272-1451188.log` (vs new base `e5f8edf389`, empty diff); `check c2-scan: 0 implementation/check-c2-scan-1795023601561-1451773.log`; C3 learnings diff unchanged and correct.
- `akrogon verify` on head `ec806a1ad7` → green.

## Known limitations

- `skills:scan` catalog findings are report-only (no tracker file); C2 relies on the id-set diff plus the empty shape_findings list, as planned.
- `.jsonl` recordings keep old catalog text by design (236 files excluded from the C1 grep).
- The new SKILL.md Output line restates toxicity artifact names by design of `assert_skill_registration`; it is a single contract line, not a per-row column.

## Unverified criteria

None.
