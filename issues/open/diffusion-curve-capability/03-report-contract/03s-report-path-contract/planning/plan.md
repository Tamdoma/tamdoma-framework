# Planning Brief

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Phase: `03-report-contract`
Issue root: `issues/open/diffusion-curve-capability/03-report-contract/03s-report-path-contract/`
Leaf seed: `issues/open/report-path-contract.md`

## User Intent Snapshot

Make the Journey Strategy report deliverable path a single-source contract across the producer subroutine, the phase handoff, and the promote leaf.

- **Requested change:** Make the report deliverable path a single-source contract so the report-building subroutine, the phase handoff, and the promote leaf all name the same location instead of each re-declaring a path shape that has drifted.
- **Outcome sought:** A producer writes the report where every downstream consumer expects it; no agent has to interpret "under run_path", record a tension, or choose between two contract statements to avoid a false HALT.
- **Why this matters now:** In a live journey-strategy-audit run, the same path mismatch was resolved by judgment twice — once by the report-build producer and once by the promote leaf — and both worked around it rather than executing a clean contract. Within this series, leaf 04 adds a new producer phase with its own deliverables; without this leaf, that phase inherits the same three-way path re-declaration defect on day one.
- **Constraints and exclusions:** The completed run's artifacts stay where they are (`report/report.md` under the run root, operator-approved and promoted); this leaf covers only the framework contract. No bespoke path-resolution layer or new schema version unless handoff-v1 cannot express the parity rule.
- **Decision trigger:** Operator directed seeding after the promote phase recorded the tension a second time, 2026-07-07; folded into the diffusion-curve-capability series on 2026-07-07.

## Observed Symptom

The same path mismatch was resolved by judgment twice in one run — producer and promote leaf both worked around a drifted literal.

Confirmed live: `report/build-report.md` declares `outputs_written[]: .spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/report.md` and its body says "Write `report.md` under `run_path`"; `finalize/promote-deliverable.md` independently re-declares the literal in `HALT: REPORT_MISSING: [run_path]/report.md` and procedure step 3. The run's operator-confirmed handoff carried `deliverable_path: <run_path>/report/` (a subdirectory), so the producer wrote `report/report.md` — satisfying neither literal exactly — and both the producer and the promote leaf recorded the tension and proceeded on interpretive readings.

## Expected Behavior

One authority defines a phase deliverable's path; every consumer derives from or validates against it; drift fails loudly at dispatch time.

The producer subroutine's `outputs_written[]` is the design-time authority. The handoff `outputs.deliverable_path`/`deliverable_dir` authored at dispatch must satisfy it, enforced by the existing validation hook. Any downstream subroutine's input validation or HALT condition resolves the artifact location through the handoff chain, not through a separately-authored string.

## Scope Of The Leaf

build-report outputs_written, promote-deliverable validation and HALT literals, journey-strategy blueprint report/promote rows, validate-handoff-schema dispatch-time parity check with helper extraction from shared-promotion, subroutine-catalog sweep for re-declared output literals.

Named surfaces:

- `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md` — the design-time authority side: `outputs_written[]` (placeholder normalized to `[client_slug]`), body step 6, verification list.
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md` — step 3 check + `REPORT_MISSING` HALT restated in contract terms; its own `outputs_written[]` placeholder normalized.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — report-build and promote rows gain explicit `subroutines:` targets alongside their existing `scope:` (confirmed live: rows carry only `scope: report` / `scope: promote` today).
- `.claude/hooks/validation/validate-handoff-schema.ts` — the existing dispatch-time hook (XOR/batch rules at ~902–928) gains the selected-subroutine output parity check.
- `.claude/hooks/infrastructure/shared-promotion.ts` — source of the extracted parity primitives (`loadSubroutineOutputsWritten`, `substituteTemplateSegments`, normalize-plus-equal-or-prefix comparison); behavior preserved.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — destination home for the extracted primitives.
- The subroutine catalog of `test-audit-journey-strategy` (full sweep) and the backlink skill's finalize pair (bounded pattern audit, record-only).

## Non-Goals

- No bespoke path-resolution layer, no new schema version, no new hook (blueprint Constraint 4).
- No retroactive artifact moves — the completed tamdoma run's `report/report.md` layout and its two tension log entries are evidence, not scope.
- No scope-dispatch parity inference: enforcement applies to explicit `subroutines:` targets only; scope-map inference is deferred to a future issue if ever needed.
- No general template language: the `[key]` substituter is the single placeholder dialect; no angle-bracket dialect is taught to any consumer.
- Excluded: the report's content contracts, the verify/review/promote phase semantics, and shared-promotion *behavior* (its helpers are extracted and re-imported, but promotion semantics — including its best-effort ownership fallbacks — stay identical).
- Not this leaf: authoring leaf 04's new phase contracts (it inherits the rule this leaf establishes).

## Deliverables

1. Canonical authority decision recorded: `outputs_written[]` is the design-time contract; the handoff's declared output must satisfy it; downstream validators resolve through the handoff chain.
2. Report home decision executed: `report.md` at the client run root, all three surfaces aligned, placeholders normalized to `[client_slug]`.
3. Blueprint report-build and promote rows carrying explicit `subroutines:` targets, `scope:` preserved.
4. `promote-deliverable.md` HALT and validation restated in contract terms, with a named grandfather clause for the promoted tamdoma run layout.
5. `validate-handoff-schema.ts` parity check: dispatch fails loudly when a handoff's declared outputs are inconsistent with the selected subroutine's substituted `outputs_written[]`.
6. Parity primitives extracted from `shared-promotion.ts` to the subroutine registry; shared-promotion re-imports them with identical behavior.
7. Hook tests covering pass, drifted-subdirectory fail, directory-shaped pass, unresolved-placeholder fail, and multi-entry union cases.
8. Sweep results: every re-declared output literal in this skill's catalog converted to the handoff-chain rule or recorded compliant; backlink finalize-pair audit findings recorded.

## Inputs Reviewed

- Leaf seed `issues/open/report-path-contract.md`; parent seed `issues/open/diffusion-curve-capability.md`.
- Both consultant independent positions, both first-round rebuttal addendums, and both operator-requested second-round rebuttals (`planning/claude.md`, `planning/codex.md`).
- Live surfaces confirmed across the consultant and synthesis passes: `build-report.md`, `promote-deliverable.md`, `validate-handoff-schema.ts`, `shared-promotion.ts`, `journey-strategy-audit.md`, `handoff-schema.md`.

## Findings

- The three-way re-declaration exists exactly as seeded; the run's drift and both judgment-call workarounds are logged tensions.
- `validate-handoff-schema.ts` already enforces `deliverable_path` XOR `deliverable_dir` and batch rules (~902–928) and already reads the dispatched subroutine's manifest during validation (`loadSubroutineInputs(h.skill, canonicalSubroutines.entries[0])`, ~1076) — the parity check adds no new I/O dependency and honors blueprint Constraint 4.
- The parity primitives already ship in `shared-promotion.ts`: `loadSubroutineOutputsWritten` (frontmatter reader, returns `[]` on missing/unparseable), `substituteTemplateSegments` (square-bracket `[key]` substitution from handoff inputs), and the normalize-plus-equal-or-prefix comparison inside `matchSubroutineOwnership`. The matcher's fallback tails (sole-entry and distinct-ownership collapse) are promotion-only semantics and must not leak into validation.
- The subroutine frontmatter placeholders are angle-bracket `<client-slug>` while the only substituter resolves `[key]` — today's templates are invisible to the machinery that consumes `outputs_written[]`.
- The blueprint's report/promote rows dispatch by `scope:` only; the scope→subroutine map lives in skill prose the hook does not parse, so parity needs explicit `subroutines:` targets on those rows. The hook already validates explicit entries (id shape, duplicates, file existence for registered skills, blueprint continuity, cross-entry ownership).
- `handoff-v1` names `deliverable_path` as the single-file output field and `deliverable_dir` as the multi-file/batch field.

## Judge Synthesis

Both consultants converged after two rebuttal rounds; no fork required an operator call.

- **Report home (fork 1) — resolved to root `report.md` (Codex's position, conceded by Claude in round 2).** The decisive argument is authority-consistency: this leaf's own thesis makes `outputs_written[]` the design-time authority, and that authority as written names `<client-slug>/report.md` at the run root; canonizing the `report/` directory would amend the authority to ratify the observed drift — the drift is the Observed Symptom, not a second authority. Codex's conflation correction also stands: the promote leaf's shared-owned run root stays directory-shaped regardless, and a single report file inside it is exactly what `deliverable_path` exists for. Claude's directory props (HTML sibling, leaf 04 norms) are future-conditional and served by `deliverable_dir` when they materialize. Accepted tradeoff: the grandfather list is non-empty — the promoted tamdoma run permanently deviates, so the exception is named explicitly and confined to promote-side validation.
- **Parity strictness (fork 2) — resolved to equal-or-within with strict validation semantics (merged).** Reuse the shipping primitives by extraction (Claude's DRY correction, accepted by Codex), but wrap them strictly (Codex's boundary, accepted by Claude): the validator fails on unresolved placeholders and on demonstrable path mismatch, and does not inherit the ownership matcher's best-effort fallback tails. Pass-through applies only when a resolvable selected target declares no `outputs_written[]` ("no contract to compare"); an explicit target that cannot be resolved is already an error under the hook's existing selected-target checks, not a skip (Codex round 2, accepted).
- **Placeholder dialect — resolved to `[client_slug]` normalization (Claude's position, accepted by Codex).** One substituter serves both promotion and validation; no second dialect.
- **Enforcement lane — resolved to explicit-target-only via blueprint `subroutines:` rows (Codex's position, accepted by Claude).** Multi-entry handoffs check the union of the explicit entries' `outputs_written[]`; scope-dispatch inference stays out of scope.
- **Promote runtime input (Codex risk 4, adopted).** Implementation must determine how the promote leaf learns the report-build handoff's declared output at runtime and add the smallest explicit input or handoff reference if the chain does not expose it; no directory searching.

## Decision

1. `outputs_written[]` is the single design-time authority for phase deliverable paths; handoffs must satisfy it; downstream leaves resolve through the handoff chain.
2. The canonical report home is `report.md` at the client run root: `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/report.md`. All three surfaces align to it. The promoted tamdoma run's `report/report.md` layout is the sole named grandfathered exception, tolerated in promote-side validation only.
3. Frontmatter placeholders in the journey-strategy subroutines are normalized from `<client-slug>` to `[client_slug]`.
4. The blueprint's report-build and promote rows gain `subroutines: ["report/build-report"]` and `subroutines: ["finalize/promote-deliverable"]` respectively, preserving `scope:`.
5. `validate-handoff-schema.ts` gains a selected-subroutine output parity check built from primitives extracted out of `shared-promotion.ts` into the subroutine registry: total substitution via the `[key]` substituter, normalized equal-or-within comparison, union across explicit multi-entry dispatches, structured errors naming both normalized sides, strict failure on unresolved placeholders and mismatches, pass-through only for resolvable targets with no declared `outputs_written[]`.
6. `promote-deliverable.md` validates the report at the path declared by the report-build handoff; the `REPORT_MISSING` HALT is restated in contract terms.
7. Full sweep of this skill's subroutine catalog; bounded record-only pattern audit of the backlink skill's finalize pair.

Status: awaiting operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream A — Authority alignment (design-time surfaces)
- [ ] `build-report.md` frontmatter `outputs_written[]` path normalized to `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/report.md`.
- [ ] `build-report.md` body step 6 and verification list name the same root-file shape explicitly (no "under run_path" ambiguity).
- [ ] `promote-deliverable.md` `outputs_written[]` placeholder normalized to `[client_slug]`; its directory-shaped shared-owned run-root declaration preserved.
- [ ] Sweep both files for any remaining angle-bracket placeholders.

### Workstream B — Downstream restatement (promote leaf)
- [ ] Step 3 validates the report at the path declared by the report-build handoff, resolved through the handoff chain — no re-typed literal.
- [ ] `HALT: REPORT_MISSING` restated in contract terms naming the resolved declared path.
- [ ] Grandfather clause names the promoted tamdoma run's `report/report.md` layout as the sole exception, confined to promote-side validation; the dispatch parity check is not weakened for it.
- [ ] Determine how promote learns the report-build handoff's declared output at runtime; if the execution log/handoff chain does not expose it, add the smallest explicit input or handoff reference. No directory searching.

### Workstream C — Blueprint explicitness
- [ ] `journey-strategy-audit.md`: add `subroutines: ["report/build-report"]` to the report-build row and `subroutines: ["finalize/promote-deliverable"]` to the promote row; keep `scope: report` / `scope: promote`.
- [ ] Existing blueprint-continuity validation carries the selected targets into the spawned handoffs; verify with the focused blueprint parser test.
- [ ] Check existing handoff fixtures that assumed omitted subroutine targets for these phases; update the touched fixtures only.

### Workstream D — Dispatch-time enforcement (hook)
- [ ] Extract `loadSubroutineOutputsWritten`, `substituteTemplateSegments`, and the normalize-plus-equal-or-prefix comparison from `shared-promotion.ts` into `subroutine-registry.ts`; `shared-promotion.ts` re-imports them; `matchSubroutineOwnership` keeps its fallback tails and identical behavior.
- [ ] `validate-handoff-schema.ts`: parity check runs after `canonicalSubroutines` is available, for explicit selected targets only.
- [ ] Substitution is total: an unresolved placeholder after substitution is a structured dispatch failure naming the placeholder, never a silent skip.
- [ ] Comparison: `deliverable_path`/`deliverable_dir` must equal the substituted `outputs_written[]` entry or fall within it when the entry is directory-shaped; multi-entry dispatches check the union of entries' declarations.
- [ ] Pass-through only when a resolvable selected target declares no `outputs_written[]`; unresolvable explicit targets remain errors under the existing selected-target checks.
- [ ] Structured error names the selected subroutine, the handoff output field and value, and the resolved `outputs_written[]` candidates (both sides normalized).

### Workstream E — Tests and sweep
- [ ] Hook test cases: compliant pass; drifted-subdirectory fail (declared `deliverable_dir: .../[client_slug]/report/` vs root-file authority); directory-shaped authority pass; unresolved-placeholder fail; multi-entry union case.
- [ ] Sweep `test-audit-journey-strategy/subroutines/` for downstream literals naming upstream outputs; convert or record compliant.
- [ ] Bounded backlink-skill finalize-pair pattern audit; findings recorded only, fixes deferred to their own issues.

### Cross-cutting / regression
- [ ] Completed run artifacts unmoved; no retroactive HALT against the promoted layout.
- [ ] `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` and `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` pass.
- [ ] Shared-promotion tests (`test-shared-promotion-automation.ts`) pass — note that placeholder normalization activates previously dormant template matching for these subroutines; confirm promoted-root derivation for the existing tamdoma layout is unchanged.
- [ ] `bun run contracts:verify` if blueprint phase rows change; `bun run hooks:typecheck` and `bun run hooks:verify` after TypeScript edits.
- [ ] All 20 existing PCC-JSA transitions still validate; no new hook; no schema version bump.

## Acceptance Criteria

A handoff whose declared output is inconsistent with the selected subroutine's `outputs_written[]` is rejected at dispatch; no subroutine names another phase's output by an independently-typed HALT literal.

- The report path is declared in exactly one authoritative place (`build-report.md` `outputs_written[]`); the handoff is validated against it and the promote leaf derives from the handoff chain.
- A run whose handoff-compliant report lands where the handoff declared it passes the promote leaf's validation with no tension recorded and no judgment call required.
- A handoff authored with a `deliverable_path` or `deliverable_dir` inconsistent with the selected subroutine's substituted `outputs_written[]` is rejected at dispatch time with a structured error naming both sides.
- An unresolved placeholder in a selected target's `outputs_written[]` fails dispatch with a named error.
- No subroutine in the skill names another phase's output by an independently-typed path literal in a HALT condition.
- The completed tamdoma run's artifacts are not moved; the named grandfather exception is confined to promote-side validation.

## Constraints And Exclusions

No new schema version; no new hook (blueprint Constraint 4); completed run artifacts stay where they are; report content contracts excluded; shared-promotion behavior identical after extraction; enforcement explicit-target-only; one placeholder dialect (`[key]`).

Inherited operator-locked series decisions binding this leaf: leaf 04's new curve phase declares its deliverables under the single-authority rule this leaf establishes (dependency barrier: this leaf lands before leaf 04's implementation authors phase contracts). Leaf 04's multi-artifact deliverables use `deliverable_dir`; this leaf's root-file decision does not constrain them.

## Done Means

The report path has one authority at the run root, drift is rejected at dispatch with a named error, and no downstream HALT can contradict a handoff-compliant artifact.

## Grounding Anchors

- .claude/docs/reference-index.md (consulted, partial: journey-strategy and hook rows)
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md — design-time authority surface; root-file literal and `<client-slug>` placeholder confirmed live.
- .claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md — downstream HALT literal and directory-shaped shared-owned root confirmed live.
- .claude/hooks/validation/validate-handoff-schema.ts — XOR/batch rules (~902–928), selected-target checks and continuity (~956–970), dispatch-time manifest read (~1076) confirmed live.
- .claude/hooks/infrastructure/shared-promotion.ts — parity primitives and promotion-only fallback tails (~67–124) confirmed live.
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md — `scope:`-only report/promote rows and Constraint 4 confirmed live.
- .claude/workflow/orchestrator/handoff-schema.md — `deliverable_path` single-file vs `deliverable_dir` multi-file contract confirmed live.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `build-report.md` `outputs_written[]` and body name `<client-slug>/report.md` at the run root, while the run's operator-confirmed handoff declared `deliverable_path: <run_path>/report/` — the artifact landed at `report/report.md`, satisfying neither literal exactly. (confirmed live; resolution: the run-root authority wins, the run layout is the grandfathered exception.)
- `promote-deliverable.md` `HALT: REPORT_MISSING: [run_path]/report.md` re-declares the run-root literal independently, so it can (and did) disagree with a handoff-compliant upstream artifact. (confirmed live; resolution: restated in contract terms per Workstream B.)
- `journey-strategy-audit.md` Constraint 4 mandates reusing `validate-handoff-schema` with "no new hook" — the parity check must extend the existing hook. (confirmed live.)
- The subroutine frontmatter templates use angle-bracket `<client-slug>` placeholders, but the framework's only template substituter resolves square-bracket handoff-input keys (`substituteTemplateSegments`, `shared-promotion.ts:67`) — today's placeholders are invisible to the machinery that consumes `outputs_written[]`, and ownership matching falls through to its single-entry fallback (`shared-promotion.ts:113`). (confirmed live; resolution: normalize to `[client_slug]` per Workstream A.)
- `matchSubroutineOwnership` carries best-effort fallback tails (sole-entry, distinct-ownership collapse) appropriate for promotion but wrong for blocking validation. (confirmed live; resolution: extract the strict pieces, leave the fallback tails in promotion.)

## Addendum Log

- 2026-07-07 — Materialized into series `diffusion-curve-capability` from leaf seed `issues/open/report-path-contract.md` per parent seed `issues/open/diffusion-curve-capability.md`; no grill round ran.
- 2026-07-08 — Planning synthesis: merged both independent positions, both first-round rebuttals, and both operator-requested second-round rebuttals into one decision brief. All forks resolved without operator escalation — report home settled at root `report.md` (Claude conceded in round 2), strict-wrapper reuse of shared-promotion primitives, `[client_slug]` normalization, explicit blueprint `subroutines:` targets, named grandfather clause. Awaiting approval to advance to implementation planning.
