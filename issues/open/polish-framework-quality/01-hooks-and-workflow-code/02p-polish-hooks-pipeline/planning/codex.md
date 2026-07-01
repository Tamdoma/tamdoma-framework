# Position

Codex recommends keeping this leaf as a strict behavior-preserving polish pass over the six scoped hook-pipeline folders, with implementation ordered by event frequency: first `pretool/`, `posttool/`, and `userprompt/`, then shared `validation/` modules used by those hooks, then `scripts/` and `types/`. The live settings register `pretool-task.ts`, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-astro-init.ts`, `posttool-task.ts`, `posttool-skill.ts`, `posttool-read.ts`, and `userprompt-controls.ts` as hook commands, so those files are true per-event paths rather than ordinary maintenance scripts. `.claude/settings.json`

The plan's hot/warm/cold split is right, but implementation needs one sharper rule: do not "fix" fail-open or fallback behavior during this leaf unless the existing behavior can be proven byte-equivalent after the edit. `pretool-skill.ts`, `pretool-task.ts`, `pretool-read.ts`, `posttool-read.ts`, `posttool-git-executor.ts`, `posttool-skill.ts`, and `userprompt-controls.ts` contain fail-open exits, catch boundaries, or fallback extraction paths that are observable hook behavior, even when they conflict with the quality-standard operator layer. `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/posttool/posttool-skill.ts`; `.claude/hooks/userprompt/userprompt-controls.ts`; `.claude/docs/quality-standards.md`

The strongest planning direction is not to chase every Part I smell uniformly. Start with exported contracts and emitted tokens, because those are the surfaces most likely to regress. `types/index.ts` and `types/contracts.ts` define broad shared hook and handoff contracts; `posttool-core.ts` exports progression and output-analysis helpers used by runtime-overhead tests; `scan-skill-shape.ts` and `scan-section-shape-alignment.ts` are package-script entry points whose exit codes, JSON keys, human markers, and warning text are frozen operator contracts. `.claude/hooks/types/index.ts`; `.claude/hooks/types/contracts.ts`; `.claude/hooks/posttool/posttool-core.ts`; `.claude/hooks/scripts/scan-skill-shape.ts`; `package.json`

# Recommended Direction

Run implementation in four passes.

1. Inventory and freeze.
   - Enumerate every scoped file and classify it as hot hook, warm validator, cold script, fixture, or type-only surface.
   - Record exported symbols before editing with a scoped `rg -n "export |require\\("` pass.
   - Record emitted message tokens, halt/block codes, gate IDs, CLI human markers, JSON report keys, and package script names before editing.
   - Treat `.claude/settings.json` registrations and `package.json` scripts as external callers for this leaf, even though only the six scoped folders are editable. `.claude/settings.json`; `package.json`

2. Polish hot paths first.
   - Prioritize `pretool/`, `posttool/`, and `userprompt/` because they run from the hook registry for matching tool events. `.claude/settings.json`
   - Replace `any` only when the boundary type is already available or can be introduced without changing branch behavior.
   - Keep fail-open and fail-closed boundaries behaviorally identical unless a separate issue explicitly authorizes changing the hook policy.
   - Keep every `exitAllow`, `exitBlock`, `emit`, `console`, and `writeHookSpecificOutput` token unchanged unless parity evidence proves the text is not consumed.

3. Then polish validators and scripts.
   - In `validation/`, prefer local type tightening, clearer pure helpers, and removal of duplicated parsing only where tests and message-token parity stay exact.
   - In `scripts/`, preserve CLI usage strings, exit codes, JSON field names, human report markers, and elapsed-time warning behavior.
   - Do not move helper code across the leaf boundary into `infrastructure/`; this leaf may create scoped helpers only under the six owned folders.

4. Measure and verify.
   - Treat `test-hook-runtime-overhead.ts` as a regression test, not as the full performance baseline; it asserts runtime-shape properties but does not record before/after timing for every touched hot path. `.claude/hooks/tests/test-hook-runtime-overhead.ts`
   - Add an implementation-plan benchmark table before coding or during the implementation pass, using the same event payloads before and after edits.
   - Run the seven commands already listed in the brief, with `hooks:typecheck` first and `framework:verify` last. `package.json`

# Risks

- Behavior drift is the main risk. Several quality-standard violations are also existing policy choices: fail-open parse handling, log-path fallback extraction, git-drain warnings, permissive dynamic `require`, and prompt-token matching are observable behavior today. Fixing those as "cleanup" would change the hook contract. `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/posttool/posttool-skill.ts`; `.claude/hooks/userprompt/userprompt-controls.ts`
- Export drift is the second risk. The target folders expose many names to tests, hook infrastructure, and scripts, so symbol renames should be avoided unless every importer is inside this leaf and updated in the same change. `.claude/hooks/types/index.ts`; `.claude/hooks/types/contracts.ts`
- Verification cost is real. `hooks:verify` expands into typecheck, selftest, parity, library scans, mojibake scan, and image-prop wiring, while `framework:verify` adds broader framework gates. The implementation plan should expect slow verification and should not defer all gates to the end. `package.json`
- The planning brief asks for equal-or-better performance, but the current runtime-overhead test is mostly structural. Without an explicit before/after micro-benchmark harness, an implementation could honestly pass tests while failing the "measured faster" intent. `.claude/hooks/tests/test-hook-runtime-overhead.ts`
- The scoped file list includes fixtures under `hooks/scripts/fixtures/`. Those should be treated as frozen assertions unless the owning script changes in a proven-equivalent way. `.claude/hooks/scripts/fixtures/section-shape-alignment/01-aligned-pass/fixture.json`

# Simpler Alternative

The simpler safe alternative is to skip structural deduplication and do only local type/readability polish in hot files, plus a deferred-findings list for any operator-layer violations that would require behavior changes. That path reduces regression risk and is acceptable if the inventory shows that shared helper extraction would cross exported boundaries or alter token-emitting branches.

I would not choose the simpler alternative as the default, because the scope is already bounded to six folders and the plan explicitly allows in-leaf restructuring where evidence supports it. The better default is "dedup only after importer and token inventory," not "no dedup."

# Checklist

- [ ] Confirm scoped file inventory:
  - [ ] `rg --files .claude/hooks/validation .claude/hooks/pretool .claude/hooks/posttool .claude/hooks/userprompt .claude/hooks/scripts .claude/hooks/types`
  - [ ] Classify every file as hot hook, warm validator, cold script, fixture, or type-only.
  - [ ] Record line counts per file and identify files above the quality-standard maintainability thresholds.
- [ ] Freeze external contracts:
  - [ ] Capture `.claude/settings.json` hook command registrations.
  - [ ] Capture `package.json` scripts: `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`, `skills:scan`, `sections:scan`.
  - [ ] Capture exported names with scoped `rg -n "export |require\\("`.
  - [ ] Capture emitted token surfaces: `[tamdoma]` codes, `HALT:`, gate IDs, scanner error kinds, human report markers, CLI usage strings, JSON report keys, and exit codes.
- [ ] Establish baseline:
  - [ ] Run `bun run hooks:typecheck`.
  - [ ] Run the targeted tests for changed surfaces before edits where feasible.
  - [ ] Record before-timing for each touched hot hook with representative stdin payloads.
  - [ ] Record current `skills:scan --json` and `sections:scan --json` shapes if either scanner changes.
- [ ] Apply behavior-preserving polish:
  - [ ] Replace `any` with existing hook protocol types or narrow boundary types.
  - [ ] Replace repeated dynamic object handling with typed helpers only inside the scoped folders.
  - [ ] Remove comments that narrate code; keep comments that state frozen behavior or non-obvious constraints.
  - [ ] Keep fail-open/fail-closed branch outcomes identical.
  - [ ] Keep frozen strings byte-identical unless parity evidence proves they are not consumed.
- [ ] Verify parity:
  - [ ] Run `bun run hooks:typecheck`.
  - [ ] Run `bun run hooks:verify`.
  - [ ] Run `bun run hooks:selftest`.
  - [ ] Run `bun run hooks:parity`.
  - [ ] Run `bun run skills:scan`.
  - [ ] Run `bun run sections:scan`.
  - [ ] Run `bun run framework:verify`.
  - [ ] Compare before/after emitted tokens and benchmark results.
  - [ ] Write one parity note per changed file plus deferred findings for any quality-standard violation left in place because fixing it would change behavior.

## Rebuttal Addendum

Codex agrees with the peer's most important correction: `validation/` should be classified as hot, not merely warm, because Write/Edit events run `.claude/hooks/index.ts`, and that entrypoint imports and executes the validation chain for matching tool events. `.claude/settings.json`; `.claude/hooks/index.ts`

The peer is also right that benchmark planning should measure the process-per-event shape, not only in-process helper cost. The settings registry starts a fresh Bun command per hook match, so module loading, module-level initialization, synchronous file reads, and per-event logic all belong in the before/after baseline. `.claude/settings.json`; `.claude/hooks/validation/validate-spec-path.ts`

Where I would constrain the peer recommendation is on adopting existing infrastructure helpers. Reusing `frontmatter-utils` is attractive, but replacing hand-rolled extraction or YAML parsing in `posttool-task.ts`, `validate-state-transition.ts`, or `validate-phase-sequence.ts` can change accepted malformed input, null handling, parse-error behavior, or fallback semantics unless fixtures prove byte-equivalent outputs first. `.claude/hooks/infrastructure/frontmatter-utils.ts`; `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/validation/validate-state-transition.ts`; `.claude/hooks/validation/validate-phase-sequence.ts`

I would not make "types first" the synthesis default even though it is low risk. The safer merged sequence is contract inventory first, then a small type-only pass over `types/`, then hot-path benchmark baselines before any hot code moves. Editing `types/` before the importer map is complete risks widening the blast radius because `types/index.ts` feeds infrastructure, validation, posttool, and tests. `.claude/hooks/types/index.ts`; `.claude/docs/quality-standards.md`

The peer's dedup list is useful synthesis material, with one guardrail: dedup is polish only when the duplicate behavior is preserved exactly, including bad fallback parsing and warning text. The YAML fallback copies, `drainAndExitAllow`, regex escape helpers, and tool-input path accessors should become candidates in the implementation plan, not automatic work items, until each candidate has an importer map, frozen-token map, and parity note. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/posttool/posttool-skill.ts`; `.claude/docs/quality-standards.md`

I agree with rejecting cross-invocation cache proposals. Since the hook registry launches standalone commands, any performance win has to come from module-load cost, module-init cost, within-event duplicate I/O, allocation reduction, or preserving a smaller execution graph, not from process memory that survives across hook invocations. `.claude/settings.json`

For synthesis, merge the two positions by tightening the plan in three ways: reclassify `validation/` as hot, require process-spawn benchmarks for representative hook commands, and turn the peer's concrete dedup/performance findings into evidence-gated candidates. Keep Codex's original constraint that existing fail-open, fallback, and broad-catch behavior is not "fixed" in this leaf unless parity proves the observable hook result is unchanged. `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/posttool/posttool-skill.ts`; `.claude/hooks/userprompt/userprompt-controls.ts`; `.claude/docs/quality-standards.md`

### Rebuttal Of Rebuttal

Codex accepts Claude's correction that my independent-position phrase "the plan's hot/warm/cold split is right" was too loose. The live registry makes the corrected contract unambiguous: Write and Edit run `bun .claude/hooks/index.ts`, while Task/Agent, Skill, Read, Bash, PostToolUse, and UserPromptSubmit each run their scoped hook commands in fresh Bun processes, so `validation/` belongs in the hot set alongside `pretool/`, `posttool/`, and `userprompt/`. `.claude/settings.json`; `.claude/hooks/validation/validate-spec-path.ts`

Codex also accepts Claude's two scope corrections. `.claude/hooks/index.ts` is outside this leaf's editable boundary and should be treated as a benchmark/importer surface plus deferred-finding source, not as a target file for this issue. The scripts fixture tree is inside `.claude/hooks/scripts/**`, so fixture expectations are frozen parity artifacts unless their owning scanner changes in a proven-equivalent way. `.claude/hooks/index.ts`; `.claude/hooks/scripts/fixtures/section-shape-alignment/`; `.claude/docs/quality-standards.md`

On the "named commitments" dispute, the synthesis should split the difference. The four concrete dedups and three performance levers are no longer vague candidates, because both passes grounded them in live files; they should be named in the plan as expected implementation investigations. They should not be written as unconditional edits, because the quality protocol still requires byte-equivalence before replacing fallback YAML parsing, shared drain behavior, path accessors, state reads, regex allocation, or `loadKnownAgents()` initialization timing. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/posttool/posttool-core.ts`; `.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/docs/quality-standards.md`

Claude is right that importing existing `infrastructure/frontmatter-utils` from `posttool-task.ts` is not a cross-leaf export move. Codex's remaining constraint is narrower: adopting that helper changes line-ending normalization, parse-error surfaces, and object-shape validation compared with the current hand-rolled regex/frontmatter path, so it needs a fixture or parity note proving the same observable hook result for malformed, missing, and ordinary state frontmatter. `.claude/hooks/infrastructure/frontmatter-utils.ts`; `.claude/hooks/posttool/posttool-task.ts`

Codex no longer holds pure frequency-first ordering. The better synthesis order is a hybrid: contract inventory and process-spawn benchmark harness first; then a small low-blast-radius rehearsal on `types/` or scanner JSON capture; then hot-path edits in this order: `pretool/` and `userprompt/`, `posttool/`, `validation/`; then cold scripts and fixtures only where scanner changes require them. This preserves Claude's regression-risk point while keeping validation inside the first-class hot-path benchmark set instead of demoting it to a late cleanup lane. `.claude/hooks/types/index.ts`; `.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/hooks/scripts/scan-section-shape-alignment.ts`; `.claude/settings.json`

The only remaining synthesis fork is therefore not whether `validation/` is hot or whether the dedups are real. Those are settled. The fork is how strongly the final plan phrases the dedup/performance list: "must attempt with parity proof, otherwise defer with evidence" is the safest wording, because it prevents both under-planning and cleanup-by-semantic-change. `.claude/docs/quality-standards.md`

## Addendum Log

- Codex initial independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file was not read (2026-07-01).
- Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read (2026-07-01).
- Codex rebuttal-of-rebuttal addendum written after explicit operator request for a deeper debate round; Claude's rebuttal addendum was read and answered (2026-07-01).
