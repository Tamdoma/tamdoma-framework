# Review B: snapshot-updater

Base: 5234db4668636cd438d31e14199d17a2cd65e601
Reviewed head: 382fd324aafcfab07553ec09e888695aee4ac766
Worktree clean. Blind review; peer review not read. `debate: no`, so no
positions or rebuttals exist to consult.

## Scope checked

Whole diff (45 paths) against plan D1-D11 plus N1, criteria C1-C5, design
exclusions and literal interfaces, and the implementation report. No AREA.md
file is in the diff, so the area-path listing does not apply. Changed
behavior docs opened and claim-checked: admin-factory-update SKILL.md,
commands.md, getting-started.md, architecture.md, plus the consequential
llm-context.md and orchestrator.md edits. No lesson claims in the report.

## Verification evidence (rerun at head)

- C2: `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts`
  empty (exit 1).
- C5: `grep -n RUNNER_PATH transition-*.fixtures.ts` no match; both files
  resolve the live runner path locally and spawn old code from tmpdir paths.
- C3 listing: skill folder holds exactly SKILL.md, the four scripts, test/.
  No `test/replay-consumer.ts`. Diff has no `.spec/` or `issues/` path.
- Config checks: `hooks:parity` plus `contracts:verify` exit 0
  (backlink-portfolio warnings pre-existing and unrelated).
- Spot fixtures at head: lifecycle-clean `clean-ok`; refusals all 9 cases
  ok. Full-suite green plus typecheck, schema bumps, hooks:verify,
  skills:scan, sections:scan taken from the report (diff unchanged since).
- Stale references: only transition-five names deleted old paths, and only
  as temp-checkout spawn targets plus the kept forward path. Clean.
- Forward line byte-matches the design sentence; prints on exit 0 only
  (failing-child probe in report, exit-0 path in transition-five).
- Fixture cross-check: every brief-listed case marker exists (refusal and
  collision labels print via shared helpers; confirmed in spot output).
- Consequential test edits minimal and required: 7 orphaned
  reconcile.ts allowlist entries removed; merge-wording assertions re-pinned
  to the snapshot recovery contract with lane assertions untouched.

## Interpretations accepted (not findings)

- `--check` with a paused merge exits 1 reporting MERGE_HEAD. The design's
  "exit 0" describes the no-refusal preview; the refusal must stand (every
  other refusal also fires under `--check`, and the merge's staged entries
  would trip the index check next). Only self-consistent reading.
- First adoption of a diverged consumer stops with the full list. Locked
  U8 baseline plus Q3 stop-list; both transition fixtures encode it.
- N1 (comparison over the full union) keeps the U8 outcome whole
  (retired-already-deleted skipped by checkout, listed in the stop);
  covered by lifecycle-retired case B with temp-repo proof in the report.
- Staging marker-only instead of D7's "marker and owned paths" is forced
  by git (`pathspec did not match` on retired tops); found red, fixed,
  green. Behavior correct.
- Plan D10 says "two" non-factory typecheck entries; three exist and all
  three were kept. Plan miscount; implementation correct.

## Findings

No Fix. No wrong behavior, broken contract, or concrete maintainability
defect found. Runner step order matches D3 exactly; arg parsing matches D2
including legacy arity and exclusivity; owned-set, checks, abort exception,
checkout, install triggers, marker handling, commit format, and check mode
all match the design literals; fixtures assert state with real repos and
real processes; docs match behavior.

Nits (each with reason):

- N1: lifecycle-noop asserts the worker-chosen prose "nothing to do".
  Reason: the test-quality rule disfavors prose assertions except literal
  commands, numbers, or fixed references; exit 0 plus zero commits plus
  tree-unchanged already prove no-op.
- N2: the staging deviation from D7's letter has red-green evidence in the
  report but no plan Implementation note. Reason: N1 set the precedent
  that plan-text refinements get a dated note; traceability should match.
- N3: the non-canonical remote error prints the actual URL but not the
  expected canonical URL. Reason: the operator must look up the expected
  value to repair; one string would close it.
- N4: transition-single installs old dependencies unfrozen, so a future
  registry drift that rewrites bun.lock would flip the old halt from
  unbumped-schema to dirty-halt and redden the fixture. Reason:
  determinism; discarding lock churn after install (`git checkout --
  bun.lock`) would pin the fixture to the committed lock.

## Verdict

nits
