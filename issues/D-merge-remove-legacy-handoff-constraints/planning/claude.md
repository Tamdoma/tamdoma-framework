# Position

The pure-deletion plan in `planning/plan.md` is the right shape and is execution-ready as written. The six touched sites (`HandoffObject.constraints`, `UserOverlay.constraints`, both `@deprecated` JSDoc blocks, `OVERLAY_KEYS` entry, both resolver copy lanes) plus the three orchestrator doc edits (`handoff-schema.md` line 95, `handoff-drafting.md` allowed-keys list, `input-resolution.md` allowed-keys prose) constitute the full surface; live grep confirms `.claude/docs/` carries no remaining mention of the handoff `constraints` field (`.claude/docs/reference-index.md`). The operator override is correctly applied: there is no consumer to reject against, so a hard-rejection branch on top-level `constraints` and the test it would necessitate would be defensive scaffolding around an empty threat, which contradicts the brief's stated complexity posture (`prefer the lowest net complexity change that satisfies the issue`).

Two emergent properties of the deletion are worth naming explicitly so the implementer is not surprised by them. First, `HandoffObject` carries an open index signature `[key: string]: unknown` (`.claude/hooks/types/contracts.ts:126`), so a stray `constraints` value in an existing handoff JSON read from disk will pass through the type system silently; once the resolver's two copy lanes (`.claude/hooks/infrastructure/handoff-resolver.ts:229`, `.claude/hooks/infrastructure/handoff-resolver.ts:333`) are gone, that stray value lands only in the source JSON, never in a new draft. This is exactly the "as-if-never-existed" behavior the operator confirmed. Second, `UserOverlay` does NOT carry an open index signature (`.claude/hooks/types/contracts.ts:174-187`), so the moment `'constraints'` is removed from `OVERLAY_KEYS`, `validateUserOverlayShape()` will throw `Unknown overlay top-level key: constraints` on any overlay still authoring the field (`.claude/hooks/infrastructure/handoff-resolver.ts:292-309`). The brief already records this as a free emergent property and correctly declines to add a separate test for it; the existing unknown-overlay-key validator is the test surface.

The doc-update boundary is also correct as bounded. The three orchestrator docs are the only places under `.claude/workflow/orchestrator/` that name the handoff `constraints` field (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`). Other `constraints` hits across the repo (`.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/domain-routing.md`, `.claude/workflow/orchestrator/craftsmanship.md`, `.claude/workflow/orchestrator/input-manifest.md`, `.claude/docs/input-manifests.md`, `.claude/docs/browser-pack-authoring.md`, `.claude/docs/creating-components.md`) are about unrelated concepts (input-manifest `one_of` constraints, scope constraints in browser packs, project constraints in operator interviews) and must not be touched.

The fixture line in the planning checklist (`.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt`) is a defensive inspection step: the live grep shows the only `constraints` hits in that file are about pass-1 humanizer "cumulative-signal constraints," not the handoff field. Inspection will correctly find nothing to remove. The checklist item is still worth keeping as a verification trace.

# Recommended Direction

Execute the plan as written. Specifically:

1. Delete `constraints?: unknown` and its preceding `@deprecated` JSDoc block from both `HandoffObject` and `UserOverlay` (`.claude/hooks/types/contracts.ts:96-99` and `.claude/hooks/types/contracts.ts:178-181`). Do not narrow the `HandoffObject` open index signature in the same pass - that is out of scope for this issue and would change behavior for unrelated keys.
2. Remove the `'constraints'` entry from `OVERLAY_KEYS` (`.claude/hooks/infrastructure/handoff-resolver.ts:60-70`). Do not add a bespoke `HandoffConstraintsRejected` error code or any new validator branch.
3. Delete the two resolver copy lines that propagate `constraints` (`.claude/hooks/infrastructure/handoff-resolver.ts:229` and `.claude/hooks/infrastructure/handoff-resolver.ts:333`).
4. In `.claude/workflow/orchestrator/handoff-schema.md`, delete the line-95 deprecated-compatibility paragraph and the blank line that owns it. Do not introduce a "removed in vX.Y" sentence in its place; the doc should read as though the field never existed.
5. In `.claude/workflow/orchestrator/handoff-drafting.md`, delete the `- ` + ``constraints`` `` bullet from the `## User Overlay` allowed top-level keys list (line 62).
6. In `.claude/workflow/orchestrator/input-resolution.md`, rewrite line 67 to drop `constraints` from the inline allowed-keys list while preserving sentence shape (the inline list becomes `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta`).
7. Run a repo-wide grep for the handoff `constraints` field (scoped to exclude `issues/`, the imported seed, and the unrelated semantic hits enumerated above) before commit. Touch nothing the grep surfaces that is not the deleted handoff field.
8. Run `bun run hooks:typecheck` and `bun run hooks:verify`; the existing `operator_invariant_refs[]` regression suite (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/hooks/tests/test-handoff-resolver.ts`) must continue to pass unchanged. Do not add a new test for `constraints`.
9. Skip the `.claude/docs/reference-index.md` update; the purpose strings for the touched files do not change (none of them advertise the deprecated passthrough).
10. Land as one routine deprecation-completion commit on the worktree branch with no broadcast.

# Risks

1. **Stray `constraints` in existing handoff JSON on disk** - low. The open `HandoffObject` index signature accepts the field silently. With the resolver copy lanes gone, no consumer reads it. Acceptable per the operator override.
2. **Implementer adds a hard-rejection branch out of caution** - medium probability if the implementer skims the `handoff-constraint-propagation` predecessor (`dac31b9f`) and assumes symmetry. The implementation plan must explicitly forbid this and cite the operator override in the addendum log.
3. **Implementer narrows the `HandoffObject` open index signature in the same pass** - low probability but high blast radius. Would break unrelated forward-compatibility for any new top-level handoff key. Scope discipline must block this.
4. **Doc sweep over-reaches into unrelated `constraints` hits** - low. Naming the unrelated hits explicitly in the implementation plan (per the recommended direction above) prevents accidental edits to `input-manifests.md`, `browser-pack-authoring.md`, etc.
5. **`@deprecated` JSDoc block orphaned without its field** - low but trivially avoidable. The deletion must remove the JSDoc comment block plus the typed field as a single unit, in both type definitions.
6. **Resolver regression for `applyPassThroughFields` invariant** - very low. The function's invariant is "copy declared overlay keys onto the draft"; removing one key from both the allowlist and the copy lane keeps the invariant intact. The existing operator-invariant tests exercise the resolver and will catch a structural regression.

# Simpler Alternative

The plan is already the minimum-net-complexity change that satisfies the intent. The only "simpler" candidates are strictly worse:

- **Delete the resolver copy lanes but leave the typed field with a `@deprecated` annotation** - rejected. Leaves a typed surface promising support with no implementation, advertising the phantom contract the issue exists to retire.
- **Delete the typed field but leave `'constraints'` in `OVERLAY_KEYS`** - rejected. The resolver would accept an overlay key it no longer pass-throughs, which is the same phantom contract in a different lane.
- **Defer the doc updates to a follow-up** - rejected. Splits one routine deprecation-completion commit into two and leaves stale doc references for an indeterminate window. The brief's intent is "reads as though the field never existed," which requires the doc deletions to land in the same commit.

The most useful sharpening is procedural rather than structural: in the implementation plan, name the unrelated `constraints` hits explicitly so the doc-sweep grep does not accidentally edit them.

# Checklist

- [ ] Delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `HandoffObject` (`.claude/hooks/types/contracts.ts:96-99`).
- [ ] Delete the `@deprecated` JSDoc block and the `constraints?: unknown` line from `UserOverlay` (`.claude/hooks/types/contracts.ts:178-181`).
- [ ] Remove the `'constraints'` element from `OVERLAY_KEYS` in `.claude/hooks/infrastructure/handoff-resolver.ts`. Leave the trailing comma rules and ordering of remaining keys unchanged.
- [ ] Delete the `if (overlay.constraints !== undefined) draft.constraints = overlay.constraints;` line at `.claude/hooks/infrastructure/handoff-resolver.ts:229`.
- [ ] Delete the `if (existing.constraints !== undefined) draftHandoff.constraints = existing.constraints;` line at `.claude/hooks/infrastructure/handoff-resolver.ts:333`.
- [ ] Confirm `validate-handoff-schema.ts` is unchanged after the diff. No new error code, no new branch.
- [ ] Delete the deprecated-compatibility paragraph at `.claude/workflow/orchestrator/handoff-schema.md:95` along with its surrounding blank line. Do not replace it with a "removed in" sentence.
- [ ] Delete the `constraints` bullet from `.claude/workflow/orchestrator/handoff-drafting.md` `## User Overlay` allowed-keys list (line 62).
- [ ] Rewrite the inline allowed-keys list at `.claude/workflow/orchestrator/input-resolution.md:67` to drop `constraints` while preserving the sentence shape.
- [ ] Inspect `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` and confirm its `constraints` hits are about humanizer "cumulative-signal constraints," not the handoff field. Do not modify the fixture.
- [ ] Run a repo-wide grep for `constraints` excluding `issues/`, the imported seed, the orchestrator interview docs (`startup.md`, `domain-routing.md`, `craftsmanship.md`, `input-manifest.md`), and the doc surfaces about input-manifest one_of constraints, browser-pack scope constraints, and component-input constraints (`input-manifests.md`, `browser-pack-authoring.md`, `creating-components.md`). Resolve any remaining hit that pertains to the handoff field.
- [ ] Run `bun run hooks:typecheck`; confirm zero new errors and zero changes to other files' diagnostics.
- [ ] Run `bun run hooks:verify`; confirm the existing operator-invariant test suite passes unchanged.
- [ ] Confirm `.claude/docs/reference-index.md` requires no update (purpose strings for the touched files do not change).
- [ ] Commit as one routine deprecation-completion commit on the worktree branch. No broadcast, no separate changelog block in the orchestrator docs.
- [ ] Confirm the issue is ready to rename from `I-ready-remove-legacy-handoff-constraints` to `C-ready-remove-legacy-handoff-constraints` once implementation lands.

## Rebuttal Addendum

Codex's independent position converges with mine on every structural decision: pure deletion of the six hook sites, deletion of the three orchestrator doc references, `validate-handoff-schema.ts` left untouched, no new fixture, no new test, no broadcast. The TypeScript-vs-overlay validation asymmetry (open `[key: string]: unknown` on `HandoffObject` vs strict `OVERLAY_KEYS` on `UserOverlay`) is also acknowledged on both sides (Codex Risk #4). There is no real fork between the two positions.

Two of Codex's observations are sharper than mine and I concede them outright.

**Concession 1 - `plan.md:93` `## Done Means` contradicts the no-new-tests rule.** Codex correctly flags that the `Done Means` bullet reads "One PR-shaped commit on a worktree branch with the deletions, the doc updates, and the new regression cases." That phrase contradicts the user intent snapshot, `## Non-Goals` (line 27), `## Detailed Checklist` (no new test items), and `## Acceptance Criteria` (line 86: "No new test file or test case is added for `constraints`"). I missed this in my own pass. The synthesis must rewrite that bullet so `Done Means` says only "the deletions and the doc updates," with the existing operator-invariant regression suite cited as the verification surface rather than any new test work. Adding this to the synthesis checklist.

**Concession 2 - the grep must carry `--hidden`.** My checklist item said "Run a repo-wide grep for `constraints` excluding `issues/` ...". Codex correctly tightens that to `rg --hidden -n "constraints" .claude .spec package.json tsconfig*.json --glob "!issues/**"`. The `--hidden` flag is the right cross-platform default for `.claude/` scans even though Windows treats the directory as non-hidden (it does not carry the dotfile-hidden semantics ripgrep relies on by default on POSIX). The `.spec` and `tsconfig*.json` extensions to the search root are defensive and cheap; I'll adopt the full command verbatim. Updating my checklist item accordingly.

Where my position is sharper than Codex's, the difference is procedural rather than structural and the synthesis should keep both refinements:

- I enumerate the unrelated `constraints` hits by file name (`.claude/workflow/orchestrator/startup.md`, `domain-routing.md`, `craftsmanship.md`, `input-manifest.md`, `.claude/docs/input-manifests.md`, `browser-pack-authoring.md`, `creating-components.md`) so the implementer has a pre-classified list to skip rather than re-classifying on the fly. Codex leaves that classification step as verbal direction ("classify remaining hits before finishing"). A pre-enumerated list cuts implementer time and removes a re-classification judgment surface.
- I pre-classify the `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` hits as humanizer "cumulative-signal constraints," not the handoff field, so the fixture inspection step terminates immediately. Codex's checklist mentions only test-file compile fallout and does not name the fixture at all.
- I attach file:line citations to every checklist item (e.g., `.claude/hooks/types/contracts.ts:96-99`, `.claude/hooks/infrastructure/handoff-resolver.ts:229`). Codex's checklist names files but not lines. File:line citations let the implementer jump straight to the edit point.

One minor observation against Codex's brief that the synthesis should track but not necessarily act on: Codex's `## Done Means` reference to "`framework:verify` (and the linked typecheck) green" inherits the same string from the plan, which uses an unusual script name. The hook surfaces actually run via `bun run hooks:typecheck` and `bun run hooks:verify` (`package.json` script names). If `framework:verify` is a real script alias I do not know about, the plan is fine; if it is a typo for `hooks:verify`, the synthesis should normalize the wording. This is not a Codex error - Codex inherited the phrase from the plan - but the synthesis pass should reconcile it.

Net: both independent positions land at the same execution-ready plan. The synthesis should merge in Codex's `Done Means` fix and `rg --hidden` flag, keep my unrelated-hit enumeration and file:line citations, and reconcile the `framework:verify` script name.

## Addendum Log

- 2026-05-23 - Initial independent planning position written from `planning/plan.md` plus live grep against the host repo. Did not read `codex.md`.
- 2026-05-23 - Rebuttal addendum written after reading Codex's independent position only. Conceded the `Done Means` "new regression cases" contradiction and the `rg --hidden` grep tightening; reinforced unrelated-hit enumeration and file:line citations as procedural sharpening. Did not read Codex's rebuttal addendum.
