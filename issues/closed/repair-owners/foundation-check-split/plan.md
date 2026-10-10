# Plan: foundation-check-split

Direct synthesis (debate: no). Dependency gate-run-receipts is merged, so
per-run receipt dirs (`gateRunDir`/`gateReceiptDirs`, run-dir/write-findings/emit)
exist at base and are consumed, not built.

No credential named by the design; `akrogon status` shows no `Missing:` lines.

## Decisions

- D1: Split `development-foundation-verify` into two sequential test-verify phases
  in local-business-website, advertising-landing-page and global `_template`
  only: `development-foundation-data-verify` then
  `development-foundation-component-verify`, both before page-assembly-prep.
  national-brand-website, ecommerce-website and satellite-network-v2 keep the
  single phase untouched.
- D2: test-verify routes: `foundation-data: [verify/content-extraction-coverage]`
  with `repairs_with: dev-extract-batch`; `foundation-component:
  [verify/component-coverage]` with `repairs_with: dev-build-astro`. The
  `foundation` route stays byte-identical for unsplit blueprints.
- D3: `ROUTE_KINDS` gains `development-foundation-data-verify:
  ['missing_fields']` and `development-foundation-component-verify:
  ['component']`. `development-foundation-verify: ['missing_fields']` stays.
- D4: Component finding kind is exactly `component`. Fields per finding:
  `unit_id` = component identifier, `path` = project-relative component file,
  `items[0]` = missing behavior, remaining `items` = facts, plus passthrough
  `identifier`, `missing_behavior`, `facts`. Findings `output_dir` for the
  component check is the Astro project root.
- D5: One owner table in gate-repairs.ts, the only addition there besides D3:
  `REPAIR_OWNERS = { missing_fields: {skill: dev-extract-batch, route: null},
  component: {skill: dev-build-astro, route: apply-change} }`, exported for
  context-build. No per-kind field validation in emit; fields stay doc-defined.
- D6: Cross-owner refusal is one error shape at context-build (dispatch) time:
  `cross-owner-write: kind <k> is owned by <skill>[/<route>], not
  <skill>[/<route>]`. Batch branch: table-known kind with a different owner
  gets this error; unknown kinds keep `batch-unmapped-repair-kind`. New
  apply-change branch: a handoff carrying the `repair` input whose kind is not
  owned by (skill, route) is refused; handoffs without `repair` pass through.
  batch-lane.ts is untouched; receipt binding and `GATE_*` refusals already
  cover the batch side.
- D7: The parent-built apply-change handoff carries one optional object input
  `repair: {kind, path, identifier, missing_behavior, facts}`, declared on the
  targeted/apply-change subroutine manifest (not the skill manifest, which
  routed subroutines replace). apply-change.md reads it; parallel.md documents
  the dispatch shape. Ordinary prose-only apply-change dispatches are unchanged.
- D8: Script-generated page with no extraction unit (data check only): kind
  stays `missing_fields`, `unit_id` is `script:<family>/<page-id>`, `producer`
  and `spec_path` name
  `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, `path`
  is the flagged data file. Repair stays in the data lane (dev-extract-batch
  corrects the data file, review_only precedent); the durable generator fix is
  out of scope and now has a named producer.
- D9: advance-phase.ts is untouched. Each split phase closes via the existing
  gate rule with its own `--gate-handoff` bound to its own run receipt
  (`repairs: []`). The foundation barrier holds by phase sequence: both gates
  must accept before page-assembly-prep is reachable.
- D10: blueprint-phase-split test (d) migrates to: repairs_with names a skill
  with a `batch:` block, or the explicit direct-repair allowlist
  `{(dev-build-astro, apply-change)}` citing this leaf. No other structural
  assertion weakens.
- D11: Old-route behavior is frozen: the `development-foundation-verify` rows
  in both subroutine mapping tables keep emitting `unmappable`; new rows cover
  only the new phase names. A `component` kind reaching the old route still
  ends as `UNMAPPABLE_FINDING` with no file, same as today.
- D12: Agent cross-reference itself is not mechanically tested. Tests start at
  the findings record (crafted findings through emit, dispatch builders,
  inject-context, advance-phase). No live model run is needed to merge.

## Read-first

- docs/reference-index.md, .claude/skills/AREA.md, .claude/workflow/AREA.md
- learnings/LESSONS.md (checksum regen after final hook-tree edit;
  routed-subroutine-manifest replacement; `bun test ./` path prefix)
- .claude/skills/_shared/scripts/gate-repairs.ts (ROUTE_KINDS, gateRunDir)
- .claude/skills/_shared/scripts/context-build.ts (batch-unmapped-repair-kind)
- .claude/skills/test-verify/SKILL.md (routes, Step 4 Repairs epilogue)
- .claude/skills/test-verify/subroutines/verify/component-coverage.md
- .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md
- .claude/skills/dev-build-astro/subroutines/targeted/apply-change.md
- .claude/skills/dev-extract-batch/SKILL.md (batch.repairs map)
- .claude/workflow/orchestrator/parallel.md (repair lane, advance flow)
- .claude/workflow/scripts/advance-phase.ts (gate rule ~L283-345)
- .claude/workspaces/website/blueprints/local-business-website.md (phases ~L163,
  PCC rows ~L534, ~L1521-1546)

## Needed interfaces

| Name | Shape |
|---|---|
| Phases | `development-foundation-data-verify` / `development-foundation-component-verify`, skill test-verify, scope foundation, data first |
| Routes | `foundation-data`, `foundation-component` in test-verify `routes:`; `foundation` frozen |
| Kinds | `missing_fields` (data), `component` (component lane); script finding per D8 |
| REPAIR_OWNERS | D5 table exported from gate-repairs.ts; context-build imports it |
| repair input | Optional `repair` object on targeted/apply-change manifest per D7 |
| Refusal | D6 `cross-owner-write` error from inject-context in both directions |
| Receipts | Two gate runs share one logs folder; each repair/acceptance reads only its own `gateRunDir(handoff)` receipt |

## Checklist by wave

### Wave 1

- U1 gate adapter. Owns `.claude/skills/_shared/scripts/gate-repairs.ts`,
  `.claude/hooks/tests/gate-repairs-adapter.test.ts`. No shared test resource.
  Prereqs: none.
  - D3 entries plus D5 table in gate-repairs.ts, nothing else.
  - Adapter tests: new ROUTES entries for both phases (fail/pass/halt cases);
    cross-kind emit refusal both directions (`UNMAPPABLE_FINDING`, no file);
    D8 script-producer finding envelope written with producer naming.
  - Proof: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`.
- U2 skill and orchestrator docs. Owns
  `.claude/skills/test-verify/SKILL.md`,
  `.claude/skills/test-verify/subroutines/verify/component-coverage.md`,
  `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`,
  `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`,
  `.claude/workflow/orchestrator/parallel.md`,
  `.claude/workflow/orchestrator/verification.md` (only if it names the
  foundation phase; grep first), plus the generated skill-deps file only if
  contracts:verify reports it stale (`bun run generate:deps`). No shared test
  resource. Prereqs: none.
  - Routes per D2 with one legacy note on `foundation`; subroutine tables gain
    new-phase rows, old rows frozen per D11; producer-naming rule per D8.
  - apply-change manifest gains optional `repair` input; doc reads it.
  - parallel.md repair lane gains the direct-dispatch component lane per D7
    (run-dir lookup, own-receipt read, handoff shape, never batch-lane).
  - Proof: `bun run contracts:verify` green (regen deps first if stale).

### Wave 2

- U3 dispatch refusal. Owns
  `.claude/skills/_shared/scripts/context-build.ts`,
  `.claude/hooks/tests/inject-context.test.ts`. No shared test resource.
  Prereq: U1 (imports REPAIR_OWNERS).
  - Batch branch emits D6 error for table-known foreign kinds; unknown kinds
    keep existing error (existing pin at inject-context.test.ts:474 must stay
    green; check its fixture kind first).
  - New apply-change branch per D6; repair-less handoffs pass through
    (existing apply-change fixtures stay green).
  - Proof: `bun test ./.claude/hooks/tests/inject-context.test.ts`.
- U4 blueprints. Owns
  `.claude/workspaces/website/blueprints/local-business-website.md`,
  `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`,
  `.claude/workspaces/global/blueprints/_template.md`,
  `.claude/hooks/tests/blueprint-phase-split.test.ts`. No shared test resource.
  Prereq: U2 (routes must resolve for test c).
  - Each blueprint: split frontmatter phase per D1/D2; Phase Contracts tables
    re-point handoff/barrier rows through data then component (new PCC IDs from
    next free numbers); prose verification lists updated. national-brand,
    ecommerce, satellite-network-v2: zero diff.
  - Test (d) migrates per D10; add split-phase assertions (two phases ordered
    before page-assembly-prep, owners per D2).
  - Proof: `bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` and
    `bun run contracts:verify` with no new findings vs base.

### Wave 3

- U5 composition and acceptance. Owns
  `.claude/hooks/tests/foundation-split-acceptance.test.ts` (new),
  `.claude/hooks/tests/fixtures/foundation-split/` (new),
  `.claude/hooks/checksums.json` (regen only, last step). No shared test
  resource (own `.temp` subdir). Prereqs: U1, U3, U4.
  - Two gate runs in one logs folder: run-dir separation; data repair via
    batch-lane handoff asserts repair/spec_path/path passthrough;
    component repair handoff shape carries D7 inputs and inject-context
    accepts; cross-receipt repair refused (`GATE_RECEIPT_UNBOUND` /
    `GATE_HANDOFF_ID_MISMATCH`).
  - Acceptance: advance `--from` each split phase with its own empty-envelope
    handoff succeeds; cross-handoff and non-empty envelope refused; sequence
    data then component then prep enforced (reuse phase-advance-replays
    harness pattern; do not edit that file).
  - Last step: `bun .claude/hooks/scripts/generate-checksums.ts`, then full
    scoped suite green.
  - Proof: `bun test ./.claude/hooks/tests/foundation-split-acceptance.test.ts`.

Checksum note: only U5 writes checksums.json. Earlier units run their scoped
suites only, not the checksum test.

## Docs affected

- `.claude/skills/test-verify/SKILL.md` (agent): split routes, legacy note.
- `component-coverage.md` (agent): new-phase mapping emitting `component`.
- `content-extraction-coverage.md` (agent): new-phase producer naming.
- `dev-build-astro/.../targeted/apply-change.md` (agent): `repair` input.
- `.claude/workflow/orchestrator/parallel.md` (agent): component repair lane.
- `.claude/workflow/orchestrator/verification.md` (agent): only if it names the
  foundation phase.
- Three blueprints (agent+human): split phases, contracts rows, prose.
- No other human doc is affected.

## Done-criteria proof map

1. Mixed failure dispatches to both owners with needed inputs. Proof: U5
   composition test plus U1 envelope tests. Catches: wrong owner, dropped
   inputs. Size: minutes. Rerun: any U1/U5 owned-file edit.
2. Cross-owner write refused both directions. Proof: `bun test
   ./inject-context.test.ts` (D6 both directions) plus adapter cross-kind
   emit refusal. Catches: silent cross-lane dispatch. Size: seconds. Rerun:
   any U1/U3 owned-file edit.
3. Acceptance only via fresh empty-envelope rerun; both gates before assembly.
   Proof: U5 acceptance test via real advance-phase CLI. Catches: stale or
   cross-handoff acceptance, skipped gate. Size: minutes. Rerun: any U4/U5
   owned-file edit.
4. Script page names real producer. Proof: U1 script-finding case (envelope
   written, `script:<family>/<page-id>` + producer, no `unmappable`). Catches:
   producer regression to unmappable. Size: seconds. Rerun: U1/U2 edits.
5. Three blueprints split; other gates unchanged. Proof: `bun test
   ./blueprint-phase-split.test.ts`, `bun run contracts:verify`, and empty
   `git diff` on national-brand/ecommerce/satellite blueprints. Catches:
   unclassified phase, stale route, scope creep. Size: minutes. Rerun: any
   blueprint or U2/U4 owned-file edit.

Suite proof after all waves: the five scoped `bun test` files above plus `bun
run contracts:verify` and `bun run hooks:parity`. No merge_checks addition.
Open limitation preserved: durable generator-script fixes stay human follow-up
with a named producer (D8).

## Implementation notes (2026-10-08)

- Test-Change trailer: any commit changing an existing test file (U1, U3, U4
  touch files under `.claude/hooks/tests/`) ends with one
  `Test-Change: <exact path> <what was added; no existing expectation
  changed>` trailer per file, else the phase move is refused. U5 adds new
  files only, so no trailer.
- checksums.json is owned solely by U5 as its last step; earlier units run
  their scoped suites only and never touch it.
- Workers run only their scoped `bun test` file plus the resolved
  `test_changed` command; A runs criterion proofs and every `checks` command.
