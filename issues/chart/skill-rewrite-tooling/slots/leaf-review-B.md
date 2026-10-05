# Slot B leaf review

Checked main `852bf22ef`. `D/` below means `issues/chart/skill-rewrite-tooling/slots/drafts/`. `M/` means `issues/chart/skill-model-rewrite/`. Drafts were not edited. Counterexamples were checked in memory.

## Task 1

### model-run-harness

F1. Ownership contradicts itself. `D/model-run-harness/design.md:38` owns the acceptance driver's shared-lock edit. `:48` excludes that driver. Add `.claude/workflow/scripts/run-context-acceptance.ts` to the owned files and narrow the exclusion. Use one absolute lock path outside the deleted consumer, shared across worktrees. A relative `.temp/` lock per worktree would not protect the single absolute `CONSUMER_ROOT` (`context-acceptance-consumer.ts:27,156` at `f184f6b12`).

F2. Cache validity is incomplete. `D/model-run-harness/brief.md:17` omits `--prompt <file>` from the key. A changed invocation can reuse a result from the old invocation. Hash prompt bytes and the executed judge's source, not just its command string. Define reuse as distinct completed runs with passing launches and judges. One matching record must not become all N trials. `:4` requests N runs, and `M/forks/conservation-proof.md:56` requires 3/3.

F3. The live-run repair rule is missing. `D/model-run-harness/design.md:28` names the live proof but does not state its repair scope or when changed stages must run again. Copy the applicable rule from `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`. A result recorded before a later harness fix cannot prove the final commit.

A1 trusted-path reuse: No disagreement. The prerequisite is real and named in the brief. The recorded trust is path-specific (`issues/chart/fork-context-size/forks/checks-acceptance.md:40,56`). F1 concerns the lock and ownership, not a new trust step.

### rewrite-proof-harness

F4. A2 is sound only after establishing which checkout supplies dependencies. `D/rewrite-proof-harness/design.md:58` assumes head's installed dependencies match `--head`. `brief.md:4` accepts two named revisions. A prose-only difference between historical base and head does not prove the invoking checkout has their package and lockfile versions. Require a checkout/dependency match or install the named revision's frozen dependencies. Reject invalid inputs before taking snapshots.

F5. The command narrows two copied locks. `D/rewrite-proof-harness/design.md:62` detects only `inject-context.ts` commands, although `:27` and `M/forks/protected-text.md:51` freeze every `!` command line. `brief.md:12` also permits moving protected spans within an owned file. The copied lock at `design.md:27` requires their place to stay unchanged. State how locators detect relocation without freezing surrounding editable line numbers.

F6. Fingerprint correctness has no owner. It is copied at `D/rewrite-proof-harness/design.md:22` but has no criterion or execution path. Assign its separate check, or explicitly name the existing command that proves it. Changed hashes may be ignored during comparison only after their correctness is checked (`M/forks/protected-text.md:44`).

F7. Findings comparison needs a complete failure boundary. `D/rewrite-proof-harness/design.md:60` reduces test findings to file and test name, while `brief.md:17` requires affected contract and multiplicity. It says nothing about compilation failures, a missing command, or unparsed nonzero output. Those must fail rather than become an empty findings list. Define the adapter for each supported output and preserve report-only contract warnings (`.claude/workflow/scripts/contracts-verify.ts:1073`).

### render-ready-loud

F8. `D/render-ready-loud/brief.md:11,13` makes the pinned test and a named fixture runner into criteria. State the reader's expected slug result and preserved consumer verdicts as outcomes. Keep the independent literal pin and fixture command in the proof section. The criterion rule is `/home/ivan/.claude/skills/chart-issues/assets/shapes.md:252`.

### lane-orphan-check

F9. The export drops the route required by its copied lock. `D/lane-orphan-check/design.md:13` requires source, target and route. `:36` returns source, target, file and verb. Changing action `stage_1` to `stage_2` leaves those four fields equal (`.claude/skills/admin-satellite-decommission/SKILL.md:38`). Define the route/invocation selector in the exported result or provide its independently checked register row.

F10. The five-skill claim needs correction. `D/lane-orphan-check/brief.md:7` includes meta-create-skill. Its canonical sentence is authoring guidance in `kit/orchestration.md:3`, not a root directive. The existing scanner checks `skill.content`, meaning SKILL.md only (`.claude/hooks/scripts/scan-skill-shape.ts:247,585,737`). State which files the new export scans and exclude instructional examples from runtime calls. Do not infer a runtime call from that guidance.

### spec-mutation-anchors

F11. `D/spec-mutation-anchors/brief.md:12`, `D/emitter-crosscheck/brief.md:13`, `D/slice-boundary-anchors/brief.md:12` and `D/size-fixture-boundary/brief.md:12` are test/assertion-count criteria. Move those required conservation proofs into the implementation proof section. Keep behavioral outcomes in criteria. This preserves 4a while meeting the criterion rule (`shapes.md:252`).

A4 shared-promotion exclusion: No disagreement. No false pass was established. Its conflict case positively expects `subroutine-conflict` (`.claude/hooks/tests/shared-promotion.test.ts:319`). A missing fixture mutation can turn that test red.

### emitter-crosscheck

F11 also applies here. A3 missing-emitter refusal: No disagreement. It closes the same cross-check's existing skip path (`.claude/skills/test-verify/scripts/verify-spec-contracts.ts:175,179`). It needs its own missing-file red/green proof in addition to the undeclared-code counterexample.

### slice-boundary-anchors

F11 also applies here. No other disagreement. Both missing-boundary cases reproduce a false pass on today's text. The proposed ownership can repair them without changing the skill.

### size-fixture-boundary

F12. Specify the fixture's runtime root. `D/size-fixture-boundary/design.md:29,31` puts it under hooks/tests/fixtures and calls the real builder. That builder reads skills under its module-relative root and has no root argument (`.claude/skills/_shared/scripts/context-build.ts:16,124,314`). Changing the spec root alone cannot select the fixture skill. Name an isolated copied runtime tree and run the real CLI/hook there, or explicitly own a narrow root-taking interface. Keep real worker coverage. The retained batch fit is at `.claude/hooks/tests/context-paging-walk.test.ts:293`, not `:162`.

F11 also applies here. `brief.md:13` additionally makes a named unchanged test outside ownership into a criterion. Keep that retained-coverage obligation in the design and proof.

### A5 blocking integration and A6 inventory

F13. Tests of a harness on fake repos do not run that harness against a real rewrite. `D/rewrite-proof-harness/design.md:45,48,52` promises a guard every merge runs but owns neither blocking-check wiring nor a real-register invocation. `D/spec-mutation-anchors/design.md:24` and `D/emitter-crosscheck/design.md:24` rely on a future test-verify register. Their suites currently run through the merge check (`package.json:31,149`), outside `hooks:selftest` (`:8`). Name who makes real-register proof and these commands mandatory for affected rewrite leaves. New hook test placement alone does not do this.

A6 leaf inventory: No disagreement. These are the eight mechanisms in `M/slots/leaf-merged.md:22` after excluding the IA checker and components verifier. F13 is missing integration responsibility, not evidence for another mechanism leaf.

## Task 2: round 8 final shape

1a route freeze and two size reports: No disagreement. Keep JavaScript string length from LF Git blobs and count shared files once (`M/forks/conservation-proof.md:24,33`). A size target cannot open frozen text.

F14. 2a needs file manifests before leaf writing. `M/forks/leaf-shape.md:34` does not assign shared/principles files or explain route chunks when route files themselves are frozen. Define chunks as work within existing files, never file splits or moves (`M/forks/protected-text.md:34,51`). Keep workers beside parents and acceptance per skill. The chosen grouping is buildable after eligible paths and shared ownership are assigned.

F15. 3a conflicts with the stated pilot order. `M/forks/leaf-shape.md:16` puts pilot prep before the IA checker. `:35` makes that prep merge the rewrite base. The checker needs the prep's C10 fix. Its later code commit would then appear in base-to-head and fail the prose-only path filter (`D/rewrite-proof-harness/brief.md:12`). Put the C10 fix and IA checker before the final pilot register/prep merge, or settle another base rule explicitly. All prerequisite checker code must exist at both revisions (`M/forks/protected-text.md:46`).

F16. 5a's 90% gate needs a versioned case list and scoring boundary. `M/forks/leaf-shape.md:37` combines grouped findings from the original patch, E1-E10 restorations (`M/slots/probe-repair-C.md:83`) and F41-F44 found on the repaired patch (`M/slots/probe-reaudit-B.md:3,7`). Map each confirmed case to the chosen original patch and base, remove duplicates and non-loss observations, and fix the denominator before the blind run. Specify whether the score is the first blind pass or accumulated audit rounds. Use fresh-context auditors on retries. Keep the separate zero-loss acceptance rule (`M/forks/conservation-proof.md:57`).
