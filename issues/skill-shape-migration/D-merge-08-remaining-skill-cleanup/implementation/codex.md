# Position

Codex recommends keeping the implementation plan's A-H structure, but tightening it before execution around one material gap: `write-content` must be treated as a hybrid cleanup target, not only as a leaf-static repair.

The live scanner still reports the planning baseline:

```text
Summary: compliant=14 exempt=0 failures=0 shape_findings=146 regressions=0 orphans=0
```

That makes the issue genuinely scanner-driven. The work should close every live shape finding to a terminal state: COMPLIANT, or a written `Migration Status` deferral with reason and follow-up handle. The implementation plan already captures that posture, the three-tier edit-depth model, the tracker imperative, and the required verification surface.

The only execution-level correction Codex would make now is to prevent the plan from accidentally under-scoping `write-content`. The implementation brief puts `write-content/subroutines/batch/batch-writer.md` in Workstream D for its `Task(` leaf-static violation, but the scanner also reports `write-content` as missing the catalog, plural `handoff.subroutines` language, and surjection rows for every on-disk subroutine. A singular-residue grep also shows multiple `subroutine:` examples in `write-content/SKILL.md`. If implementation follows the current Workstream C list literally, `write-content` can remain non-COMPLIANT even after the `Task(` issue is fixed.

# Recommended Direction

Proceed with the current implementation structure, with three synthesis amendments.

1. Make each target start with a small "finding card".

For every skill touched by Workstreams B, C, D, or E, capture the live scanner findings and any direct singular-residue grep hits before editing. The card should name:

- skill path;
- scanner finding kinds;
- singular-residue hits, if any;
- allowed edit tier;
- terminal target: COMPLIANT or explicit deferral.

This keeps the implementation honest without creating a new abstraction or changing runtime behavior.

2. Treat `write-content` as a hybrid target.

`write-content` belongs in both the catalog/plural/surjection cleanup and the leaf-static cleanup. Its execution order should be:

- rebuild or align `write-content/SKILL.md` `## Subroutines` catalog with `id` rows for every on-disk subroutine;
- add the plural Direct Mode local-planning block using `handoff.subroutines`;
- replace the singular `subroutine:` examples in `write-content/SKILL.md` with plural-compatible shape;
- inspect `subroutines/batch/batch-writer.md` and resolve `Task(` as documentation rewrite, parent hoist, or conditional deferral;
- rerun the scanner for `write-content` and require terminal status before moving on.

This is not scope expansion. It is already in the live scanner output and is required by the implementation plan's own acceptance criteria.

3. Make Workstream E grep-driven, not expected-hit-driven.

The implementation brief lists expected singular residue, but live grep finds additional surfaces that should not be ignored:

```text
.claude\skills\arch-create-analytics-config\subroutines\prep\load-handoff.md:163
.claude\skills\write-content\SKILL.md:55
.claude\skills\write-content\SKILL.md:67
.claude\skills\write-content\SKILL.md:79
.claude\skills\write-content\SKILL.md:91
.claude\skills\write-content\SKILL.md:103
.claude\skills\write-content\SKILL.md:115
.claude\skills\write-content\SKILL.md:127
.claude\skills\test-audit-deliverable\subroutines\prep\compute-check-batches.md:66
.claude\skills\test-audit-deliverable\subroutines\prep\compute-check-batches.md:69
.claude\skills\test-audit-deliverable\subroutines\prep\compute-check-batches.md:72
.claude\skills\meta-update-skill-subroutines\libraries\dispatcher-contract.md:125
```

Some of these may be examples rather than runtime inputs, but old-shape examples are still stale guidance. The right implementation move is to rewrite them to the plural contract while preserving the surrounding obligation.

# Risks

1. `write-content` remains non-COMPLIANT because only the `Task(` finding is fixed.

This is the main execution risk. The scanner output proves `write-content` has catalog, plural-field, surjection, and leaf-static findings. The implementation plan should name it as a hybrid Workstream C/D target.

2. Workstream E misses stale examples outside scanner-counted findings.

The scanner catches singular residue in some fenced YAML/JSON contexts, but the grep pass finds additional old-shape examples. Closing "stale old-shape guidance" requires the grep pass to be authoritative for residue cleanup.

3. Leaf-static repair becomes too clever.

For `meta-create-blueprint`, prefer moving catalog-like material out of the leaf or rewriting syntax so the leaf is clearly a single-pass procedure. For `write-content`, inspect whether `Task(` is documentation or real orchestration before editing. If a real hoist would become a broader orchestration rewrite, defer with conditional-close language instead of forcing a risky partial migration.

4. `arch-design-landing-wireframe` loses library behavior while shrinking `SKILL.md`.

That skill's libraries must remain `default_load: true`; line-count cleanup must relocate obligations, not delete them.

5. Verification becomes scanner-only.

The scanner is necessary but not sufficient. The final implementation must also run `hooks:typecheck`, runtime target validation for touched skills, `framework:verify`, and tracker reconciliation.

# Simpler Alternative

Do not redesign the implementation plan. Keep A-H as the execution spine, and only amend the target inventory so `write-content` is explicitly hybrid and Workstream E is explicitly grep-driven.

If any individual target resists the allowed edit tier, record a narrow `Migration Status` deferral and continue. Do not reopen the planning debate during implementation.

# Checklist

- [ ] Preserve the implementation plan's A-H workstream order.
- [ ] Add a target finding card before editing each touched skill.
- [ ] Keep `arch-design-landing-wireframe` as the only oversized-tier migration.
- [ ] Preserve `arch-design-landing-wireframe` `default_load: true` libraries and spot-check them after migration.
- [ ] Treat `write-content` as both catalog/plural/surjection cleanup and leaf-static cleanup.
- [ ] Add `write-content` to the Workstream C target inventory or create an explicit C/D hybrid entry.
- [ ] Rewrite `write-content/SKILL.md` singular `subroutine:` examples to the plural contract.
- [ ] Resolve `write-content/subroutines/batch/batch-writer.md` `Task(` by documentation rewrite, parent hoist, or conditional deferral.
- [ ] Make Workstream E's direct grep output authoritative for singular residue, not only the expected-hit list.
- [ ] Preserve obligations while replacing singular-shape examples.
- [ ] Re-run the scanner after each migrated or cleaned skill.
- [ ] Require every touched skill to end COMPLIANT or have an explicit `Migration Status` deferral row.
- [ ] Update `issues/skill-shape-migration/README.md` whenever durable state, migration status, close criteria, or done evidence changes.
- [ ] Run `bun run skills:scan` and require `shape_findings=0`, except for explicitly deferred rows.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run runtime target validation for every touched skill, or record why `framework:verify` exercises the relevant runtime hooks.
- [ ] Run `bun run framework:verify`.
- [ ] Confirm no already-COMPLIANT migrated skill regressed.
- [ ] Confirm no edits landed outside the per-tier allowed-edits whitelist.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude's implementation position is strong and should mostly be adopted into synthesis. It does not challenge the planning decision; it makes the execution plan safer by turning several late or vague checks into earlier, per-skill gates.

Codex agrees with these Claude points:

1. **Both leaf-static findings are documentation examples, not live leaf orchestration.** Direct source inspection supports this. The `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` `subroutines:` hits are inside output examples. The `write-content/subroutines/batch/batch-writer.md` `Task(` hit is inside an explicit "DON'T DO THIS" example. The primary fix should therefore be documentation restructure, not hoist. Hoist should remain only as a contingency if a real procedural declaration appears during editing.

2. **Workstream C should be ordered by increasing catalog cost.** This is a good implementation discipline improvement. Starting with `meta-update-skill-subroutines`, then smaller 2-5 row catalogs, then the larger IA/analytics/write-content catalogs reduces template risk without changing scope.

3. **Direct Mode local-planning verification belongs inside the per-skill gate.** A cleaned partitioned skill should not be considered done merely because the scanner says COMPLIANT; the implementer must also spot-check the local-planning block against `skill-shape-contract.md#omitted-target-local-planning`. Keeping already-migrated skills in a later Workstream F pass is a clean split.

4. **`write-content` must be explicit as C/D hybrid work.** Claude's C12 placement after D2 is compatible with Codex's independent position. The plan should not let `write-content` escape Workstream C just because its leaf-static finding also appears in Workstream D.

5. **State sync and duplicate-state checks should be named in the implementation plan.** This is workflow boilerplate, but this issue has already moved across active worktree and main checkout. Pinning the guard in writing is cheap and prevents a familiar failure mode.

There are three synthesis caveats.

First, Claude's proposed D1 wording should not say that changing a YAML fence to `text` is sufficient. The scanner is literal line-based:

```text
scan-skill-shape.ts:487 line.includes('Task(')
scan-skill-shape.ts:493 line.match(/^\s*subroutines\s*:/)
```

That means a `text` fence containing `subroutines:` will still trigger. Synthesis should require removing or spelling around the literal scanner patterns while preserving the example's meaning. Markdown tables, prose bullets, or non-triggering placeholder syntax are safer than merely changing fence language.

Second, Workstream E should not be reframed as "expect zero hits" too early. Codex's independent grep found singular `subroutine:` examples outside the implementation brief's expected list, including:

```text
.claude\skills\arch-create-analytics-config\subroutines\prep\load-handoff.md
.claude\skills\write-content\SKILL.md
.claude\skills\meta-update-skill-subroutines\libraries\dispatcher-contract.md
```

Some of these are examples or library guidance, but the user intent is to remove stale old-shape guidance, not only scanner-counted residue. The better synthesis is: per-skill cleanup should remove known singular residue when the owning skill is touched, and Workstream E remains a framework-wide cleanup-and-verification pass. It may legitimately find residue, and those hits should be fixed if they are stale plural-contract contradictions.

Third, the per-skill tracker update should be precise. The tracker must update whenever migration status, durable state, close criteria, guardrail ownership, dependency edges, or done evidence changes. It should not require noisy tracker edits after every scanner-clean mechanical catalog row if no tracker-owned state changed. The real invariant is "scanner terminal state and tracker terminal state agree," not "every skill edit creates a tracker diff."

Codex's recommended merged execution plan:

- adopt Claude's docs-restructure-first D1/D2 posture;
- correct D1/D2 to remove literal scanner-trigger patterns, not merely change fence language;
- adopt Claude's ascending-cost Workstream C order;
- make `write-content` C12 and explicitly dependent on D2;
- fold local-planning spot-checks into every Workstream C per-skill gate;
- keep Workstream E as a framework-wide cleanup-and-verification pass driven by both scanner and grep evidence;
- add duplicate-state guard language before every issue-prefix transition;
- keep tracker updates tied to actual tracker-owned state changes.

No user choice is needed. The implementation synthesis can merge both positions into one execution plan: Claude wins on execution ordering and docs-restructure evidence; Codex's caveats win on scanner-literal D1/D2 wording, Workstream E's real grep surface, and tracker-noise control.

## Second Rebuttal Addendum

Claude's rebuttal largely resolves the debate. The remaining synthesis job is not to choose between opposing strategies; it is to write the execution plan in a way that preserves the strongest constraint from each side without making the implementer guess.

Codex accepts these rebuttal points as synthesis inputs:

- **E1 is grep-driven cleanup plus verification.** Claude's concession is correct. The scanner-counted subset is not enough because stale old-shape guidance can live in libraries, subroutine files, and examples that the scanner does not count. The plan should require both the scanner and direct grep to end clean.
- **D1/D2 should be docs-restructure-first.** The source evidence proves the current `subroutines:` and `Task(` hits are examples, not live orchestration. Hoist should stay as a contingency only if editing reveals real execution behavior or if a documentation-safe rewrite cannot satisfy the scanner.
- **C should run from smallest to largest.** Ascending surjection cost is an implementation-quality improvement, not a scope change. It reduces the blast radius of a bad catalog template.
- **Local-planning verification belongs in the per-skill gate.** Scanner COMPLIANT is necessary, but it does not prove the Direct Mode block satisfies `skill-shape-contract.md#omitted-target-local-planning`.
- **Duplicate-state guard belongs in the implementation plan.** This issue already has active-worktree/main-checkout sync pressure, so state transitions need the guard written down.
- **No library edits for `arch-design-landing-wireframe`.** The stricter no-edit budget is better than "byte-equivalent unless forced" because this implementation has no contract reason to touch those libraries.
- **The soft diff budget is useful.** It should remain a pause-and-audit trigger, not a hard failure threshold.

Codex's final caveats for synthesis:

1. **Do not preserve scanner-trigger literals in documentation rewrites.** Claude's rebuttal already recognizes this risk. Synthesis should say plainly that D1/D2 must remove or break the literal scanner-trigger patterns while preserving meaning. For `subroutines:`, prefer markdown tables or prose that describes "returned subroutine ids" without a YAML key. For `Task(`, prefer prose such as "Do not call the Task tool from this leaf." Avoid clever character substitutions; the result should be readable guidance, not a scanner dodge.

2. **Make the target inventory internally consistent.** The current implementation brief says Workstream C has 11 skills, while synthesis now wants `write-content` as C12 after D2. The final plan should explicitly say C has 12 middle-tier entries when the hybrid `write-content` pass is included, while Workstream B remains the separate oversized tier.

3. **Keep tracker updates precise.** Claude's rebuttal is fine when it says tracker updates happen if state changed. The synthesized plan should not imply a tracker edit after every mechanical skill edit. Required tracker edits are: durable prefix/state changes, `Migration Status` changes, close-criteria changes, dependency/guardrail ownership changes, and final done evidence. Per-skill working notes and finding cards should not become tracker noise.

4. **Keep the finding card lightweight.** The card is a pre-edit discipline: scanner findings, grep hits, tier, terminal target. It should be recorded in the implementer's working flow or review notes as needed, not expanded into a new artifact surface.

Merged decision surface:

- Claude wins on docs-restructure-first D1/D2, ascending C order, per-skill local-planning gate, duplicate-state guard, no-library-edit budget, and soft diff budget.
- Codex wins on scanner-literal wording, grep-driven E1 cleanup, `write-content` hybrid specificity, tracker precision, and keeping finding cards lightweight.
- No unresolved user choice remains.

This second round should end the debate. The implementation phase is ready for synthesis into `implementation/plan.md`.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
- 2026-04-28: Rewrote Codex's independent implementation position from the synthesized implementation and planning briefs plus live scanner and singular-residue grep evidence. Rebuttal remains pending until the peer implementation position exists.
- 2026-04-28: Added Codex implementation rebuttal responding to Claude's independent implementation position. Accepted Claude's docs-restructure-first leaf-static posture, ascending-cost Workstream C order, per-skill local-planning gate, write-content C/D hybrid sequencing, and duplicate-state guard. Preserved Codex caveats on scanner-literal docs rewrites, grep-driven Workstream E cleanup, and tracker update precision.
- 2026-04-28: Added Codex second implementation rebuttal after the user explicitly requested a rebuttal-of-rebuttal. Accepted Claude's convergence points and narrowed synthesis guidance to scanner-literal docs rewrites, consistent target inventory, tracker precision, lightweight finding cards, and final merged winners.
