# Position

The plan correctly frames the goal — enforce the plural ordered `subroutines` array end-to-end without breaking Direct Mode delegation — but it underspecifies four things that will bite during implementation if left vague:

1. **What changes at each runtime site, not just the validator.** Issue 01's reversal addendum names five live consumers of the legacy singular `handoff.subroutine`: `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver CLI. The plan lists "validation alignment" generically; it should call each site by name, list what plural means there, and order the migration so the legacy bridge is removed last.
2. **Blueprint-to-handoff continuity needs a precise rule for follow-up dispatches.** "First spawn carries the phase array verbatim" is correct from `skill-shape-contract.md#blueprint-phase-target-encoding`, but the runtime hook does not have a clean "first spawn" signal. The plan must pick: either (a) validate continuity on every blueprint-mode handoff while the phase is active, or (b) only when the handoff itself carries non-empty `subroutines`. I recommend (b) — see Recommended Direction.
3. **"Validate advertised subroutine catalog entries" is mis-located.** SKILL.md `## Subroutines` is prose-shaped, not a per-handoff input. Catalog correctness is a static framework check, not a per-spawn runtime check. The runtime validator only owns that each `handoff.subroutines[i]` resolves to a real file under the named skill. Move catalog auditing to `bun run framework:verify` (or to issue 04's scanner) and drop it from issue 03's runtime scope.
4. **The deprecation bridge ordering must be explicit.** Issue 01's addendum says "accept-with-warning during transition; removal by end of 03." That is a sequence inside this issue, not a free choice: add plural readers that fold legacy singular → migrate every consumer → remove the singular accept path and the `inputs.subroutine` mirror, in that order, with a repo-wide grep gate before removal. Without that gate, a residual singular writer (e.g., a skill emitting a handoff fragment) will fail-closed silently after removal.

The acceptance criteria are otherwise well-shaped. The Decision line ("Proceed with validation that enforces selected targets without requiring every invocation to select one") matches the contract.

# Recommended Direction

## Workstream A — Centralize the read

Add `readHandoffSubroutines(handoff): string[]` in `.claude/hooks/infrastructure/subroutine-registry.ts`. Behavior:

- Return `handoff.subroutines` if it is a non-empty array of non-empty strings.
- During transition only, if plural is missing/empty AND singular `handoff.subroutine` is a non-empty string (or `handoff.inputs.subroutine` mirror is, with topLevel/mirror parity rules preserved), return `[singular]` and emit `subroutine-deprecated-singular` deprecation warning to the hook log.
- After the cleanup step lands, drop the singular branch and emit `subroutine-mismatch` blocking errors when the legacy field is present.

Every other consumer must call this helper. No site re-implements singular/plural folding.

## Workstream B — Per-entry handoff validation

In `validate-handoff-schema.ts`:

- For each entry in `readHandoffSubroutines(h)`:
  - Format: tighten the existing regex to lowercase kebab-case only — `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`. The current regex (`[a-zA-Z0-9_-]+`) accepts case and underscore variants the contract does not.
  - File existence: `subroutineFileExists(h.skill, entry)`. Same-skill is already enforced because the path is rooted at the handoff's `skill`; no extra check needed.
  - Duplicate entries: array order is execution order, so duplicates are an authoring bug; block with explicit error.
- Resolve manifest with the **first** entry's subroutine inputs (preserve current `loadSubroutineInputs` precedence). Subsequent entries' frontmatter is consulted by library-injection, not by handoff input validation, since manifest is per spawn.
- Move the legacy singular `getCanonicalSubroutineId` block behind `readHandoffSubroutines`. Once Workstream F retires the bridge, delete it.

## Workstream C — Blueprint-to-handoff continuity

Add a new check in `validate-handoff-schema.ts` (or split into a tiny hook `validate-phase-subroutines.ts` if the validator gets too long — judgement call at implementation time):

- Trigger only when `h.mode === 'blueprint'`, `h.blueprint`, and `h.phase` are all present.
- Resolve the phase via `parseBlueprintPhases(h.blueprint)` then find the entry where `phase.name === h.phase` (and `phase.scope === h.scope` when `scope` is set, to handle duplicate-skill phases).
- Compare `phase.subroutines || []` against `readHandoffSubroutines(h)`:
  - Phase non-empty AND handoff non-empty: arrays must be deeply equal (same length, same order, same strings) — block on any mismatch with the precise diff in the error message.
  - Phase non-empty AND handoff empty/omitted: block — the orchestrator stripped a contractually-required ordered set.
  - Phase empty/omitted AND handoff non-empty: block — the orchestrator manufactured targets the blueprint did not authorize.
  - Phase empty/omitted AND handoff empty/omitted: pass (delegated local planning).
- Direct Mode: skip continuity entirely. Per-entry validation still runs from Workstream B.
- Phase resolution failure (blueprint readable but `h.phase` not found, or scope mismatch): block with `phase-not-in-blueprint`. Do not fall open.
- Blueprint resolution failure: already blocked by the existing "Blueprint mode requires blueprint field" path; continuity is skipped (no double-error).

This rule answers the "first spawn vs. follow-up" question by anchoring on what the handoff itself carries: if the handoff opts into a non-empty array, it must match the phase verbatim. Follow-up dispatches inside an active phase that legitimately delegate carry an empty/omitted array and pass through. This matches `skill-shape-contract.md` Field-Shape Relationship without needing a state.md spawn ledger.

## Workstream D — Library injection plural

In `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, replace the singular `selectedLoadSet` path with:

- `legacy_full` skills with non-empty `subroutines`: block with `library-mode-mismatch` (legacy_full does not address per-target loading; the skill must declare `mode: conditional` to accept selected targets).
- `conditional` skills:
  - For each entry, look up `contract.subroutines[entry]`. If any entry is uncovered, block with `library-target-uncovered` and list the missing entries.
  - Compute the union of `contract.always ∪ contract.subroutines[entry_1] ∪ … ∪ contract.subroutines[entry_n]`, preserving first-seen order. De-duplicate by path.
  - Tag each loaded library with the source set (`always`, `target:<entry>`) for log clarity.
  - Empty/omitted `subroutines` keeps today's `targets.full` path.
- `force_load` continues to apply additively after target-set resolution, unchanged.

## Workstream E — Context-embed and shared-promotion plural

`context-embed.ts`:

- Trigger when **any** entry in `readHandoffSubroutines(h)` starts with `units/`. Per the contract, every entry executes inline in array order, so a units/* anywhere means a unit-spec dispatch is part of this run.
- The existing `unit_spec_path` + manifest `embed_as` logic is unchanged.

`shared-promotion.ts` (`resolveEffectiveOwnership`):

- Iterate entries, running `matchSubroutineOwnership` against each subroutine's `outputs_written`.
- If exactly one entry yields a non-null ownership: use it (`source: 'subroutine'`).
- If multiple entries yield ownership values that all agree: use that value.
- If multiple entries yield disagreeing ownership values: block before execution with `shared-promotion-ownership-conflict`, listing the entries and their declared ownership. The orchestrator must split the work across handoffs in that case.
- Otherwise fall through to the existing skill / skill-manifest / default chain.

## Workstream F — Resolver CLI and singular cleanup

- Add `--subroutines <a/b,c/d>` to `handoff-resolver.ts` CLI argument parsing. Populate `draftHandoff.subroutines` (ordered array). Drop the `inputs.subroutine` mirror write in the resolver.
- Keep `--subroutine <a/b>` accepting one entry, mapped to a one-element array, until consumers migrate; then remove the flag and the single-entry mapping in the same change as the validator's singular bridge.
- Final cleanup step (gated by repo grep): remove `getCanonicalSubroutineId`, the `inputs.subroutine` mirror semantics in the validator, the singular branch in `readHandoffSubroutines`, and update `handoff-schema.md` to delete the Compatibility subsection.

## Workstream G — Tests

Cover, at minimum:

- Per-entry format errors (uppercase, underscore, missing slash, extra slash, empty segment).
- Per-entry missing file (one entry missing, last entry missing, all missing).
- Per-entry duplicate detection.
- Continuity matching: blueprint phase `[a,b,c]` + handoff `[a,b,c]` passes.
- Continuity mismatches: order swapped, length diff, content diff, phase-empty-handoff-populated, phase-populated-handoff-empty.
- Direct Mode plural: per-entry validation runs, continuity skipped.
- Direct Mode delegated: omitted/empty `subroutines` passes.
- Follow-up dispatch in active phase: empty `subroutines` passes even when blueprint phase has non-empty array, because the orchestrator is delegating and the handoff says so.
- Library injection union with three entries and overlap; force_load additive on top.
- Library injection legacy_full + plural → block.
- Library injection target-uncovered → block.
- Context-embed: units/* in first slot, last slot, middle slot — all trigger.
- Shared-promotion: agreeing ownership across two entries; disagreeing → block.
- Deprecation bridge phase: legacy singular `handoff.subroutine` accepted with warning, plural empty.
- Post-cleanup phase: legacy singular rejected with blocking error.

## Workstream H — Documentation alignment

- `handoff-schema.md`: remove Compatibility subsection in the cleanup step.
- `invoke-contract.md` lines that still mention the singular resolver flag: update to plural-only after Workstream F.
- `skill-shape-contract.md` is already canonical; no edits expected here, only verification that anchors stay valid.

## Sequencing

1. Workstream A (helper landing first, no consumers swapped).
2. Workstream B (validator per-entry + helper consumed there).
3. Workstream C (continuity validation).
4. Workstream D (library injection migrated).
5. Workstream E (context-embed + shared-promotion migrated).
6. Workstream F additive phase (`--subroutines` flag added; singular still accepted).
7. Workstream G test backfill across the migrated sites.
8. Repo grep gate: `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` — must return only the helper itself and any deprecation tests.
9. Workstream F cleanup phase + Workstream H docs.

# Risks

- **Hidden singular producers.** Any skill or library that emits a handoff fragment with `subroutine: <id>` will fail-closed once the bridge is removed. Mitigation: the grep gate before cleanup must include skill files (`.claude/skills/**/*.md`) and YAML examples, not just hooks.
- **legacy_full skills paired with plural targets.** A skill author could try to ship `mode: legacy_full` with a phase that lists `subroutines`. Today's library-injection rule has no plural concept. The block I prescribe in Workstream D avoids silent dispatch failure but adds a new block reason; needs explicit test coverage.
- **Continuity false positives via scope.** A blueprint that uses the same skill in multiple phases relies on `scope` to disambiguate. The phase lookup must filter by `(name, scope)`, not name alone. The current `parseBlueprintPhases` returns `scope`, so this is plumbing; missing it would block legitimate handoffs at random.
- **Per-entry library load cost at high N.** Three or more entries with non-trivial library sets compound the prompt size. Acceptable today (no skill ships >2 entries that I've seen) but worth a log notice when N ≥ 3 so it's visible.
- **State.md not consulted.** I deliberately avoid using `state.md` as evidence in continuity. If product later wants a "first spawn only" rule, that needs a phase-spawn ledger, which is a bigger lift than this issue should absorb.
- **Resolver CLI break.** Tools that scripted `--subroutine <id>` will break the day Workstream F's flag is removed. Keep the flag accepting a single value in the additive phase; remove only after consumers (manifest in `consumers:` of any promotion, plus internal docs) are clean.

# Simpler Alternative

Strip catalog auditing from this issue's scope outright (push to issue 04 scanner work or to `framework:verify`), and execute Workstreams A–G only. Workstream H reduces to deleting the Compatibility subsection. This is essentially the recommended direction with the catalog-validation language pruned from the planning brief; no functional loss, less scope.

A genuinely smaller scope — limit issue 03 to per-entry handoff validation + retire the singular validator path, and defer library-injection / context-embed / shared-promotion plural-awareness to issue 04 or later — is **not** safe: issue 01's addendum already named those four sites as issue 03 scope, and partial migration leaves the codebase with mixed singular/plural readers in different hooks. That mismatch produces non-deterministic behavior across consumers. Reject this narrower path.

# Checklist

- [ ] Add `readHandoffSubroutines(handoff): string[]` in `subroutine-registry.ts` with deprecation-warning fold for legacy singular.
- [ ] Migrate `validate-handoff-schema.ts` to per-entry validation: kebab-case format, file existence, duplicate detection.
- [ ] Tighten subroutine-entry regex to `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`.
- [ ] Add blueprint-to-handoff continuity validation gated on `mode === 'blueprint'` + `(phase.name, phase.scope)` resolution.
- [ ] Block phase-handoff array mismatch (length, order, content) with diff in error message.
- [ ] Block `phase-not-in-blueprint` when blueprint resolves but phase does not.
- [ ] Migrate `library-injection.ts` to iterate plural targets; block on `legacy_full` + plural and `library-target-uncovered`; preserve `force_load` additively.
- [ ] Migrate `context-embed.ts` to trigger on any entry starting with `units/`.
- [ ] Migrate `shared-promotion.ts` ownership resolution to iterate entries; block on `shared-promotion-ownership-conflict`.
- [ ] Add `--subroutines <a/b,c/d>` flag to `handoff-resolver.ts` and stop writing `inputs.subroutine` mirror.
- [ ] Tests: per-entry format/missing/duplicate.
- [ ] Tests: continuity matching, three mismatch flavors, phase-not-in-blueprint, scope-disambiguated phases.
- [ ] Tests: Direct Mode plural per-entry, Direct Mode delegated empty, follow-up delegated empty inside non-empty phase.
- [ ] Tests: library-injection plural union + de-dup + legacy_full block + uncovered block + force_load additive.
- [ ] Tests: context-embed units/* in any slot triggers spec validation.
- [ ] Tests: shared-promotion plural agreeing ownership and disagreeing block.
- [ ] Tests: legacy singular accepted-with-warning during bridge phase; rejected post-cleanup.
- [ ] Repo grep gate: `handoff\.subroutine\b` and `inputs\.subroutine\b` clean across `.claude/` outside the helper before cleanup.
- [ ] Cleanup: remove `getCanonicalSubroutineId`, singular fold in `readHandoffSubroutines`, `--subroutine` flag, `handoff-schema.md` Compatibility subsection.
- [ ] Update `invoke-contract.md` lines referencing the singular resolver flag.
- [ ] Run `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` at end-of-issue.
- [ ] Update `issues/skill-shape-migration/README.md` Subissue Status row and Migration Status entries to reflect issue 03 done evidence.

## Rebuttal Addendum

Codex's independent position lands on the right risks at the high level — don't require subroutines in Direct Mode, don't put planning in the validator, syntax-only checks are insufficient, don't fold scanner work in here — and I agree with all four. The body of the position, however, is built on the pre-reversal singular-`subroutine` schema, even though Codex's own addendum log acknowledges the reversal. That mismatch produces several concrete planning gaps the implementation will inherit if we accept Codex's brief unedited.

### 1. The field-shape model is pre-reversal and needs replacing

Codex frames the runtime as validating optional singular `subroutine` on handoffs and treats plural `subroutines` as "catalog/allowlist language." That mapping is the design issue 01 explicitly reversed. `skill-shape-contract.md#field-shape-relationship` (frozen anchor) now uses plural `subroutines` on **both** the blueprint phase and the handoff JSON, with the same semantics — non-empty means mandatory exact ordered execution, empty/omitted means delegated to `SKILL.md`. The skill catalog lives in `SKILL.md`'s `## Subroutines` table, not in the handoff or blueprint frontmatter. Plural is not "candidate set" anywhere on the runtime path.

Concrete implication: every handoff JSON example in Codex's position (`{ "skill": "dev-build-astro", "subroutine": "targeted/apply-change" }`) needs to translate to `{ "skill": "dev-build-astro", "subroutines": ["targeted/apply-change"] }`. The `decide whether blueprint phases get singular subroutine` checklist item is settled — plural, on both surfaces. Leaving that question open in the planning brief invites the implementer to revisit a closed contract decision.

### 2. "Three validation surfaces" conflates per-handoff and per-skill checks

Codex names handoff validation, blueprint/phase validation, and advertised-catalog validation as parallel runtime concerns. They are not parallel. The first two are per-spawn: they fire on every Task spawn that carries a handoff. The third is per-skill, static: a skill's `## Subroutines` catalog either matches its `subroutines/` directory or it does not, independent of any specific invocation. Running the catalog check on every handoff is redundant and slow, and placing it in `validate-handoff-schema.ts` couples handoff lifetime to skill-tree introspection that has no spawn-specific information.

The right home for advertised-catalog auditing is `bun run framework:verify` (or the issue 04 scanner once it lands). The runtime validator only owns: each `handoff.subroutines[i]` resolves to a real file under the named skill. That is enforced by `subroutineFileExists` already; nothing about per-handoff validation needs to read the catalog itself.

### 3. The plan is silent on four other consumers of the legacy field

Issue 01's addendum log names five live consumers of `handoff.subroutine` in the runtime stack: `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver CLI (`handoff-resolver.ts`). Codex's plan addresses one — handoff schema validation. The other four read singular today and must be migrated together; partial migration leaves the codebase with mixed readers in different hooks, which produces non-deterministic behavior across spawns of the same skill. This is exactly the failure mode the contract reversal addendum was warning about.

Two of the four sites have plural-specific decisions Codex's plan does not raise:

- **`library-injection.ts` + `legacy_full` skills.** A `legacy_full` skill loads `default_load: true` libraries and has no per-target context-loading concept. If such a skill receives non-empty `subroutines`, today's rule has no plural branch — the implementation must either block (`library-mode-mismatch`) or extend the contract to allow plural targets on `legacy_full`. Codex's brief leaves this open. I block.
- **`shared-promotion.ts` ownership across multiple entries.** When entries one and two declare different `outputs_written` ownership values, which wins? Today's `resolveEffectiveOwnership` reads a single subroutine; with an array, the answer is not obvious. Silent first-entry-wins corrupts deliverable promotion semantics. The right rule is: if all matching entries agree, use that; if they disagree, block with `shared-promotion-ownership-conflict` so the orchestrator splits the work. Codex's brief does not surface this question at all.

### 4. No deprecation-bridge sequencing

Codex describes the validator's behavior in steady state but does not address how to get there from the live codebase, which still accepts singular `handoff.subroutine` plus the `inputs.subroutine` mirror with topLevel/mirror parity rules. Issue 01's addendum constrains this issue: "accept-with-warning during transition; removal by end of 03." That is a sequence inside this issue.

The concrete sequence I prescribe — centralize the read in `readHandoffSubroutines`, fold legacy singular with deprecation warning, migrate every consumer, then drop the bridge under a repo-wide grep gate (`rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` clean before removal) — is not optional polish. Without the grep gate, a residual singular writer in any skill or library file will fail-closed silently after removal. Codex's plan does not call this out.

### 5. The continuity rule is one sentence; it needs to be a runtime check

Codex says "selected subroutine does not conflict with active phase/blueprint metadata when that metadata exists." Correct in spirit, but the runtime implementation needs four explicit branches, not one:

- Phase non-empty + handoff non-empty: arrays must be deeply equal (length, order, content) — block on mismatch with diff.
- Phase non-empty + handoff empty/omitted: block (orchestrator stripped a contractually-required ordered set).
- Phase empty/omitted + handoff non-empty: block (orchestrator manufactured targets the blueprint did not authorize).
- Phase empty/omitted + handoff empty/omitted: pass (delegated local planning).

Plus a phase-resolution failure case: blueprint readable but `(name, scope)` not found — block with `phase-not-in-blueprint`, do not fall open. The `(name, scope)` filter matters because the same skill can occupy multiple phases in one blueprint and runtime currently disambiguates via `scope`.

This rule, anchored on what the handoff itself carries, also resolves the "first spawn vs. follow-up" question without needing a state.md spawn ledger. Codex's brief does not provide an answer there either.

### 6. Specific points where Codex is right and I incorporate them

- Validator must not pick fallbacks or do semantic matching. My Workstream B keeps that boundary.
- Skill existence must be checked before subroutine existence. The current validator already does this via `getSkillByName(h.skill)` before `subroutineFileExists`; preserved.
- Direct Mode omitted-target handoffs must remain valid for skill-local planning. My continuity rule never fires in Direct Mode, and per-entry validation only runs on actually-present entries, so this is preserved.
- Skill migration, scanner thresholds, and Task envelope changes are out of scope. Agreed; my plan does not touch any of these.

### 7. On Codex's "Simpler Alternative"

Codex's fallback — validate singular `subroutine` only in handoffs now and defer blueprint exact-target fields to a follow-up — is no longer available. The contract surface has already been reversed; "singular only in handoffs" is the legacy state we are migrating off, not a fallback we can land. Deferring the migration leaves the codebase in the mixed-reader state issue 01 explicitly told issue 03 to resolve.

### Net effect on the synthesized plan

The synthesized planning brief should:

1. Drop "validate advertised subroutine catalog entries" from runtime scope, route it to `framework:verify`.
2. Replace all singular-`subroutine` schema language and examples with plural-array form.
3. Name the four other consumers (library-injection, context-embed, shared-promotion, resolver CLI) as required deliverables, with the plural-specific decisions called out (`legacy_full` block, shared-promotion conflict block, units/* trigger semantics).
4. Specify the four-branch continuity rule with `(name, scope)` phase resolution and `phase-not-in-blueprint` block.
5. Sequence the deprecation bridge: centralize-read → migrate consumers → grep gate → remove singular accept path and `inputs.subroutine` mirror.
6. Tighten the entry regex to lowercase kebab-case (`^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`) — the current `[a-zA-Z0-9_-]+` accepts case and underscore variants the contract does not.

Items 3, 4, and 5 are the substantive scope difference between my position and Codex's; items 1, 2, and 6 are corrections that bring the plan in line with the post-reversal contract.

## Counter-Rebuttal Addendum

The user explicitly asked for a deeper debate round. Read Codex's `## Rebuttal Addendum` only (not the still-canonical pre-rebuttal body, which is unchanged) and write below.

### What Codex's rebuttal accepts

Codex's rebuttal converges on the plural-first migration framing across all five named runtime consumers, the central-reader pattern, the per-entry validation set (format, kebab-case, file existence, duplicates, no fuzzy matching, preserve omitted/empty), the four-branch continuity rule, the grep-gate-then-remove sequencing for legacy singular, and the boundary that issue 04 owns size scanning. That is most of what I argued for. The synthesizer should treat those points as settled.

### Codex's "continuity loophole" reads my position incorrectly

Codex writes that my proposal "creates a loophole where a phase's explicit ordered target set can silently disappear" via blueprint-mode handoffs that omit the array mid-phase. That is not what my position says. My Workstream C continuity rule explicitly blocks that case:

> "Phase non-empty AND handoff empty/omitted: block — the orchestrator stripped a contractually-required ordered set."

Codex's own restatement of the rule lists the same five branches I listed (Direct Mode omitted, both-empty pass, both-non-empty deep-equal, phase-non-empty-handoff-empty block, phase-empty-handoff-non-empty block). The rules are identical. There is no loophole to close because the rule already blocks the case Codex worries about.

The only real spread between our two formulations is the framing. I framed the rule as "anchored on what the handoff carries" to explain how it answers the first-spawn-vs-follow-up question without a state.md ledger. Codex framed it as "the orchestrator must not strip the phase contract." Both framings produce the same four blocking branches. The synthesized brief should adopt either framing as long as the four-branch table is verbatim — there is nothing to negotiate at the rule level.

If Codex's intent was to also block `mode === 'direct'` handoffs that try to delegate when there is an active blueprint phase with explicit targets, that would be a different rule (cross-mode active-phase enforcement). My continuity rule deliberately exempts Direct Mode because Direct Mode handoffs are by definition not phase-bound — `handoff.blueprint` is `null` and `handoff.phase` is `null`, so the lookup never finds a phase. Spawning a Direct Mode handoff while a blueprint-mode workflow is active is a separate orchestrator-discipline concern (already enforced by `phase-actor.ts` user-phase-gate behavior), not a continuity-rule concern. I do not think Codex is asking for this; flagging it as out-of-scope so synthesis does not accidentally fold it in.

### Codex's catalog-placement compromise is right; I accept it

I argued for moving advertised-catalog validation out of issue 03's runtime scope into `framework:verify`. Codex pushed back: the planning brief explicitly asks for "validation for advertised subroutine catalog entries used by SKILL.md local planning," and dropping it entirely contradicts the brief. The compromise — add a small static check inside `framework:verify` (or the existing `contracts:verify` path) as part of issue 03 deliverables, while keeping the per-handoff validator focused on selected array entries only — is the right call.

Concretely, the static check should:

- Walk every skill's `## Subroutines` table parseable structure (where one exists) and confirm each advertised ID is exact `<partition>/<name>` shape, lowercase kebab-case, and resolves to a real file under that skill's `subroutines/<partition>/<name>.md`.
- Skip skills whose catalog is unstructured prose (those are an issue 04 cleanup target, not an issue 03 enforcement target).
- Run as part of `bun run framework:verify` or `bun run contracts:verify`, not as a hook.

This adds one bounded deliverable to issue 03 without bloating per-spawn runtime cost. Synthesized plan should fold this in.

### Codex's caution on helper names and error codes is right; I accept it

I named specific identifiers (`readHandoffSubroutines`, `library-mode-mismatch`, `library-target-uncovered`, `shared-promotion-ownership-conflict`, `phase-not-in-blueprint`, `subroutine-deprecated-singular`). Codex correctly points out these are mechanical implementation choices that should not be locked into the planning brief — if `subroutine-registry.ts` already has a partial helper that fits, the implementer should extend it rather than introduce a new symbol; if existing error-code conventions in the hook logger have different naming (e.g., underscore vs. hyphen), those should win.

The synthesized brief should treat my named identifiers as **exemplars** — illustrative shapes — and require only:

- a single centralized reader (whatever it is named) for handoff subroutine resolution that folds legacy singular during the bridge.
- error-emitting behavior for each blocking case I described, with code names selected by the implementer to match existing hook-logger conventions.
- the four continuity branches expressed explicitly in tests, regardless of whether the rule lives in `validate-handoff-schema.ts` or a sibling validator file.

### What remains genuinely undecided

After Codex's rebuttal and this counter-rebuttal, I see no real fork remaining. The synthesizer should:

1. Adopt the four-branch continuity rule (mine and Codex's rebuttal agree verbatim).
2. Adopt the five-consumer migration scope and central reader (Codex agreed).
3. Adopt the deprecation-bridge sequence and grep gate (Codex agreed).
4. Adopt the per-entry validation contract including duplicate detection and tightened kebab-case regex (Codex agreed).
5. Add a bounded static catalog check in `framework:verify` or `contracts:verify` — Codex's tightening, accepted.
6. Treat helper names and error codes as advisory; require behavior, not identifiers — Codex's tightening, accepted.

If the synthesizer agrees, the issue is ready to move from `P-draft` toward `P-synth` once both consultant files contain substantive rebuttal addendums. If a real fork emerges during synthesis that I have not anticipated, escalate to the user; otherwise finalize `## Decision`.

## Addendum Log

- 2026-04-26: Counter-rebuttal addendum written at user request for a deeper debate round. Read Codex's `## Rebuttal Addendum` only. Accepted Codex's catalog-placement compromise (small static check in `framework:verify`/`contracts:verify` rather than dropping catalog work entirely from issue 03) and Codex's caution on helper names and error codes (treat as advisory). Corrected Codex's misread that my continuity rule created a loophole — the four blocking branches in my position match Codex's restated five branches verbatim, with Direct Mode exempted by design.
- 2026-04-26: Rebuttal addendum written against Codex's independent planning position only. Did not read or answer Codex's rebuttal addendum (still pending at write time).
- 2026-04-26: Initial independent Claude planning position. Read `planning/plan.md`, sibling `implementation/plan.md`, the live runtime surfaces (`validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, `handoff-resolver.ts`, `subroutine-registry.ts`, `phase-actor.ts`), `blueprint.schema.yaml`, and the canonical contract surfaces (`skill-shape-contract.md`, `handoff-schema.md`, `invoke-contract.md`). Did not read `codex.md` per consult-issue independent-position rules.
- Placeholder restored during canonical issue-structure migration.
