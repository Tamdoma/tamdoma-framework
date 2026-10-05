# Slot C leaf review: skill-rewrite-tooling drafts, plus round 8 check

Read 2026-10-05 at main `852bf22ef`. Disagreements only. Paths are under `.claude/` unless they start with `issues/`. `D:` is `issues/chart/skill-rewrite-tooling/slots/drafts/`.

## Task 1

### All four repair leaves (spec-mutation-anchors, emitter-crosscheck, slice-boundary-anchors, size-fixture-boundary)
- R1 Each brief has a criterion "test and assertion counts do not go down". That is a test count as a done-criterion. Move it to the design as part of the proof. The four-part proof still records it.

### render-ready-loud
- R2 Criterion 2 says "today's corrected output". Nothing says what was corrected. Today the reader returns seven slugs from `skills/arch-create-ia/SKILL.md:303-312`: home, about, pricing, 404, privacy, terms, contact. Write that list in the brief, or the implementer guesses whether a fix is expected first.
- R3 The design names two skip rules. Today's table needs a third: the row `When uncertain` yields no slug and is not a named template (`SKILL.md:312`, `render-ready-core.ts:75`). The design allows a new rule, so this is buildable. Name the rule as an exact match on that cell, or a reworded real row can hide behind a loose skip.
- Other parts: no disagreement. Code lines are right.

### lane-orphan-check
- R4 Brief Why is wrong on one skill. Four skills hold the sentence in SKILL.md, each after `Invoke` (`skills/admin-satellite-decommission/SKILL.md:38`, `-abort:36`, `-stage2:33`, `admin-satellite-status/SKILL.md:38`). meta-create-skill holds it only in `kit/orchestration.md:3` and two kit templates, as text it teaches. The scan reads SKILL.md only (`hooks/scripts/scan-skill-shape.ts:246-247`). This was my own earlier count, and it was loose. So meta-create-skill does not wait on this leaf. Its taught copies need register rows instead.
- R5 "Next to it" is not defined for the new direction. `crossSkillAdjacentText` starts from a directive line (`:565,598`). Say it: an orphan is a lane sentence that lies inside no recognised directive's checked span (`:601-607`). State also that the rule reads SKILL.md only, like the existing rule.
- Other parts: no disagreement. Criterion 2 can be met: `_template` is skipped (`:183`) and its sentence is wrapped over lines.

### rewrite-proof-harness
- R6 The diff range is not defined. After a rebase or with a moved main, `git diff base head` shows other leaves' changes. Say: the diff is from the merge base of base and head, or base must be an ancestor of head, else exit 2.
- R7 Test commands run in two different environments: base in a fresh worktree, head in the working tree. The design reports a base failure as pre-existing (`D:rewrite-proof-harness/design.md:60`). A test that fails at base only because the fresh worktree lacks an ignored file then hides a real failure at head with the same identity. Fix: run head in a second detached worktree built the same way.
- R8 `reader: <file:function>` is free text (`design.md:56`). The harness cannot call an unknown function with unknown arguments. Make it a closed list of reader ids with fixed signatures (slug reader, call list, connector ops), and exit 2 on any other id.
- R9 Findings from test commands: say how failing test names are read (for example bun's junit reporter). Say the rule for commands that are not bun tests: identity is the command and its exit code.
- R10 Criterion 3 says an inject line may not "move". Line numbers change when prose above shrinks. Say: the ordered list of inject lines is byte-equal at base and head. I checked that no other `!` command line exists in skill markdown, so matching `inject-context.ts` loses nothing today.
- R11 Missing from every leaf: the remove-and-run step that sorts register rows (protected text 3a, copied at `design.md:10`). It is scripted work. Add it to `rewrite-register.ts` or list it under Excluded with its owner.
- R12 "Fingerprint correctness is checked separately" is copied (`design.md:22`) and no criterion or exclusion covers it.

### model-run-harness
- R13 The design contradicts itself. Line 38 makes `run-context-acceptance.ts` an owned edit for the lock. Line 48 lists the context-acceptance run driver as not owned.
- R14 Rebuilding deletes the whole consumer folder (context-acceptance worktree, `workflow/scripts/lib/context-acceptance-consumer.ts:5-12`). Not stated: whether each of the N runs starts from a rebuild, and that run output must be copied to `--out` before the next rebuild. Without a reset, run 2 sees run 1's output.
- R15 A stale lock after a killed run is not covered. Store the pid and treat a dead pid as free.
- R16 Cache key: "the consumed source set" cannot be computed without tracing reads. Use the git tree hash of `.claude/` at `--rev`. Before-runs all use one base, so nothing is lost.
- R17 Criterion 7 names no skill, input or judge. Both recorded proofs used a probe, not a real skill (`readiness.yaml:29,39`). Pick a skill that writes a deliverable through the hooks, or the pilot is the first run to find a denied tool.
- R18 `blocked-by: context-acceptance` is real. That leaf is now at `check.repair` (`issues/open/fork-context-size/context-acceptance/state.yaml:3`), so the cited lines (f184f6b12) can still move.

### spec-mutation-anchors, emitter-crosscheck
- R19 emitter-crosscheck Why says a rewrite could rename an emitted code. A rewrite cannot touch the `.js` emitter. The real case is the spec dropping a declared code. Lines and the two codes are right, and the spec declares both (`skills/test-verify/subroutines/verify/meta-content-coverage.md:96-97`).
- spec-mutation-anchors: no disagreement beyond R1.

### slice-boundary-anchors
- R20 The counterexample in criterion 1 holds no `path_class`, so the old test passing on it is not false. Add `path_class` inside the `output_path` entry and break an anchor. Then the old test passes and should not. Today the frontmatter has no `path_class` and the anchors are at lines 60 and 63.

### size-fixture-boundary
- R21 Cannot be built as written. `buildContext` takes its root from the script's own location and refuses any other (`skills/_shared/scripts/context-build.ts:15-16,130`). A fixture skill under `hooks/tests/fixtures/` is never found, and the design lists paging code as not owned. A fixture under `skills/` would break the skill count tests. The design must pick one: own a root argument in the context build and fit commands, or copy the scripts and fixture into a temp root and run them there, as the acceptance consumer does.
- R22 Criterion 1 asks for a "meaning-keeping cut" large enough to make the old tests fail. The needed size is not measured. Any cut of the needed length proves the point. Drop "meaning-keeping".

### Points A1-A6
- A1 Sound. Trust is per path and an untrusted folder ignores settings allow rules (`issues/chart/fork-context-size/forks/checks-acceptance.md:40-41,56`). Conditions: R13, R14, R15. One path also means runs are serial across all leaves. Say whether a second caller waits or is refused.
- A2 Sound only if the path filter runs first and the snapshot is skipped when it fails. Also apply R7.
- A3 Small widening. A rewrite cannot delete the emitter, so no rewrite leaf needs it. It is the same defect (a check that cannot fire) and fits the four-part proof. Keep it, and label it in the design as beyond the 4a row.
- A4 Agree. Second reason: its anchor is in the `routes:` map (`hooks/tests/shared-promotion.test.ts:189-194`), which is frozen twice.
- A5 Small gap. The test-verify tests run in the merge check (`package.json:31`, inside `framework:verify`), not in a blocking check. A rewrite leaf sees them only if its register lists the command. Remove it: the register builder emits the test command for any skill with a `test/` folder.
- A6 Missing: R11 and R12. Nothing else.

## Task 2: round 8

- S1 2a conflicts with 1a. "Split by route" cannot work for the three large units, because route-named files are frozen. Their open text is the SKILL.md body, kit and libraries. Split by folder, or say that "route" means the libraries each route loads.
- S2 2a has no unit list. "Small same-prefix skills together up to about 200K" gives different groups to different planners. One script should write the list once, with eligible sizes from the harness, before any leaf is drafted.
- S3 3a: "the prep merge is the rewrite base" stops being true after other leaves merge. Same fix as R6.
- S4 3a: the cross-owner fix leaf has no stated edge. Say which leaves are blocked by it: the prep leaf of every unit it touches.
- S5 3a: the register must be "checked by a second agent" (protected text 3a). Say who that is inside a prep leaf, for example the lifecycle's reviewer slot.
- S6 5a is not blind as stored. The patch and all three answer files are tracked in git, so every worktree holds them. The auditor must run in a checkout without `issues/chart/`.
- S7 5a counts only found losses. An auditor that flags every hunk scores 100%. Add a cap on false findings, or score only findings a second agent confirms as real.
- S8 5a: "at least 90%" needs one frozen numbered list. The three files overlap (36, 10 and 4). Dedupe it once before the run. The patch still applies at main, so the base is `852bf22ef`.
- S9 5a: a rerun on the same cases after a method change tunes the method to those cases. Hold back part of the list for the rerun, or record this as a known limit.
- No conflict with an earlier lock found, other than S1.

## Result

Seven leaves are buildable after small text fixes. One is not: size-fixture-boundary cannot load a fixture skill, because the context build is fixed to the real skills root and the leaf does not own that code (R21).
