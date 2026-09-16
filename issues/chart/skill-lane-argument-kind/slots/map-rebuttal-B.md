# B focused check and disagreement-only rebuttal

Checked the merged map, seed #11, and live files at framework HEAD d6e72a03015913ca91dd87ffcc5e7f7af1b064ac. No invocation or selftest reproduction performed.

## 1. Focused check: Chart 1

### F1. Layer inventory: confirmed with corrections

- **L0, template/generation:** `.claude/skills/_template/SKILL.md:137` and `:140` contain the injected blocks. `.claude/skills/meta-create-skill/SKILL.md:72` and `:75` are that skill's own startup blocks, not proof of what its generator emits. Its actual template references are at `:37` and `:38`. Neither referenced kit template nor the generator subroutines matched the injected-block search. The whole-skill kit template instead requires handoff loading in its body at `.claude/skills/meta-create-skill/kit/skill-template.md:123`, explicitly halting on empty arguments at `:128`. The general template likewise assumes handoff input at `.claude/skills/_template/SKILL.md:214`. Keep template ownership in scope, but do not claim editing meta-create-skill's own injection automatically propagates to generated skills. Include body-level startup requirements in the compatibility inventory where a skill is intended to support positional input.
- **L1, injected blocks:** Confirmed. Correct the merged guard claim: current `.claude/skills/admin-project-init/SKILL.md:11` and `:14` are unguarded. Factory-update is guarded at `.claude/skills/admin-factory-update/SKILL.md:12` and `:15`. Seed #11 describes local consumer changes, not current framework state. `.claude/skills/_shared/scripts/inject-context.ts:14` exits 2 for empty arguments, `:67` rejects missing paths, and `:68` parses existing content as JSON. An existing file alone is not proof of a handoff.
- **L2, PreToolUse:** Confirmed, with complete paths: `.claude/hooks/infrastructure/enforcement/normalize.ts:66` assigns args to handoffPath. At `:71`, it attempts ownership preparation before parsing. `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:35` blocks a missing argument, `:43` blocks a missing/unparseable handoff, and `:51` validates parsed handoff schema. This applies to registered framework skills, as defined by `.claude/hooks/infrastructure/enforcement/normalize.ts:106`, rather than a name-prefix test. No `user-invocable` match exists anywhere under `.claude/hooks/`. Classification must happen before handoff-specific preparation, not merely bypass the schema rule afterward.
- **L3, PostToolUse:** Confirmed as a layer, but the header's mandatory-log description is not the runtime contract. `.claude/hooks/posttool/posttool-skill.ts:49` accepts a log path from output text or handoff. Missing log only warns at `:62`. A no-handoff/no-log call can still run verification gates at `:508`; completion/progression requires a real log at `:512`. The direct-completion branch at `:90` is therefore not what permits no-log returns. The hook exits through drainAndExitAllow at `:522`, including after caught errors. Decide which direct-call logging and verification behavior should remain. Do not describe it as an unconditional handoff-log blocker or a complete direct-call bypass.

The pre/post scripts are registered for the Skill matcher at `.claude/settings.json:80` and `:122`. Actual slash-command hook delivery still requires a live check.

### F2. F-signal: keep the fork, correct the proposed discriminator

`user-invocable: true` is a skill capability, not evidence of this invocation's origin. A direct command may also execute in a fork: `.claude/skills/admin-activate-workspace/SKILL.md:17` specifies `context: fork`, while `:19` permits user invocation and `:61` through `:63` accept blueprint/workspace names. Use “direct positional invocation” versus “handoff dispatch” rather than “direct versus forked.”

The conjunction “user-invocable AND existing handoff file” is not sufficient. If used to identify dispatch, it excludes handoff-only skills without that flag. If its false branch grants direct execution to user-invocable skills, a missing dispatch file becomes a positional call and evades the existing failure at `handoff-schema.ts:43`. An existing unrelated file also reaches inject-context's JSON parse at `inject-context.ts:68`.

The material question is which explicit invocation contract separates positional input from intended handoff input, including nonexistent and malformed handoffs, while preserving schema enforcement for dispatch. Keep this open. Capability metadata and file validity can support that contract, but file existence cannot alone establish intent. Apply the settled classification consistently to injection, pre-hook preparation/enforcement, and post-hook behavior.

### F3. F-form: confirmed, with another failure case

Agree that shell substitution must be checked separately in actual direct-command and Skill-tool invocations. `.claude/skills/_template/SKILL.md:137` still uses the braced form, whereas inject-context receives bare `$ARGUMENTS` at `:140`. The seed's shell guard does not resolve the reported substitution disagreement. Preserve both documented argument path forms from `.claude/workflow/orchestrator/invoke-contract.md:124`.

Also reject the proposed cat guard's blanket `|| true` as the final form. In `issues/seeds/11-injected-context-loading-blocks-break.md`, under Expected behavior, it suppresses a real cat failure as well as an intentional skip. Once a call is classified as handoff dispatch, read/parse/schema errors must remain failures. Test empty positional input where permitted, name input, valid repo-relative and marker-rooted handoffs, missing intended handoffs, and malformed existing files. No live result currently settles this fork.

## 2. One disagreement-only rebuttal

### R1. The map contains eight charts, not nine

`/tmp/915ee1dd-chart/map-merged.md:5` says nine, but its numbered destinations and detailed chart sections stop at eight. I agree with those eight destinations and grouping #11/#6/#10 under Chart 1. I see no evidence requiring a ninth destination. Correct the count rather than invent another chart.

### R2. Chart 1 must not settle signal or success too broadly

Use the F2 correction above. “Skip all handoff enforcement” is appropriate only after distinguishing a legitimate positional invocation from a broken intended handoff. Also limit “exit 0” to successful context startup, not every user-invocable skill outcome: `.claude/skills/admin-activate-workspace/SKILL.md:65` requires a target and validates package existence. A legitimate skill-body validation failure must remain possible.

### R3. Chart 2 combines independent decisions as alternatives

Adding an actual producer and deciding where its artifacts live are separate forks. `.claude/skills/arch-create-wireframe/SKILL.md:140` omits the manifest producer, whose write is at `subroutines/prep/compute-template-batches.md:85`. Separately, `.claude/hooks/validation/validate-handoff-schema.ts:297` enforces containment under deliverable_dir. Moving files or broadening the output contract cannot replace providing a producer. Present route composition and artifact ownership as two decisions.

### R4. Chart 8 is not established as the slowest or merely a design change

The source establishes a contract gap: `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md:41` confines round ownership to one route/project, and `:45` requires pre-edit evidence. It does not establish implementation effort or prove a schema change is necessary. Retaining those evidence rules while documenting scripted production could be small, whereas expanding ownership beyond output_path could be larger. Keep that choice open and remove the unsupported “Slowest” ranking.

No other disagreement with the chart destinations or forks. Parallel implementation is reasonable, retaining the merged map's explicit dependency on Chart 1 for actual Skill-channel demonstrations and Chart 6 before full selftest against live consumer state.
