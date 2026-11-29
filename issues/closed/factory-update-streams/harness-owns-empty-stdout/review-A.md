# Review A: harness-owns-empty-stdout

Date: 2026-11-28. Slot A, check.review, initial review.

- Base: `96b27eb4e465c744abfa0adac80efd22a7c3ff88`
- Reviewed head: `eca25fc4e4e1038ef6dfa5d447a1b96908324e62`
- Diff: 10 files, +123/−37, six commits.

## Verification evidence read

- `check harness-proof-final: 0` — proof test green 10/10 on lane head c03f3ee0ce (pre-rebase, content-identical).
- `check harness-proof-review: 0 implementation/check-harness-proof-review-1795907826221-4058480.log` — fresh rerun this review, 10 pass 0 fail, covers the scan inputs changed after the implement-end green run.
- `check factory-update-suite: 1` then `check factory-update-suite-2: 0` — red-before/green-after for the updater root fix; final suite 65 passed, 0 skipped, 0 failed. Suite log lines confirm `lock-keep-staged-failure-ok` and `install-delegated-diag-ok` — criterion 2's behavioral half and the F6 regression case both ran and passed.
- `verify leaf eca25fc4e4e1038ef6dfa5d447a1b96908324e62: green` — setup 0, cheap 0. The leaf green receipt exists on the reviewed head.
- Red-at-planning evidence: `check harness-proof-plan-red: 1` with the four documented reds. The criterion-1 deliberate-break evidence is the positive case red with the check absent, per plan.
- Report matches the runs: every command the report names is in plan.md's named command shapes; no planned test skipped, filtered or disabled; no proof-command corrections.

## Judgment per criterion

**Criterion 1 (harness throws naming the run).** Met. `spawnRunner` throws `runner <script> wrote stdout on non-zero exit (<code>): <slice>` after the spawn-failure throw, before the return. The positive test proves the throw names the run (script path in message) and carries a stdout slice; controls prove silent non-zero and exit-0-with-stdout untouched. One verified edge: a spawnSync timeout sets `result.error` (ETIMEDOUT), which throws at the spawn-failure line before the contract check, so a timeout carrying partial stdout cannot be misreported as a contract violation. Boundary is real: actual bun child, actual pipes.

**Criterion 2 (stderr-alone detail).** Met. root-lock case N reads `result.stderr` alone and passes inside the suite with `sharp` present, which simultaneously proves bun's detail is on stderr and the fixture reads the right stream. replay-consumer lines 480/483 read `run.stderr` alone. The scans pin both files against regressions.

**Criterion 3 (no copies, suite passes).** Met. All `.stdout !== ""` copies deleted (nine sites; the plan and design counted eight but release-runner holds five — the enumeration, not the count, was authoritative and every grep hit was covered). Suite 65/65 green on the final head.

## Judgment of the mid-pass correction (install forwarding)

The leaf found the design's open question answered YES in the live suite and repaired the defect at its root in `run-factory-update.ts`: success-path install output now goes to stderr. I judge this against the locked design: no binding decision assigns install output to stdout; the owned-surfaces list guides scope but the defect's root is exactly here — a leaf-scope repair of a real defect the leaf's own contract surfaced, documented in plan.md `## Implementation notes` with red/green evidence, is inside the implement rules rather than a change to a locked decision. The coupled F6 fixture string follow is mechanical and the `reverts` guard verifies the legacy construction still drops the whole block; suite green confirms.

Checked for consumers of install noise on stdout: every stdout-content assertion in the suite keys on updater result lines (`write:`, `local-edit:`, `nothing to do`, `shared:`, `Already at`), never on bun install output. Exit-0 stdout still carries every result line. No behavioral contract broken.

## Design exclusions audit

`failBoth` untouched — confirmed by diff. `spawnUpdater` in replay-consumer untouched — confirmed. `scale.fixtures.ts` E2BIG check untouched — file not in diff. `run-fixtures-proof.test.ts` untouched — not in diff. Lesson line in `learnings/LESSONS.md` untouched — not in diff, and correctly so since concatenated reads remain reachable on other paths. The marker-atomicity/recovery/history-read-retired-path concatenations are thrown-error diagnostics (`out=` slices in failure-composition strings), which the design keeps — verified they are diagnostics only, not assertions. `haltNote` at replay-consumer:391 unchanged — old-generation diagnostic, excluded correctly.

## Test quality

- Scan tests: function checks over mechanical source shapes, not prose wording — the checked property is the presence of a contract-violating construct. The regex pins exact double-quote form `""`; biome lint enforces double quotes repo-wide, so a single-quote evasion cannot pass lint either.
- No test mocks the unit under test; the proof spawns real stub children at the real boundary.
- The deleted assertions were duplicates: the harness check catches the same bug for every caller (named in the scan test and proven by the suite running green with the check active).
- New behavior shows its deliberate break red at planning (positive case red with the check absent), satisfying the red-first rule.

## Docs

No documented behavior changed: SKILL.md documents exits and flags only, still accurate; no doc page describes install-output stream routing or the fixture harness contract. No AREA.md exists for this area and none is in the diff. Guides/testing.md carries no fixture-harness stream claim.

## Findings

### Nits

- **N1: stale scan comment.** The comment block above describe("fixture stream-contract ownership") says "Scans the same runtime glob the suite runner uses plus replay-consumer", but the no-copy scan reads only `*.fixtures.ts` files; replay-consumer.ts is scanned by the separate stderr-derivation test. The implementation matches the intended behavior — replay-consumer never holds runner-run copies since it uses its own spawnUpdater, excluded by design — so the comment alone is wrong by two words. Deferred because it is a comment inaccuracy with no behavioral consequence and no realistic confusion today (the test names and regexes are self-describing). Promoted to a Fix if someone editing the scan relies on the comment's glob claim to decide where copies are checked.
- **N2: run-check first-invocation timeouts.** Three times in this leaf's passes, the first `akrogon run-check` invocation after inactivity produced zero output until the pi tool timeout (120s, 200s, 400s); each immediate rerun completed in ~10 seconds. Not a leaf defect — infrastructure flakiness in the run-check startup path. Recorded here so the operator can judge whether it recurs across leaves; no evidence collected beyond the pattern. Would promote to a lifecycle issue if it reproduces for other seats.

### Fixes

None.

## Verdict

ready
