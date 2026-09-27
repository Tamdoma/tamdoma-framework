# Review A: file-ownership

Base `30eb2e894ceb92ebe98e0fbb92b437875205610b`, reviewed head
`ce2902cb810c6bc7a482d9f0479ba5b4aef094c1` (38 files, +2728/-273). `debate: no`,
so no positions/rebuttals exist. Verdict: **fix** — one doc claim, no code defect.

## Fix findings

- F1: `.claude/skills/admin-factory-update/SKILL.md` line 17 (Flags, `--check`)
  still claims "Prints the diff stat and the local-edit list". Plan D11 and the
  implementation replaced the diff stat with `write:`/`remove:`/`local-edit:`
  lines (verified: `run-factory-update.ts` --check branch prints those prefixes,
  `check-output.fixtures.ts` asserts exactly that output). Design Deletions
  lists "the raw release-versus-HEAD diff stat" as removed; the doc keeps
  describing it. Doc-checklist step 7 gated the edit on stop-output wording
  only and missed this line. Evidence: SKILL.md:17 vs
  scripts/run-factory-update.ts `--check` block and
  test/check-output.fixtures.ts `want` string. Repair: rewrite the sentence to
  name the per-operation lines (one line change; SKILL.md frontmatter
  description stays accurate).

## Nits

- N1: `assertOwnedMatchesRelease` still passes owned paths as argv pathspecs
  without `--literal-pathspecs`, so a glob-magic owned path (`fw[1].txt`) could
  mismatch; fixtures sidestep it by asserting byte-identity directly. Harness
  assert only, flagged in report Known limitations. Reason: assert-only
  imprecision, production pathspecs are literal per D8.
- N2: `emitReserved`/`seenReserved` reserved-block inside `planUpdate` is
  unreachable in production because `runUpdateWithGenesis` refuses reserved
  trees before planning; reachable only from direct fixture calls. Reason:
  dead-in-production code, but it keeps the exported pure function
  self-contained per the interface contract.

## Verified

- C1-C14: suite log `/tmp/factory-update-tests/2026-09-26T12-22-32.323Z.log`
  has 35 `PASS` lines, 0 `FAIL`, "all 35 fixture files passed".
- C15: `rg` over `.claude/skills/admin-factory-update/` for
  `MARKER_EXCLUDE|ownedTops|unionTops|owned.join(" ")|FACTORY_UPDATE_RELEASE_GENESIS`
  returns nothing (exit 1); both `ls-tree` calls in U carry `-r`.
- C16: `bun run skills:typecheck` re-run green in this pass; hooks:typecheck,
  hooks:verify, contracts verified via `/tmp/b-gates/` logs (pre-existing
  backlink warnings only).
- No AREA.md in the diff; nothing to list.
- Plan review logic read end to end: D1 owned-set formula, per-path table
  order (consumer-path before equality), D5 first-parent provenance walk with
  lazy `differing` gate, D7 clash rules including collapsed ignored-dir
  entries, D8 literal pathspec file, D9 fixed recovery command, D10 marker
  capture/restore (tracked and untracked prior), D11 check output, D12/D13
  harness migration and kept helpers (parseArgs tolerance per N2, ensureRemote,
  empty-index gate, E2BIG-safe `-F` body). No code defect found.
- SKILL.md `Stopped runs` section still accurate (exit 2 + seed line kept).
  `--check` flag doc is the one stale claim (F1).
- Report's "Unverified criteria: None" holds for C1-C16; F1 is outside the
  criterion list, found by the doc-page check.

## Lesson

Recorded in learnings (doc-claim drift when a doc-gate key matches only one of
several changed surfaces); see LESSONS.md 2026-09-26 entry.

## Re-check after check.fix (round 1)

Repair head `6267abe90` vs reviewed head `ce2902cb8`; inspected only the
repair diff (4 files, +18/-13).

- F1 confirmed fixed: SKILL.md `--check` now names `write:`/`remove:` and
  `local-edit:` lines; matches implementation and fixture output.
- N1 confirmed fixed: `assertOwnedMatchesRelease` no longer passes owned paths
  on argv — whole-tree `diff --name-only -z` filtered in-process against the
  owned set, marker excluded. Same semantics, glob-proof.
- N2 deferred with rationale (self-contained pure function); stays a nit.
- B's N1 (replay-consumer stale "tops" wording) and N2 (pre-run snapshots in
  check-output clash pair) repaired; both are assert/prose strictness, correct
  in the diff.
- No defect introduced by the repair. Post-repair evidence: 35/35 PASS in
  `/tmp/factory-update-tests/2026-09-26T12-41-33.359Z.log`, gates exit 0 in
  `/tmp/b-gates/*-r1.log` per report repair section.

Re-check verdict: **ready**. A records head `6267abe90` for merge.

## Merge evidence

Rebase onto `origin/main` `c537b316d` completed cleanly, no conflicts;
reviewed `6267abe90` -> rebased `d7d4d0b4f`. AKROGON_BASE refreshed to
`c537b316dc603a61bf259a506c3009df3b5bb916`. Checks on rebased head:

- `bun run hooks:parity`: 17 pass / 0 fail
- `bun run contracts:verify`: contracts ok, pre-existing backlink warnings only
- `test_changed` (AKROGON_BASE=c537b316d): parity + contracts green
- `bun run hooks:selftest`: 1763 pass / 0 fail

Pushed `d7d4d0b4f` to `origin/main` fast-forward.
