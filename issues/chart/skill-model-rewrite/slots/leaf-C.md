# Slot C: K10 with K6, leaf shape, pilot and order (blind round)

Read 2026-10-05 at main `852bf22ef`. Paths are under `.claude/` unless they start with `forks/` or `slots/`. Sizes are characters of markdown from the working tree with line endings normalised, test and fixture folders left out. They are my own script counts, not git blob counts.

## 1. Unit of a rewrite leaf

### Facts
- U1 97 folders under `skills/`. 84 are real skills. The rest: `_shared`, `_principles`, `_template`, `_fixtures`, and ten generated `meta-batch-slot-N` (out of scope).
- U2 Markdown in scope: 5.14M. Real skills 4.07M, `_shared` 1.01M (221 files), `_template` 25K, `_principles` 16K (8 files).
- U3 Size spread of the 84: 50 under 20K, 17 from 20K to 60K, 9 from 60K to 150K, 8 above 150K. Largest: dev-build-astro 656K, write-content 418K, test-audit-backlink-portfolio 333K, test-audit-technical-seo 251K, arch-create-analytics-config 206K, arch-create-ia 175K.
- U4 Families by injection: 10 parents with 12 batch workers (`batch.parent` in worker frontmatter, for example `skills/write-batch/SKILL.md:14`). The worker's context is built from the parent's kit, libraries and unit subroutines (`skills/_shared/scripts/context-build.ts:160-165,215-238`). Workers are 3K to 10K each. Parents: arch-create-wireframe, design-create-components, design-create-compositions, design-create-mockup, dev-build-astro (2 workers), test-audit-deliverable, test-audit-design-impeccable, test-audit-technical-seo (2), write-content, write-satellite-content.
- U5 No SKILL.md frontmatter injects another skill's file outside a family. Nine `_shared` library files are injected through frontmatter. `humanizer-contract/INDEX.md` has two users, the others one.
- U6 Reads by path in prose are few: 9 skills name a file of another skill (11 links). In `_shared`, 46 files are named from skill markdown: 35 by one skill (22 of them by test-audit-journey-strategy), 8 by two to five, 3 by more. `common-boilerplate.md` is named by 26 skills, `subroutines/targeted/apply-change.md` by 13.

### Options
- O1 One leaf per skill: about 84 rewrite leaves, 50 of them tiny.
- O2 One leaf per family: 10 families, the other 62 skills still alone.
- O3 By size, with families whole.

### Recommended: O3, as a pair of leaves per unit
- A1 A unit is a set of whole files owned by nobody else. A family stays in one unit. Small skills with the same prefix are grouped up to about 200K. A skill above about 200K is split by folder (libraries, kit, each subroutine partition).
- A2 Reason for 200K: the pilot is 175K, and a careful repair plus two audits still left 4 losses (`forks/conservation-proof.md`, probe 6a). One reader does worse on more text.
- A3 Each unit is two leaves. The prep leaf does the K4 scan, the fix commits and the register. The rewrite leaf is blocked by it and changes markdown only. Reasons: the scanner is never the rewriter, the prep merge is the base commit, the "2-3 skills ahead" rule becomes plain parallel work, and the path filter covers a whole leaf diff. Akrogon merges by rebase and fast-forward (`/home/ivan/Work/infra/akrogon/skills/merge-issue/SKILL.md:49`), so one commit per row survives.
- A4 `_shared`: its own units, split by library folder. A file with one user goes into that user's unit (the 22 journey-strategy files). `_principles`: one unit. Acceptance stays per skill inside a grouped unit.

### Pitfalls
- G1 A split skill gets mixed style for a while. Each commit is no-loss by itself, so behaviour holds. Duplicates are removed only inside one leaf's files.
- G2 A grouped leaf stalls on its worst skill. Removed by grouping only skills under 20K with the same prefix.
- G3 A K4 fix for skill X can touch a file owned by an in-flight rewrite of Y. Y rebases and its auditor re-reads only the changed hunks (conservation-proof round 2, 3a).

## 2. Code leaves that come first

One issue, `rewrite-tooling`, eight leaves. Seven are in the request. One is missing from it: the run harness.

| Code | Leaf | Blocked by | Needed before |
|---|---|---|---|
| T1 | render-ready fix (`skills/test-content-quality/scripts/render-ready-core.ts:56-77`) | none | pilot base |
| T2 | lane fix (`hooks/scripts/scan-skill-shape.ts:594-595`) | none | first unit with a lane sentence |
| T3 | checker harness: header hash, row compare, reader snapshot, findings compare, path filter | T1, T2 | pilot prep |
| T4 | IA checker (`skills/arch-create-ia/scripts/`) | none | pilot before-runs |
| T5 | run harness for 3+3 runs (`forks/conservation-proof.md`, 5a final shape: permission-safe launch, time and cost caps, source-revision argument) | none | pilot before-runs |
| T6 | vacuous-test repairs | none | test-verify, design-create-design-system |
| T7 | size fixture | none | write-content family, `_shared/libraries/humanizer-contract/INDEX.md`, `_principles/principles-write.md` |
| T8 | design-create-components local verifier | none | nothing. Its row stays byte-stable meanwhile (K4 round 5, 3a) |

- B1 Why T3 waits on T1 and T2: the snapshot needs exports in `render-ready-core.ts` and a lane call list from `scan-skill-shape.ts`. Those are the two files T1 and T2 change. Doing the small fixes first avoids two leaves editing one function at once.
- B2 Lane sentences exist in five skills: admin-satellite-decommission, its `-abort` and `-stage2`, admin-satellite-status, meta-create-skill. Only those wait on T2.
- B3 Why several leaves and not one: each has its own failing test and its own proof rule (two-direction, four-part, size rule). Independent outcomes can run in parallel (`shapes.md`, Handoff tree).
- B4 Pitfall: every test change at merge needs a `Test-Change:` trailer (`akrogon/skills/merge-issue/SKILL.md:37`). T6, T7 and every K4 fix commit that touches a test must carry it. Write it into those briefs.

## 3. The pilot

Options: O1 repair `slots/probe-repair.patch`. O2 redo from scratch under the final rules.

Recommended: O2.
- P1 The patch still applies at `852bf22ef` and touches no frontmatter line and no inject line (28 files, checked with `git apply --check`). It will stop applying once the K4 fixes C1 to C8, C10, S1 and S2 change the same files before the base.
- P2 The pilot's job is to prove the process the other units will use: prep leaf, register, checker, a rewriter who is not the auditor, audit to zero. A repaired patch proves the patch.
- P3 The patch was written under the prototype rule set. K5 is still open and may change the rules.
- P4 The patch is still useful. Its 50 known losses (36, then 10, then 4) are a free test of the auditor. See P6.

Accepted means all of:
- P5 The T3 checker exits 0 between base and head. Every existing test command gives the same structured result as at base.
- P6 Auditor recall is measured. The auditor reads the original prototype patch blind, and its findings are scored against the 50 known losses. The number goes in the acceptance record. A low number is a gap in the audit method and stops the rollout.
- P7 An audit pass by a non-rewriter finds zero losses on the real pilot diff.
- P8 3 before-runs and 3 after-runs pass the IA checker with no new failure type.
- P9 Size is reported per file and per route from git blobs. It is not a gate.
- P10 Cost is recorded: tokens, wall time, audit rounds, register rows, K4 rows and the judge's score. Section 6 is re-estimated from it.
- P11 Every place where a leaf agent had to guess is listed and folded into the leaf template before the next units are written.

## 4. Order after the pilot

Real dependencies only:
- D1 K9: context-acceptance is at `check.fix` (`issues/open/fork-context-size/context-acceptance/state.yaml:3`). The first prep leaf starts after it merges.
- D2 A rewrite leaf waits on its own prep leaf.
- D3 T2, T6 and T7 block only the units named in section 2.
- D4 A file is in exactly one unit. Two units never share a file, so any two rewrite leaves can run in parallel.
- D5 Nothing else. Shared-first or shared-last is not a dependency: the anchors, headers and routes are frozen, so a rewritten shared file does not break a skill that is not yet rewritten.

Shape:
- W1 Wave 1 is the pilot alone.
- W2 Wave 2 is three units of kinds the pilot does not cover: one family with a worker (arch-create-wireframe, 88K), one group of small skills, one `_shared` library folder. Their guesses are folded in as in P11.
- W3 Then everything else, limited by `max_active: 12` (`akrogon config`). Prep leaves run two or three units ahead of rewrite leaves.
- W4 Largest and most pinned last: dev-build-astro, write-content, `common-boilerplate.md`. This is risk order, not a dependency.

## 5. Authoring surface and taught style

- S1 The no-loss rewrite of the authoring files is an ordinary unit: `_template` (25K), meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, meta-create-extension, `principles-meta.md`. It waits on T2, because meta-create-skill holds a lane sentence.
- S2 The taught-style leaf is blocked by two things: pilot accepted (scope 2a) and K5, which decides the style to teach. It does not block any rewrite leaf. It should land before the last wave so new skills made during the rollout are not written in the old style and then need a second pass.
- S3 Pitfall: the taught-style leaf changes meaning on purpose, so the no-loss audit cannot judge it. Its proof is its own: `skills:scan` findings on a skill freshly made from the template, compared with the K5 rule set.

## 6. Cost and pace

All numbers are estimates until P10 replaces them.
- C1 Rewrite units: about 15 from the eight skills above 150K, 9 mid-size skills, about 10 groups of small skills, about 7 for `_shared`, 1 for `_principles`, 1 authoring. About 43 units, so about 86 leaves in pairs. Plus 8 tooling leaves and 1 taught-style leaf. About 95.
- C2 Tokens: 5.14M characters is about 1.3M tokens of text. Each unit's text is read about ten times (scan, second agent, register, rewrite, audit of before and after, re-audit, route renders). With agent overhead I estimate 40M to 80M tokens for the corpus. The 3+3 runs apply to the pilot only.
- C3 Wall time: with 12 active leaves and about 95 leaves of a few hours each, one to two weeks if nothing stalls. The audit loop is the unknown.
- C4 Done-criteria for a rewrite leaf, in the form `shapes.md` allows (observable result, no test file or count):
  1. The checker command exits 0 for this unit between the named base and head.
  2. The leaf diff touches only markdown files this unit owns.
  3. The acceptance record shows an audit pass with zero losses by an agent that did not write the diff.
  4. Sizes before and after are recorded per file and per route.
- C5 Done-criteria for a prep leaf: every scan row is fixed in its own commit or classed unsure, the register resolves every locator at the leaf's head, and remove-and-run has sorted each row.

## 7. Missed

- M1 The subcommand amendment can be read two ways. `forks/protected-text.md:51` says "every subroutine file a route names stay byte for byte and in place". If that freezes the content, 1.41M characters are frozen, 27% of the corpus (route-named subroutine files in the 43 skills with `routes:`). The target then cannot be met and most leaves have little to rewrite. If it freezes only the path and name, nothing changes. This needs one line from the operator before any unit list is final. I assumed path and name only.
- M2 `framework:verify` is not a blocking check. The destination's checks are `hooks:parity`, `contracts:verify` and `hooks:selftest` (`akrogon config`). So "passes all existing tests" must be a done-criterion that names the T3 checker, which runs the per-skill commands itself. The Fog item "exact test command per skill" must be closed before handoff, because `shapes.md` refuses a handoff with Fog.
- M3 No leaf may own a path under `issues/` (`shapes.md`, Preflight). The register, scan rows and acceptance records need a home in the code tree. Suggested: one folder under `.claude/workflow/`, removed by a last leaf when the chart ends. This must be decided in the T3 design.
- M4 `shapes.md` refuses a handoff while any fork is open. K5, K7 and K11 are open. Tooling leaves do not depend on them. Either the tooling issue is handed off from its own small chart now, or everything waits for K5. Recommended: hand off tooling and the pilot's prep now, so the tools are ready when K5 closes.
- M5 The run harness proof is still owed: "the permission-safe launch is unproven (required proof before handoff)" (`forks/conservation-proof.md:47`). T5 cannot be handed off until that proof is recorded.

## Result

Units are sets of whole files up to about 200K with families kept whole, each as a prep leaf plus a rewrite leaf. About 43 units and 95 leaves. Eight tooling leaves come first, and only T1, T3, T4 and T5 gate the pilot. The pilot is redone from scratch, and the old patch's 50 known losses are used to measure the auditor. The open point that changes everything else is M1: whether the subcommand lock freezes the content of route-named subroutine files, which is 27% of the corpus.
