# Plan: substrate-verify-route

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md.

## Decisions

- D1: `test-verify/SKILL.md` frontmatter gains `routes.substrate-coverage: [verify/substrate-coverage]` exactly as the design's verbatim answer names it. No other route changes.
- D2: `test-verify` gains `libraries.required` (two shared-library entries) and `context_loading` `mode: conditional` with `always: []` and `targets.subroutines` covering every existing `verify/*` token (`libraries: []`) plus `verify/substrate-coverage` mapped to `../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` and `../_shared/libraries/r0-intel-method/input-distillation.md`. Required because `scan-context-loading.ts` (`hooks:verify-libraries`) fails `library-target-uncovered` for unmapped tokens and `library-contract-phantom` for references absent from `libraries.required`.
- D3: New `subroutines/verify/substrate-coverage.md` encodes the July run's five checks plus two X1 additions: (A) slot coverage of the 16 inputs (populated or explicitly gap-labeled), (B) provenance for every quoted claim against the cited upstream part, (C) measured-data integrity for every figure against upstream parts, (D) labeling discipline (VOC vs inference, measured vs analyst read, no fabricated scores), (E) fork-seed consumption into the substrate and its 7R feeds, plus (F) `source-choice.json` present with `kind`/`source`/`date` and `## Capabilities` carried, and (G) the six `diffusion_*` fields present and honestly labeled. Census, not a sample; no exact-word checks; no diffusion-curve output required. Subroutine reads `phase_handoff_path` (the `r0-substrate` handoff naming `substrate_path` / `run_path`), the run dir's `intake.md`–`keywords.md`, and `source-choice.json`.
- D4: Blueprint `r0-substrate-verify` phase entry gains `route: substrate-coverage` next to its existing `scope: substrate-coverage`. `scope` stays: it disambiguates the phase for `resolveHandoffPhaseDetailed` scope matching and is consumed by contract machinery.
- D5: Stale claims rewritten, not deleted: `journey-strategy-audit.md:188` says the phase runs route `substrate-coverage` delivering `verify/substrate-coverage` (drop "No fabricated verifier subroutines… execution time"); `:378` gap note says `substrate-coverage` is now a registered verifier route like `report-coverage`; `test-audit-journey-strategy/SKILL.md:262` keeps its checklist intent (report-coverage stays test-verify-owned, report-review manual) without claiming `substrate-coverage` is untouched/unresolved.
- D6: Proof is one injector test added to `.claude/hooks/tests/inject-context.test.ts` (existing state/handoff helpers): state `strategy/journey-strategy-audit`, blueprint-mode handoff `phase: r0-substrate-verify`, `skill: test-verify`, no route field; assert `## Subroutine: verify/substrate-coverage` plus both `## Library: ../_shared/libraries/...` section titles, and no default-route subroutine (`verify/render-coverage` etc.) leaks. Section-title assertions only — no exact-word checks per design.
- D7: `.claude/hooks/tests/context-loading-coverage.md` is regenerated output (written by `scan-context-loading.ts`); it is committed after `hooks:verify-libraries` runs, not hand-edited.

## Read-first

- `.claude/skills/test-verify/SKILL.md` — routes map, subroutine table, no `libraries`/`context_loading` today.
- `.claude/skills/test-verify/subroutines/verify/report-coverage.md` and `component-coverage.md` — subroutine frontmatter + repairs-outputs shape to mirror.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — phases frontmatter (`r0-substrate-verify` at :34-37), stale lines :188, :378.
- `.claude/skills/test-audit-journey-strategy/SKILL.md:262` — stale checklist line.
- `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md` — producer checklist (`:46-51`), six `diffusion_*` field names, `SOURCE_CHOICE_MISSING` semantics.
- `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md` ("The 16 inputs") and `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` (§1 ontology, §4 conditionals, §5 procedure, §7 feeds) — the two injected libraries and the check vocabulary.
- July run log `/home/ivan/Work/infra/tamdoma/website/.spec/workspaces/strategy/logs/test/test-verify/2026-07-07-r0-substrate-verify.md` — concrete shape of the five checks (evidence, not a spec to copy verbatim).
- `.claude/hooks/tests/inject-context.test.ts` (`writeBlueprintState`, `writeBlueprintHandoff`, `sectionTitles`, ~:131-188) — harness for D6.
- `.claude/skills/_shared/scripts/inject-context.ts:150-195` — route name resolution and library/subroutine section assembly.
- `.claude/hooks/tests/scan-context-loading.ts` — `library-target-uncovered`, `library-contract-phantom`, `library-inventory-orphan`, `library-path-missing` rules D2 must satisfy; regenerates the coverage doc.

## Interfaces

- `inject-context.ts` already delivers `route:`-named subroutine files and `context_loading.targets.subroutines` libraries; no injector code changes.
- `handoff-route.ts`/`phase-actor.ts` already resolve `phase.route`; no hook code changes.
- `validate-handoff-schema.ts:1376` already fails `phase-route-unknown` for undeclared routes; declaring `substrate-coverage` in `routes:` is the whole contract.

## Waves

### Wave 1 (parallel, 2 units)

- U1: `.claude/skills/test-verify/SKILL.md` (routes entry, `libraries.required`, `context_loading`, subroutine-table row), new `.claude/skills/test-verify/subroutines/verify/substrate-coverage.md`, `.claude/hooks/tests/inject-context.test.ts` (new test), regenerated `.claude/hooks/tests/context-loading-coverage.md`. Owns all listed paths; proves done-criteria 1-3 by running the new injector test and `hooks:verify-libraries`.
- U2: `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` (phase `route:` + lines :188, :378) and `.claude/skills/test-audit-journey-strategy/SKILL.md` (:262). Owns both doc paths; proves done-criterion 4 by grep for removed claims.

No shared test resource; disjoint owned paths; no ordering dependency — D5 prose asserts what D1-D3 deliver, but text does not gate on code.

## Done-criterion → proof

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. route + libraries | `grep -n "substrate-coverage" .claude/skills/test-verify/SKILL.md` shows the routes entry; `bun .claude/hooks/tests/scan-context-loading.ts` exits 0 (no `library-target-uncovered`/`contract-phantom`/`inventory-orphan`/`path-missing` for test-verify) | route missing, library unmapped, phantom refs | seconds | any SKILL.md frontmatter or subroutine-tree change |
| 2. X1 check content | Review of `subroutines/verify/substrate-coverage.md` against X1: five check sections + source-choice/`## Capabilities` + six `diffusion_*` fields; grep finds no exact-word assertion mechanism and no diffusion-curve output requirement | missing or weakened check, drift from locked content | minutes (manual) | subroutine file edits |
| 3. blueprint route delivered | `bun test ./.claude/hooks/tests/inject-context.test.ts` — new test passes; `grep -n "route: substrate-coverage" .claude/workspaces/strategy/blueprints/journey-strategy-audit.md` | phase missing `route:`, wrong resolution, missing libs, default-route leak | seconds | blueprint phases, test-verify routes/context_loading, injector |
| 4. stale claims gone | `grep -n "execution time" .claude/workspaces/strategy/blueprints/journey-strategy-audit.md .claude/skills/test-audit-journey-strategy/SKILL.md` returns no verification-intent claims; grep `:262` region shows rewritten line | stale "resolved at execution time" claim survives | seconds | doc edits |

Configured check: `test` = `bun run hooks:parity && bun run contracts:verify` — minutes; rerun on any commit before merge. `bun test ./.claude/hooks/tests/` (selftest lane) covers the modified test file — minutes; run after U1 lands.

## Notes

- Peer leaves in `fork-context-size`: `extension-routes` (N3 row context only, owns extension phases/other skills' routes) and `route-required` (consumes this leaf's `route:`; owns inject-context/subroutine-registry/validator). Disjoint surfaces; no ordering dependency this leaf declares — merge order is handled upstream.
- `context_loading` addition shifts `test-verify` classification `no_libraries` → `conditional` in the generated coverage doc (D7); every `verify/*` token must appear in `targets.subroutines` even with `libraries: []`.
- Real limitation preserved: the subroutine is model instructions; quality is judged at review against X1, and no live run is required by the brief.
