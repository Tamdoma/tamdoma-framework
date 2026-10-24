# Review A: network-assignment-prepass

- Base reviewed: `51285a0b0ff213667e434f6a6ae167d738457001` (AKROGON_BASE)
- Head reviewed: `a3ca1c34b1ad59091caf2c25e3828bf2ff7bc8e6`
- Verification evidence: `check impl-va-5: 0` (30/30), `check impl-gate-2: 0` (13/13), `check impl-rs-2: 0` (15/15), `verify leaf a3ca1c34b: green` (receipt `check-cheap-1792583078414-2371003.log`).

## Judgment summary

The pre-pass implements design Q1–Q3 faithfully: plan-then-write, strict target parse, tolerant non-target read, upgrade migration by file@to|file@record, protected-pair halt, unprotected release, post-migration occupancy, targets-only writes. `renderSites` drops its per-site migrate; the gate gains `--upgrade`, a pre-pass before prepare, and the omission halt. Docs updated in the three places the plan named. Test corrections carry `Test-Change:` trailers with cited design sources; each corrected expectation traces to a design rule (protected-holder release, strict target parse, record-version requirement). Proof runs postdate the latest change to each test file and its helpers.

## Fixes

**F1 — Non-target-only version groups now run the capacity check and can halt `VARIANT_SPREAD_EXHAUSTED`, a halt the old code could never produce.**
- Location: `scripts/variant-assignment.ts`, the `targetNeedsDraw` guard inside the group loop only wraps the `loadVariantModuleTable` failure path; after the table loads, `uncovered.length > pool - occupied.size` runs unconditionally.
- Realistic source: a real update cycle. Config grows beyond the 6-pair pool with mixed staleness: 3 non-target sites hold `file@1.8.4` missing chrome slots (uncovered in the 1.8.4 group), 4 config sites have no assignment file (orphans counted in every group's uncovered list), and one missing-file target resolves to 1.8.7. The 1.8.7 group draws fine (5 uncovered ≤ 6), but the 1.8.4 group — where draws are discarded because non-targets are never written — counts 7 uncovered > 6 and halts `VARIANT_SPREAD_EXHAUSTED`.
- Consequence today: `renderSites` and `runPhotoGate` halt on a version no target draws on, blocking the run; the old code only capacity-checked groups for targets missing files, so this surface did not exist.
- Gap hit: M10 subset-build accounting parity (design keeps "the same capacity accounting" for groups that actually produce writes); a spurious halt on phantom draws.
- Repair shape: move the `if (!targetNeedsDraw) continue;` decision ahead of `loadVariantModuleTable` so groups with no drawing target skip capacity and draws entirely (duplicate detection and release marking still run).

## Nits

**N1 — "lowest site id keeps" is a string sort.** `list.slice().sort((a, b) => a.siteId < b.siteId ? -1 : 1)` makes `site-10` keep over `site-2`. String order is the simplest reading and deterministic; promote to a Fix only if numeric site ordering is shown to be the intended semantics.

**N2 — Criterion 1's no-reply leg is unexercised.** The test proves files exist via `reply: "skip"`; criterion 1 names `runPhotoGate` with no `--reply`. The pre-pass runs identically before the reply branch, so the proof is adequate, but a literal no-reply call would close the gap.

**N3 — `currentVersion` accepted but unused; `SitePlan.hasFile` dead after planning.** Signature kept per plan D1; report records it. Cosmetic.

**N4 — `PhotoGateHalt` wrapper drops the structured `siteId`.** `VariantAssignmentHalt` carries no site field; messages name the sites, so the CLI output still identifies them, but `HALT <code>` loses the `site=` suffix the old `RenderNetworkHalt` path produced. No criterion names it.

**N5 — `## Implementation notes` absent from plan.md.** The orphan-uncovered accounting (null-planned config sites join every target group's uncovered list, preserving the old M10 charge) and the non-target-group table-load tolerance are implementation refinements not written into the plan; the report names them but a dated notes section was the cleaner home.

**N6 — photo-gate.ts header comment is half-stale.** "runs the frozen bundle's prepare mode so tokens, the variant assignment and the no-photo preview exist" is still true (the file exists by then either way) but now misleads about who writes it. One line would fix it.

## Docs check

`photo-gate.md`, `SKILL.md`, `run.md` updated in place; every path they name exists in the worktree (`scripts/photo-gate.ts`, `run-sites.ts`, `07-build/variant-assignment.json`, `06-images/photos.json`, `photo-request.md`). No `AREA.md` covers dev-render-satellite; `.claude/skills/AREA.md` names no leaf path. `kit/quickref.md` and SKILL.md checklist lines remain accurate (assignment file exists before dist emission; fixture files honored verbatim).

## Report check

report.md commands match plan.md's named runners (`bun test` on the three files + `akrogon verify`); proof runs postdate the latest test/helper change in each file; red-on-base evidence recorded in plan.md; no merge_check claimed. Refresh record present (base moved `152ea7a2` → `51285a0b` during implement; reported in commits).

## Verdict

`fix` — one Fix (F1) for B in check.repair.
