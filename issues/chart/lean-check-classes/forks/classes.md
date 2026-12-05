# Classes: which checks go with one approval

## Question

1. Delete the checks that already only warn and the fixed size caps nothing reads? Members: warn-only 7 (`validate-body-blocks`, `validate-section-contract`, `validate-yaml-frontmatter` ordinary findings, `validate-log-size` warning, `validate-tool-budget`, `skill-naming`, the size warning in `index.ts`); caps 4 (`validate-batch` 30,000-token cap and `BATCH_BOUNDARY` marker, `validate-log-size` hard cap, `pretool-read` `artifact-size`, `scan-skill-shape` `checkSize`). (a) delete with their tests; the profile system goes only when no reader survives; (b) keep as warnings.
2. Wording, format and shape checks and repeated type checks inside larger files: (a) approve the rule now, scripts nominate check branches, a second agent decides, the member table with "what still catches it" is shown for one yes at the handoff review; (b) decide each by name.
3. What "goes" means for a check that scores quality: (a) the stop and the skill text's fix-rerun-HALT line go; the number stays only when an existing review step reads it (output or file), else it is deleted; (b) every number kept as evidence; (c) delete all numbers.
4. lean-tests `hook-guard-test-audit` overlap: (a) pause it now until this chart hands off, then it skips tests of deleted checks; (b) let it run; this chart deletes leftover tests afterward.

### Carries

Signposts 3a, 4a with the deterministic-code rule and the eleventh-message correction, 5a, 8a (forks/signposts.md). Split 2a. Map: slots/map-merged.md including "After rebuttals". lean-tests cut-rule 1a (script nominates, second agent, one approval at handoff) as the precedent for 2a.

## Findings

- Members and predicates: map-B.md section 6 (CL1, CL2), map-C.md section 3 (Classes 1-4), map-D.md D2 (C1-C8); rebuttals B D6-D8, C section 4, D R1-R3.
- Q1: E4 in map-merged; D R1 (fatal schema-load branch blocks under every profile; environment overrides unchecked); B, C: zero consumers set `validation_profile` (code search, 8 sampled repos).
- Q2: B D7 (no verified repeated-type member); D R2 (dominance condition; nominate by branch, not code).
- Q3: D R3 and E10 (Flexadur's pinned `write-review-copy/SKILL.md` reruns and HALTs on a finding); C: `find-repeated-passages.ts` and `check-homepage-directions.ts` already print evidence to stdout.
- Q4: C rebuttal section 4; `akrogon status` 2026-12-04: `hook-guard-test-audit` blocked by `scripted-class-cut` and `verify-pin-unlock`, both busy in plan.synthesis.
- Research: Husain and Shankar 2026-09-18 (practitioners-C.md section 2): prune checks whose signal is dead, keep rare protection barriers. Aliabadi, arXiv 2610.32578, 2026-10-23 (fetched by B): replay a rule's trigger without it; deterministic checks stay for code-expressible invariants. Wang and Zhang, arXiv 2611.16289, 2026-11-12: agents drop explicit requirements, so objective checks stay. Mullen and Gunderman, Google, 2026-09-09: noisy checks report a rate, not a block.

## Taken

- 2026-12-04, operator, round 1: "1a | 2a | 3a | 4a"
  - 1a: the 7 warn-only checks and the 4 fixed caps nothing reads are deleted with their tests; each deletion names what still catches the failure. The profile system (strict/balanced/fast, `TAMDOMA_VALIDATION_PROFILE`) goes only after the leaf traces its readers and environment overrides and finds none surviving; the fatal schema-load branch of `validate-yaml-frontmatter` is not in the class and stays. Removed warnings are not counted as fewer blocks. Foreclosed: 1b.
  - 2a: wording, format and shape checks and repeated type checks are cut by rule: a check branch goes when a change to how something is written flips its answer while meaning, authority and result stay the same; a repeated type check goes only when the same check already runs before every use. Scripts nominate by branch, a second agent decides, and the member table with "what still catches it" is shown for one operator yes at the handoff review; no repeated-type member is deleted before that table. Foreclosed: 2b.
  - 3a: for a check that scores quality, the stop goes together with the skill text's fix-rerun-HALT line; the number stays only when an existing review step reads it (stdout or file), else it is deleted. Foreclosed: 3b, 3c.
  - 4a: lean-tests `hook-guard-test-audit` is held until this chart hands off, then skips tests of deleted checks. Mechanism correction by the door: `akrogon pause` holds the whole repository, so the leaf was held with `akrogon stop hook-guard-test-audit` (2026-12-04, printed "stopped: framework/hook-guard-test-audit"); the handoff runs `akrogon start hook-guard-test-audit` with the deleted-check list. Foreclosed: 4b.
  - Fact, 2026-12-05 (watch t1xw): the operator ran `akrogon start hook-guard-test-audit` on 2026-12-04 between 21:12 and 21:32 UTC, after the watch reported `akrogon next --all` failing on the stopped leaf; the watch did not know of the 4a hold. The leaf entered implement at 2026-12-05T07:04:44Z (seat t56b). Whether to hold it again is put to the operator; until then the hold is not in force.
  - Fact, 2026-12-05 (watch t1xw, at the operator's request): hook-guard-test-audit is stopped again with `akrogon stop` (stopped.yaml true), phase implement, seat closed, partial work kept in its worktree; held until this chart hands off. The handoff runs `akrogon start hook-guard-test-audit` with the deleted-check list.
