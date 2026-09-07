# Implementation Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md`
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/02p-client-link-scope/`

## Inherited Intent Snapshot

- Requested change: A satellite-network link plan assigns one money-site link per page with only footer-or-body position, so footer placements realized through shared chrome render site-wide, and no gate measures intra-site repetition.
- Execution outcome sought: Add a discriminated scoped placement contract, preserve legacy page-local plans, realize one logical placement across its planned page occurrences, record those units in the weave manifest, and fail the per-site audit on exact scope surplus or repetition.
- Why this implementation matters now: The current planner, weaver, and audit use page-local link rows. They cannot distinguish one shared placement from repeated page occurrences, so the deploy gate cannot detect surplus rendered links.
- Constraints and exclusions: Preserve the existing footer/body injector and legacy plan behavior. Do not change layout chrome, copy generation, dilutor allocation, anchor allocation, or the calibrated intra-site Jaccard threshold.
- Complexity posture: Prefer one shared contract normalizer over skill-local parsers. Keep the new audit check explicit and bounded to placement and occurrence scope.
- Execution trigger: Planning is approved and the implementation synthesis has resolved the implementation forks below.

## Scope

- Add the canonical link-plan contract and normalizer under `.claude/workspaces/seo/satellite-network/lib/`, with legacy `0.1.0` and scoped `0.3.0` input branches.
- Extend `.claude/skills/write-network-link-plan/link-plan.schema.json`, its skill contract, the eligible-page subroutine, and its existing fixture for site-wide and page-set placements.
- Extend `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` with the scoped handoff branch. Resolve page occurrences before the existing injector runs, and emit one manifest placement with occurrence records.
- Extend `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` with the additive placement fields and occurrence `placement_id`. Preserve the existing writer fields and legacy output shape apart from the versioned placement addition.
- Normalize scoped and legacy inputs in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, compare logical placement and rendered occurrence units, and register `check-client-link-repetition` before `check-link-payload`.
- Extend the existing link-plan, content-weaver, and audit fixture suites. Add package scripts for the two suites that are currently not wired through `package.json`.

## Non-Goals

- No edit to `dev-build-astro` layout chrome or a decision about the shared-chrome source of a footer link.
- No numeric intra-site repetition threshold, new threshold data file, or reuse of `data/jaccard-threshold.json` for this exact placement-scope check.
- No weaver text generation, dilutor behavior, anchor allocation policy, or cross-site network policy.
- No repair of the existing weave-manifest contract's unrelated required metadata, hashes, timing fields, or page counters. This leaf must not claim whole-manifest schema conformance.
- No new test harness, provenance metadata, invented owner, or separate handoff-fieldmap document.

## Inputs Reviewed

- `planning/plan.md`, including the requested outcome, D1-D11 planning rulings, workstreams W1-W5, and the planning doc/code tensions.
- `implementation/a.md` and `implementation/b.md`, including both rebuttal rounds and the frozen manifest-scope and repetition-threshold forks.
- `planning/alignment.yaml` and the exact `decisions-merge` output below. No alignment row was agreed, so the implementation rulings are explicit judge decisions.
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, and `.claude/skills/consult-issue/advisory-quality-standards.md`.
- The live planner schema and fixtures, shared satellite-network helpers, dispatch and manifest writer, audit core and fixture runner, lifecycle packet codec, `package.json`, and the cited validation documents.

## Decisions

No decision-table row was agreed by the alignment matcher; every decision below the merge is a judge ruling.

- **D1 — Use one shared canonical normalizer.** Add `link-plan-contract.ts` under `.claude/workspaces/seo/satellite-network/lib/` and make the weaver and audit consume its typed normalized result. The normalizer accepts either the legacy page-local branch or the scoped branch, rejects mixed forms, duplicate placement IDs, duplicate page rows, unknown page-set slugs, and more than one placement occurrence for a page. It is a contract parser, not planner logic. Evidence: `a-C1`, `b-C1`, and the existing shared `origin.ts` and `network-paths.ts` location. This rejects separate skill-local parsers and a new planner script.
- **D2 — Define the scoped plan as a discriminated union.** Keep legacy `schema_version: "0.1.0"` page rows valid. Add a scoped `schema_version: "0.3.0"` branch with top-level logical `placements`, each carrying a stable `placement_id`, target URL, anchor fields, footer/body position, and `scope: {type: "site-wide"} | {type: "page-set", slugs: string[]}`. Scoped page metadata remains separate from placement rows. A home-only placement uses `page-set` with `slugs: ["home"]`. `anchor_summary` counts rendered occurrences, not logical placements. Evidence: planning D1-D3, `a-C2`, `b-C1`, and `b-C3`. This rejects a `home-only` scope arm and implicit legacy coalescing.
- **D3 — Resolve occurrences before dispatch and preserve injection behavior.** Add a discriminated scoped branch to `PerSiteDispatchHandoff`, retain the legacy branch, normalize it through D1, and build the page-to-placement occurrence map before the existing page loop. Call `injectClientLink` once for each resolved page occurrence without changing its footer/body behavior. Emit one logical manifest placement and one occurrence record per rendered page. Evidence: `a-C3`, `b-C2`, and `b-C3`. This rejects a second injection path and any layout implementation in this leaf.
- **D4 — Keep manifest migration narrow and additive.** Emit the placement collection and per-page occurrence `placement_id`, and bump the emitted placement-aware manifest version to `1.1.0`. Extend the manifest schema with those fields and definitions, but do not fill the existing unrelated required root or page fields, add placeholders, or claim the current writer passes the full schema. `halt-handler.ts` remains a pass-through for the manifest it receives. Evidence: the round-2 ruling in `a-C4` and `b-C4`, the live `per-site-dispatch.ts`, `weave-manifest.schema.json`, and `post-weave.md`. This supersedes planning D6's broader conformance precondition for this leaf and rejects the withdrawn four-field arithmetic.
- **D5 — Compare both logical and rendered units in audit.** The normalized plan is the source of expected placements and occurrences. The audit reads manifest placement IDs, occurrence records, and built HTML. It reports missing logical placements, duplicate logical placements, missing expected occurrences, duplicate rendered occurrences, and out-of-scope rendered occurrences through the existing check-result and halt mechanisms. Existing missing-link behavior remains owned by `check-link-payload` where its current halt code is the compatible result. Evidence: `a-C3`, `b-C3`, `b-C4`, and the live surplus-blind `evaluateClientLink` path.
- **D6 — Add an exact repetition check before payload validation.** Register and explicitly arm `check-client-link-repetition` before `check-link-payload`, with halt code `CLIENT_LINK_REPETITION_MISMATCH`. The check compares the finite planned scope to the finite rendered occurrence set. It uses no numeric threshold and does not reuse the network Jaccard threshold. Unknown check IDs must not pass through the current generic fallback. Evidence: planning D7-D8, `a-C5`, `b-C5`, and the live eleven-check registry and fallback. This rejects a threshold configuration and a post-payload check that would let surplus links pass first.
- **D7 — Extend existing fixtures and wire the missing package commands.** Add scoped site-wide, home-only, duplicate, out-of-scope, and legacy-normalization cases to the existing fixture surfaces. Preserve the current missing, wrong-page, wrong-position, URL-mismatch, and refusal cases. Add `test:network-link-plan` and `test:satellite-content-weaver` to `package.json`; do not add another runner. Evidence: planning D10, `a-C6`, `b-C6`, and the existing fixture files. This rejects a parallel harness and leaves the current per-site suite as the single audit runner.

## Ground First

- [x] Read `.claude/workspaces/seo/satellite-network/lib/origin.ts` and `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` before adding the shared contract module, preserving host import and normalization conventions.
- [x] Read `.claude/skills/write-network-link-plan/link-plan.schema.json`, `.claude/skills/write-network-link-plan/SKILL.md`, and `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md` before changing the union, scope wording, or page-selection output.
- [x] Read `.claude/skills/write-network-link-plan/test/fixture.ts` before extending its inline legacy fixture and assertions.
- [x] Read `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, and `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` before changing handoff or manifest fields.
- [x] Read `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` before extending dispatch and halt evidence coverage.
- [x] Read `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts`, and `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` before changing audit normalization, registration, or expected check counts.
- [x] Read `.claude/skills/test-audit-satellite-network/SKILL.md`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`, and `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` before adding the check contract without changing the generic report schema.
- [x] Read `package.json` before adding only the two missing suite commands.

## Execution Packets

### Packet P1 — Canonical scoped link-plan contract

grade: contract
Basis: D1, D2, D7
acceptance: llm-reviewed

#### Context

The planner currently emits page-local `client_link` rows under schema `0.1.0`. Both consumers need one normalized representation that preserves those rows and represents one logical placement with an explicit page scope. The shared module is the only cross-skill contract surface in this leaf.

#### Ground first

- `.claude/workspaces/seo/satellite-network/lib/origin.ts` — preserve shared-library import style.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — preserve shared-library naming and path conventions.
- `.claude/skills/write-network-link-plan/link-plan.schema.json` — current legacy root and page requirements.
- `.claude/skills/write-network-link-plan/SKILL.md` — prompt output contract and version wording.
- `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md` — current one-row-per-page behavior.
- `.claude/skills/write-network-link-plan/test/fixture.ts` — current Ajv and fixture assertions.

#### Checklist

- [x] Add `.claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts` with typed legacy/scoped input arms, stable placement and occurrence types, and the D1 rejection rules.
- [x] Update `.claude/skills/write-network-link-plan/link-plan.schema.json` with the legacy/scoped version union, placement scope arms, stable IDs, and scoped placement/page constraints.
- [x] Update `.claude/skills/write-network-link-plan/SKILL.md` with the scoped output contract, legacy preservation, page-set and site-wide semantics, and occurrence-count rule.
- [x] Update `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md` so the scoped output records page metadata without inventing one placement per page.
- [x] Extend `.claude/skills/write-network-link-plan/test/fixture.ts` with scoped site-wide, `page-set: ["home"]`, legacy normalization, and rejection cases while preserving the existing legacy fixture list.

#### Constraints

- `.claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts` must not contain planner selection, anchor allocation, or threshold logic.
- `.claude/skills/write-network-link-plan/link-plan.schema.json` must retain valid `0.1.0` fixtures and reject mixed legacy/scoped roots.
- `.claude/skills/write-network-link-plan/test/fixture.ts` must remain the fixture runner. Do not create a second harness.

#### Acceptance

Synthesis probe: `bun .claude/skills/write-network-link-plan/test/fixture.ts` must pass both legacy and scoped cases.

Gate: Run the same command and `git diff --check -- .claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts .claude/skills/write-network-link-plan`; inspect that the scoped fixture normalizes to one placement with the expected page occurrences and that rejected mixed or duplicate inputs fail explicitly.

#### Done

The schema, prompt contract, page-selection contract, shared normalizer, and existing fixture suite agree on legacy and scoped input without a planner-local duplicate parser.

### Packet P2 — Scoped dispatch and additive manifest placement records

grade: contract
Basis: D1, D3, D4
acceptance: llm-reviewed
after: P1

#### Context

Dispatch currently loops page-local plans and emits only page links. The scoped handoff must resolve occurrences before that loop, call the existing injector once per target page, and retain one logical placement in the manifest without attempting unrelated manifest repair.

#### Ground first

- `.claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts` — normalized plan consumed by dispatch.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` — handoff, page loop, and manifest writer.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — unchanged footer/body injector and parity guard.
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` — current root and page schema mismatch.
- `.claude/skills/write-satellite-content/SKILL.md` — current per-site output contract.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` — existing schema-validation wording to keep as a tension.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — dispatch and halt evidence fixtures.

#### Checklist

- [x] Update `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` with the legacy/scoped handoff union, occurrence resolution before the page loop, one manifest placement per logical ID, occurrence records, and scoped page `placement_id` values.
- [x] Update `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` only for shared normalized types or adapters; preserve the existing footer/body injection behavior and source-parity assertions.
- [x] Update `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` with the additive `1.1.0` placement and occurrence definitions, including page-link `placement_id`.
- [x] Update `.claude/skills/write-satellite-content/SKILL.md` with the scoped handoff and manifest placement contract without adding a missing `kit/handoff-fieldmap.md` document.
- [x] Extend `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` with site-wide, home-only, occurrence, legacy, and pass-through evidence cases.

#### Constraints

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` must not change `injectClientLink` placement semantics.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` must not synthesize hashes, model metadata, timing, counters, provenance, or owners absent from the handoff.
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` must document the additive placement fields without asserting that the existing writer now satisfies every pre-existing required field.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` is a documented tension, not an edit target for this packet.

#### Acceptance

Synthesis probe: `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` must pass legacy injection, dispatch, source parity, refusals, and the new scoped occurrence cases.

Gate: Run the same command and inspect the emitted temporary manifest for one logical placement, one occurrence per targeted page, and `placement_id` on each page link. Confirm the existing legacy dispatch fixture remains unchanged in behavior.

#### Done

The weaver consumes the shared scoped contract, emits placement and occurrence units, and preserves legacy output and injector behavior without a whole-manifest conformance claim.

### Packet P3 — Exact audit scope and repetition check

grade: contract
Basis: D1, D5, D6
acceptance: llm-reviewed
after: P2

#### Context

The audit currently reads page-local plans and accepts any matching target anchor, while unknown check IDs pass through a generic fallback. The new normalized audit path must distinguish logical placements, expected occurrences, and rendered surplus before the existing payload check.

#### Ground first

- `.claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts` — canonical plan normalization.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — plan types, HTML evaluation, check registry, and halt result.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` — current payload wrapper and halt code.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` — ordered check list and documented halt codes.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — validation catalog and eleven-check wording.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — existing payload contract.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` — generic report shape that should remain sufficient.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — current client-link scenarios and expected count.

#### Checklist

- [x] Update `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` to consume D1 normalized plans, preserve legacy payload behavior, compare logical placement and rendered occurrence units, and explicitly arm the new check.
- [x] Add `.claude/skills/test-audit-satellite-network/scripts/check-client-link-repetition.ts` as the thin CLI wrapper for `CLIENT_LINK_REPETITION_MISMATCH`.
- [x] Add `.claude/skills/test-audit-satellite-network/subroutines/validation/check-client-link-repetition.md` with exact scope, duplicate, surplus, and out-of-scope behavior and no numeric threshold.
- [x] Update `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` with the new check order and halt code.
- [x] Update `.claude/skills/test-audit-satellite-network/SKILL.md` with the new validation row and twelve-check count.

#### Constraints

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` must not use `data/jaccard-threshold.json` or add another numeric repetition setting.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` must not let an unknown check ID return a generic pass.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` must run repetition before payload so surplus is not hidden behind a later missing-link halt.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` remains unchanged unless a concrete existing report field cannot represent the new result.

#### Acceptance

Synthesis probe: `bun run test:audit-satellite-network` must pass the existing client-link scenarios and the new scoped audit cases.

Gate: Run the command and verify that a duplicate or out-of-scope rendered occurrence produces `CLIENT_LINK_REPETITION_MISMATCH`, while an expected missing occurrence retains `CLIENT_LINK_PAYLOAD_MISSING`. Verify the ordered report contains twelve checks for a passing per-site fixture.

#### Done

The audit has one explicit pre-payload repetition arm, consumes both plan branches, detects exact rendered surplus, and preserves the established missing-payload halt behavior.

### Packet P4 — Fixture and command verification closure

grade: contract
Basis: D2, D3, D6, D7
acceptance: llm-reviewed
after: P3

#### Context

The three existing fixture surfaces must prove the cross-skill contract at its boundaries. The repository lacks package commands for two of those suites, so implementers need reproducible noninteractive verification without adding a harness.

#### Ground first

- `.claude/skills/write-network-link-plan/test/fixture.ts` — scoped and legacy planner cases.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — scoped dispatch and manifest cases.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — exact repetition and check-count cases.
- `package.json` — current script names and command style.
- `.claude/docs/reference-index.md` — package and skill verification references.
- `.claude/skills/consult-issue/advisory-quality-standards.md` — Tier 1 quality gates.

#### Checklist

- [x] Extend `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` with site-wide, home-only, duplicate, out-of-scope, and scoped missing cases while preserving all current legacy scenarios.
- [x] Update `package.json` with `test:network-link-plan` and `test:satellite-content-weaver` commands that invoke the existing fixture files.
- [x] Update `.claude/skills/write-network-link-plan/test/fixture.ts` only as needed to keep its scoped fixture assertions aligned with the final shared contract.
- [x] Update `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` only as needed to keep manifest and occurrence assertions aligned with the final dispatch contract.

#### Constraints

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` must keep the existing `ClientLinkScenario` failure semantics and must not create a parallel test runner.
- `package.json` must add only the two requested suite entries and must not widen `framework:verify:core` in this leaf.
- `.claude/skills/write-network-link-plan/test/fixture.ts` and `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` must remain deterministic and clean up temporary output.

#### Acceptance

Synthesis probe: `bun run test:network-link-plan && bun run test:satellite-content-weaver && bun run test:audit-satellite-network` must complete successfully.

Gate: Run the three commands, then `bun run hooks:verify`. Confirm the legacy fixture path, site-wide path, home-only path, duplicate/out-of-scope failure paths, and the twelve-check report are all exercised without persistent temporary files.

#### Done

All boundary fixtures and package commands are reproducible, the scoped contract is covered end to end, and no unrelated runner or framework verification chain was changed.

## Constraints

- Implement only the paths named in the packets. Do not edit implementation code outside this leaf's listed contract, consumer, audit, fixture, and package surfaces.
- Keep the existing footer/body injection behavior and legacy `0.1.0` plan behavior.
- Use the shared network-library normalizer rather than skill-to-skill script imports or duplicated parsers.
- Treat exact planned scope as the invariant. Do not add a threshold or alter the calibrated cross-site/intra-site Jaccard configuration.
- Do not add missing manifest metadata with placeholders or claim full `weave-manifest.schema.json` validation. Preserve the documented writer/schema tension.
- Keep `audit-report.schema.json` unchanged unless implementation proves its existing generic check-result shape cannot represent the new result.
- Apply the advisory quality standards to changed/new surfaces: Tier 1 checks, no unused exports/files/dependencies, complexity at most 10, cognitive complexity at most 15, nesting at most 4, functions at most 50 lines, parameters at most 3, and no duplicate changed logic.
- Preserve machine-readable skill frontmatter, one H1 per changed skill document, heading order, and existing subroutine catalog semantics.

## Verification

Run the packet probes in order:

1. `bun .claude/skills/write-network-link-plan/test/fixture.ts`
2. `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
3. `bun run test:audit-satellite-network`
4. `bun run test:network-link-plan`
5. `bun run test:satellite-content-weaver`
6. `bun run hooks:verify`

Then run the repository quality checks required by the advisory standards. Use `bun run quality:maintainer:diff` during implementation and `bun run quality:maintainer` before `C-ready`; the repository-wide R-00 quality gate still applies at C-ready and merge. The audit fixture is a blocking wait in this environment, so allow it to finish rather than starting a second copy.

Required walkthroughs:

- Legacy page-local plans still render and report the existing two-page payload cases.
- A site-wide placement produces one logical placement and one occurrence per targeted page.
- `page-set` with `slugs: ["home"]` targets only the home page.
- A duplicate or out-of-scope built occurrence fails with `CLIENT_LINK_REPETITION_MISMATCH` before payload validation.
- A missing expected occurrence fails with `CLIENT_LINK_PAYLOAD_MISSING`.
- The manifest placement fields are checked directly, while unrelated pre-existing schema-required fields remain an explicit tension rather than a false conformance claim.

## Acceptance Criteria

- The planner schema and normalizer accept legacy page-local plans and scoped site-wide/page-set plans, reject mixed or ambiguous inputs, and give legacy rows deterministic `legacy:<slug>` IDs without coalescing.
- Scoped dispatch resolves the target page set before injection, preserves footer/body behavior, and emits one logical placement with occurrence records and page-link `placement_id` values.
- Manifest schema and writer changes are additive and versioned, with no invented metadata or whole-manifest conformance assertion.
- The audit compares both logical placement and rendered occurrence units, detects duplicate, surplus, and out-of-scope occurrences exactly, and runs before payload validation.
- Existing missing-link and legacy fixture behavior remains intact, and the full fixture set is available through the listed package commands.
- `bun run hooks:verify`, the three fixture commands, and the advisory quality checks pass for the changed surfaces.

## Done Means

- P1 through P4 are implemented in order and each packet's acceptance gate passes.
- The normalizer is the only shared parser, the two consumers use it, and no threshold or parallel harness was added.
- The output records placement and occurrence identity without repairing unrelated manifest fields.
- The requested status record advances to the lifecycle's actual next state, which is expected to be `I-ready` under the configured automatic implementation-synthesis gate.

## Risks And Open Questions

- **R1 — Existing manifest mismatch:** `per-site-dispatch.ts` emits fewer root and page fields than `weave-manifest.schema.json` requires, and `post-weave.md` still describes whole-manifest validation. This leaf records and preserves the tension; a separate manifest-conformance issue is required for repair.
- **R2 — Layout ownership:** Planning identifies shared chrome as the actual site-wide source, while this leaf only realizes scoped occurrences and audits built output. Layout changes remain outside this issue.
- **R3 — Handoff documentation:** The skill frontmatter references a missing `kit/handoff-fieldmap.md`. The typed handoff branch and skill prose are the contract for this leaf; no absent document is invented.
- **Open questions:** None block implementation after the D4 narrow ruling and D6 exact-scope ruling.

## Grounding Anchors

- `.claude/docs/reference-index.md` — read, complete across the indexed reference sections.
- `.claude/docs/llm-context.md` — confirmed repository and workflow context.
- `.claude/docs/framework-overview.md` — confirmed framework architecture and host conventions.
- `.claude/skills/consult-issue/advisory-quality-standards.md` — read, Tier 1 quality constraints applied above.
- `issues/.scripts/lifecycle.ts` — confirmed pass-context, decisions-merge, packet, budget, and status-record interfaces.
- `issues/config.yaml` — confirmed `implementation_synth: auto` and operator-release merge gate.
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` — confirmed shared-library import convention.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — confirmed shared-library surface.
- `.claude/skills/write-network-link-plan/link-plan.schema.json` — confirmed legacy schema and strict additional properties.
- `.claude/skills/write-network-link-plan/SKILL.md` — confirmed prompt output contract and catalog.
- `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md` — confirmed one-page-row selection behavior.
- `.claude/skills/write-network-link-plan/test/fixture.ts` — confirmed existing Ajv fixture runner.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` — confirmed handoff, page loop, and current manifest writer.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — confirmed injector and parity guards.
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` — confirmed required-field mismatch and strict schema.
- `.claude/skills/write-satellite-content/SKILL.md` — confirmed weaver output contract and subroutine catalog.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` — confirmed whole-manifest validation wording.
- `.claude/skills/write-satellite-content/scripts/halt-handler.ts` — confirmed manifest pass-through behavior.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — confirmed dispatch, manifest, and halt fixtures.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — confirmed page-local reader, surplus-blind evaluation, registry, and generic fallback.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` — confirmed existing wrapper and halt code.
- `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` — confirmed ordered eleven-check list and halt documentation.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — confirmed validation catalog.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — confirmed existing payload contract.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` — confirmed generic check-result shape.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — confirmed current client-link scenarios and count.
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` — confirmed the shared `04-content/link-plan.json` consumer and its recognized schema-version gate.
- `package.json` — confirmed the two missing package commands.

## Doc/Code Tensions

- `weave-manifest.schema.json` requires seventeen root fields and several page fields that the current dispatch writer does not emit. The writer cannot claim whole-schema validation after this narrow placement migration.
- `post-weave.md` step 5 says to validate the full manifest and refusals schemas even though the current manifest writer does not satisfy the manifest schema. This issue does not edit that validation step.
- `write-network-link-plan` frontmatter references `kit/handoff-fieldmap.md`, but that file is absent. This issue defines the live typed handoff in `per-site-dispatch.ts` and its skill contract instead of inventing the missing document.
- Planning expected shared-chrome behavior, while the live injector is per-page and layout ownership is outside this leaf. The audit verifies built scope without changing layout.
- `per-site-dispatch.ts` parses JSON and casts it to its handoff type without a runtime schema boundary. The shared normalizer provides the scoped contract checks used by both consumers; a separate handoff schema is out of scope.
- `audit-core.ts` explicitly defers the four registered network-comparison check IDs and raises `UNKNOWN_CHECK_ID` for unrecognized IDs; its payload evaluator accepts any matching anchor. D6 makes the new arm explicit and moves exact surplus detection before payload validation.
- The planner and `admin-satellite-network-decommission` both consume `04-content/link-plan.json`; the decommission consumer recognizes `0.2.0` for a different removal shape, so scoped planner output uses `0.3.0` to keep the teardown gate fail-closed.
- The planning record notes an escaped-pipe issue in the decision-table parser. It is unrelated to this implementation and remains outside the packet paths.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-25
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck over the B-F1 repair delta (`recordedFingerprint` `b4c37b33` equal to the diff fingerprint, `changedSinceRecorded` empty; the only change since the last recorded review is the `UNKNOWN_CHECK_ID` quickref row committed in `f64426c1` and the plan-text reconciliation, `git diff 14d7dced..HEAD` = 1 line, working tree = `implementation/plan.md` only). No findings. B-F1 verified closed against the live surfaces, not against the repair's own claim: `link-plan.schema.json:81` `"const": "0.3.0"`, `LinkPlanSchemaVersion = "0.1.0" | "0.3.0"` with `normalizeLinkPlan` dispatching on both, `teardown-core.ts:261` still recognizing `0.2.0` alone, and `runNamedCheck` routing `networkComparisonCheckIds()` to `deferredCheckResult` ahead of the `UNKNOWN_CHECK_ID` guard — all four match the reconciled Scope, D2, and `## Doc/Code Tensions` text. Both plan copies are byte-identical (`sha256:a3811eb4`), so `merge-issue`'s worktree auto-commit cannot regress this subsection. All six A-F items and B-F1 closed, no new finding on the delta, no overreach. Evidence: nothing reproduced this pass — the repair changed only issue-artifact prose and every certificate is fresh against `b4c37b33`; R-00 reused on V-08 `bun run quality:maintainer` (`mergeGate.kind: satisfied`), R-01 through R-07 reused on V-01 through V-07 and V-09 through V-11, with V-12, V-13, V-14, and V-15 fresh behind the closed items.

#### Fix Checklist

- [x] A-F1 — `link-plan.json` `schema_version: "0.2.0"` collides with the token `admin-satellite-network-decommission` already recognizes, turning a fail-closed halt into a fail-open crash on the teardown path. `.claude/skills/write-network-link-plan/link-plan.schema.json:81` emits `"const": "0.2.0"`; `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:261` sets `recognizedLinkPlanSchemaVersion = "0.2.0"` and `removeClientPayload` gates on `linkPlan.link_plan_schema_version ?? linkPlan.schema_version`, expecting `client_payload_signature` and `link_bearing_urls` — fields the planner emits at no version. Both skills read the same `04-content/link-plan.json`. Before this change a planner `0.1.0` plan halted `LINK_PLAN_SCHEMA_UNSUPPORTED`; after it, the gate passes, `buildDeployerHandoff` emits `link_bearing_urls: undefined`, and `liveVerify` (`:717`) throws a TypeError on `for (const url of linkPlan.link_bearing_urls)`. Plan requirement: D2 and risk claim `A1 b-F1` ("Requires coordinated schema consumers"), verified realized.
  - [x] Smallest in-scope fix: change the scoped planner discriminant to a token the decommission skill does not recognize (`"0.3.0"`) in `link-plan.schema.json:81`, `link-plan-contract.ts:1` (`LinkPlanSchemaVersion`) and `:284`, `write-network-link-plan/SKILL.md` Outputs, `kit/quickref.md`, and the scoped fixtures. This restores the fail-closed halt without touching a file outside this leaf.
    - Verified in `14d7dced`: `link-plan.schema.json:81` is `"const": "0.3.0"`, `LinkPlanSchemaVersion` and `normalizeLinkPlan` dispatch on `0.3.0`, and `teardown-core.ts:261` still recognizes only `0.2.0`, so a scoped planner plan halts `LINK_PLAN_SCHEMA_UNSUPPORTED` before `removeClientPayload` reads `link_bearing_urls`. The alternative below was correctly not taken; no file outside this leaf's scope was modified.
  - [x] Alternative requiring a scope amendment: keep `0.2.0` and tighten `teardown-core.ts:689` to require `Array.isArray(linkPlan.link_bearing_urls)` and a string `client_payload_signature` before clearing the version gate.
  - [x] Acceptance: add a fixture link-plan carrying the scoped planner shape (`pages` + `placements`, no `link_bearing_urls`) under `.claude/skills/admin-satellite-network-decommission/test/fixtures/` and assert `LINK_PLAN_SCHEMA_UNSUPPORTED`; run that skill's suite plus `bun run test:network-link-plan`.
    - Verified: `test/fixtures/scoped-link-plan.json` plus case `tier1 scoped planner link plan remains fail-closed` — reproduced PASS this pass. The repair also added the missing `test/fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` that `run-fixtures.ts:146` already referenced; that file was absent from the repo, so the addition is required to run this acceptance and is in scope, not overreach.
- [x] A-F2 — the new dispatch guard hard-halts four registered network-mode CLI wrappers. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:328` rejects every id outside `perSiteCheckIds()`, and `runCli` (`:1647`) routes `network-url-slug-jaccard`, `network-dom-structural-pairwise`, `network-content-overlap-pairwise`, and `network-design-system-uniqueness` through `runNamedCheck`. All four now throw `AuditHalt('UNKNOWN_CHECK_ID', ...)`; they returned a passing `CheckResult` before. Each is a documented blocking subroutine at `test-audit-satellite-network/SKILL.md:45-48` and an indexed wrapper in `.claude/docs/reference-index.md`. Plan requirement: D6 constrains only *unknown* ids; these are registered.
  - [x] Replace the `perSiteCheckIds().includes(checkId)` gate with an explicit known-id set covering the four network ids, routing them to their prior behavior or to an explicit `skipped` result naming network-comparison mode.
    - Verified in `14d7dced`: `networkComparisonCheckIds()` at `audit-core.ts:327` routes all four ids to `deferredCheckResult` (`status: 'skipped'`, `details: 'Deferred to network-comparison mode.'`) ahead of the `perSiteCheckIds()` guard, reusing the existing `-deferred` result shape rather than a new one. The pre-change behavior was `genericCheckResult` → `status: 'pass'`; no caller consumes the wrapper's status (`runCli` discards the return, `runPerSite` maps only `perSiteCheckIds()`), so the `pass` → `skipped` change carries no regression.
  - [x] Add `UNKNOWN_CHECK_ID` to the halt table in `.claude/skills/test-audit-satellite-network/kit/quickref.md`. `UNKNOWN_CHECK_ID` is introduced by this change (`git show d6aedbaf:...audit-core.ts` has no occurrence) and is now asserted by a fixture, but it appears in no skill document. Every other halt code this skill can raise has a quickref halt-table row; this new one must too. Narrowed from the original item: the `run-per-site.ts:4` header is no longer required, because every id in `perSiteCheckIds()` clears the guard and the code is unreachable from that runner.
    - Acceptance: `grep -n 'UNKNOWN_CHECK_ID' .claude/skills/test-audit-satellite-network/kit/quickref.md` returns the new row; `bun run hooks:verify` stays green.
    - Verified in the current repair: the quickref row is present in the active worktree and the focused grep passes.
  - [x] Acceptance: extend `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` with a case asserting each of the four network ids returns a result and one genuinely unfamiliar id throws `UNKNOWN_CHECK_ID`; run `bun run test:audit-satellite-network`.
    - Verified: case `named check dispatch preserves network wrappers and rejects unknown ids` at `run-fixtures.ts:658` asserts both arms — reproduced PASS this pass.
- [x] A-F3 — verification gap: no fixture covers `runNamedCheck` dispatch classification. `run-fixtures.ts` calls `runNamedCheck` only at `:1448` and `:1456` for `check-rendered-contrast` and otherwise asserts `readiness.checks.length === 12`; nothing exercises the new reject arm. This is why A-F2 shipped green through all three suites. Plan requirement: P3 Acceptance and `## Acceptance Criteria` line 5.
  - [x] Covered by A-F2's acceptance case; confirm it fails when the guard is reverted.
- [x] A-F4 — verification gap: no fixture crosses the `link-plan.json` format boundary into its third consumer. Risk claim `A7 b-F5` ("Missing cross-stage fixtures could permit schema drift") is realized by A-F1. Plan requirement: D7 and `## Verification` walkthrough list.
  - [x] Covered by A-F1's acceptance fixture.
- [x] A-F5 — grounding gap: `## Grounding Anchors` and `## Doc/Code Tensions` name the planner, weaver, and audit as the consumer set of `04-content/link-plan.json` and omit `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts`, which reads the same path. D1's assertion that "the weaver and audit consume its typed normalized result" is therefore an ungrounded codebase-contract assertion.
  - [x] Add `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` to `## Grounding Anchors` and record the two-producer `0.2.0` collision under `## Doc/Code Tensions`.
    - Content verified correct in the control-root plan and mirrored into the worktree snapshot.
- [x] A-F6 — the entire repair record was written to `issues/worktrees/client-link-scope/issues/open/.../implementation/plan.md`, the inert worktree snapshot, instead of this control-root document, which `check-issue` `## Active Worktree Rule` names as the sole review-artifact home and which `pass-context` hashes as the `phase-plan` artifact. Two consequences. First, composition under `## Review Standard` 6 reads this file, so a repair that is real in code reads as untouched here. Second, the snapshot did not merely add checkoffs: it replaced this subsection's five `AQ-` advisory bullets with one-line resolution notes and deleted the slot A entry from `## Addendum Log`. `merge-issue` auto-commits the dirty worktree, so on merge that rewrite would overwrite this subsection and destroy the advisory evidence and review history that `## Review Standard` 7 requires be preserved. Plan requirement: `check-issue` `## Active Worktree Rule` and `## Review Standard` 7.
  - [x] Port the A-F5 grounding edits into this control-root `plan.md`: add the `teardown-core.ts` anchor line to `## Grounding Anchors` and the shared-`link-plan.json` consumer-collision line to `## Doc/Code Tensions`, matching the worktree snapshot's lines 329 and 340.
  - [x] Reconcile the worktree snapshot to this document so the merge cannot regress it: restore the five verbatim `AQ-` advisory bullets and the slot A `## Addendum Log` line in the snapshot copy, keeping the repair's own log lines.
  - [x] Acceptance: `diff` of the control-root `plan.md` against the worktree snapshot shows no difference inside `## Review Addendum` or `## Addendum Log`, and `## Grounding Anchors` in both names `teardown-core.ts`.
    - Verified in the current repair: the two plan copies share the reconciled review and addendum sections, both grounding-anchor lists name `teardown-core.ts`, and the five advisory items plus slot A history remain present.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SPEED-01 — high — Execution speed — `repetitionAudit` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` rebuilds `new Set(renderedReferences.map(occurrenceKey))` and `new Set(manifestOccurrences.map(occurrenceKey))` inside the `plannedReferences.filter` predicate, so both sets are reconstructed once per planned occurrence against the Tier-1 "hoist loop invariants" rule; hoist each set to a `const` above the filter.
- AQ-COMPLEXITY-01 — medium — Complexity — `manifestPageOccurrences` in `audit-core.ts` measured 14 by counted decision points (two `undefined` guards, the `kind !== 'client'` guard, the three-condition placement-id fallback, three optional-field spreads, two `undefined` returns, and the position ternary) against the advisory threshold of 10, in the 11-15 band that requires written justification; extract the placement-id resolution into its own function.
- AQ-DEADCODE-01 — medium — Dead code — `RenderedClientOccurrence.url` and `.position` in `audit-core.ts` are computed by both `htmlClientOccurrences` and `manifestPageOccurrences` but never read: `repetitionAudit` projects every rendered occurrence to `{placement_id, page_slug}` and reports only `renderedOccurrences.length`. Keep-or-drop decision needed — dropping them, or comparing rendered against planned position here, are both defensible.
- AQ-DRY-01 — low — DRY — `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` re-implements two private helpers of the shared normalizer it imports: `clientLinkForPlacement` duplicates `link-plan-contract.ts:127 copyClientLink`, and `copyPageMetadata` duplicates `link-plan-contract.ts:149 copyPageMetadata` byte-for-byte. Below the jscpd 10-line/100-token clone-family threshold, so `bun run duplication` does not reach it, but D1 exists to prevent exactly this; export the two helpers from the shared library instead.
- AQ-ELEGANCE-01 — low — Elegance — `copyScope` and `pageSetSlugs` in `.claude/workspaces/seo/satellite-network/lib/link-plan-contract.ts` each carry an unreachable `INVALID_PLACEMENT_SCOPE` "unknown scope discriminator" branch against the closed `LinkPlanScope` union, duplicating the same guard twice; drop both and let the union carry the invariant.

Recheck disposition, no effect on merge readiness: the repair voluntarily applied AQ-SPEED-01 (both sets hoisted to `audit-core.ts:931-932`), AQ-COMPLEXITY-01 (`resolveManifestPlacementId` extracted), and AQ-DEADCODE-01 (`RenderedClientOccurrence` dropped) without an operator promotion; all three re-measure clean. AQ-DRY-01 and AQ-ELEGANCE-01 remain open and remain advisory. AQ-DEADCODE-01's removal also dropped the `url === undefined` filter in `manifestPageOccurrences`, so a manifest link carrying a `placement_id` absent from the plan is now retained rather than silently discarded; that is the fail-closed direction for an audit and the surviving occurrence is reported as an unexpected placement, but no fixture pins the behavior — residual risk, not a finding. A-F2 and A-F6 are resolved by the current repair.

Recheck disposition, this pass: the B-F1 delta changed only issue-artifact prose, so it presents no assessed code or document surface under `## Applicability` and no threshold was exceeded. The five `AQ-` items above are unchanged; AQ-DRY-01 and AQ-ELEGANCE-01 remain open and advisory.

Blocked-ledger debt re-verification (inspector 1): the `house-rule-debt` release of block `5bf926cd` — `test:satellite-network-decommission` red because `test/fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` was absent from the base repository, recorded at `issues/continuity/debt.yaml:48` — is paid inside this diff. The mock is authored here (`d6aedbaf..HEAD` adds 36 lines at that path) and V-12 exits 0 fresh against `b4c37b33`, so the debt row closes on this leaf's merge rather than recurring. No cost carried to merge.

Residual risk carried to merge, none of it this leaf's scope to fix:

- The maintainer quality gate cannot see this issue's diff. `maintainerAnalyzedScopes` (`issues/.scripts/quality/maintainer-gate.ts:126`) keys on `config.scripts_dir` plus `quality.analyzed_scopes`, and `issues/config.yaml` declares no `analyzed_scopes`, so the analyzed surface is `issues/.scripts` alone. Reproduced: `bun run quality:maintainer:diff` prints `diff gate: no gate-relevant changes` and lists all 25 changed files as ignored, and `bun run quality:maintainer` adopts a memoized certificate because its inputs are unchanged. The change is covered instead by R-01 through R-07, the four fixture suites and `hooks:verify`, which do exercise it. Fixing the gate scope belongs in `issues/config.yaml`, outside this leaf.
- `runScope` (`issues/.scripts/verification/verification-runner.ts:169`) elevates a caller-declared tier to `full` when the command contains the full gate but never demotes a caller-declared `full` on a command that does not, and `verification-codec.ts:266` validates only the full-tier/`R-00` pairing, not the command. That is how V-14 became a full-gate certificate. V-08 now precedes it, so the gate resolves correctly and V-14 is inert; the runner gap itself is outside this leaf.

### Quality Self-Check

The current repair revision reconciles the scoped schema version and audit dispatch wording in the control-root and worktree implementation-plan records. It does not change implementation behavior. The focused quickref check, the affected audit fixture, `hooks:verify`, and the diff-scoped maintainer check are recorded for this revision before completion. The five advisory items above remain preserved as evidence; AQ-SPEED-01, AQ-COMPLEXITY-01, and AQ-DEADCODE-01 were already re-measured clean, while AQ-DRY-01 and AQ-ELEGANCE-01 remain advisory and unpromoted.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-25
- Merge readiness: merge-ready
- Summary: Delta-scoped verification confirmed A-F1 through A-F6 and B-F1 against the live contract surfaces. Both plan copies now use `0.3.0`, describe deferred registered network-comparison IDs and `UNKNOWN_CHECK_ID` for unknown IDs, and preserve the historical findings, advisory items, and review log. No findings or overreach. Reproduced `bun run test:audit-satellite-network` and `bun run test:satellite-network-decommission`; both exited 0.

#### Fix Checklist

- [x] B-F1 — Medium — The current contract text in both implementation-plan copies was stale: `Scope` line 18 and D2 line 46 required scoped schema `0.2.0`, while the repaired planner and normalizer require `0.3.0`; `Doc/Code Tensions` line 339 said `audit-core.ts` generically passed unknown IDs, while D6 now rejects them. Plan requirements D2, D6, and Review Standard 7 required the durable contract to match the implementation.
  - [x] Update the control-root plan's current-contract lines to `0.3.0` and to state that registered network-comparison IDs are explicitly deferred while unknown IDs raise `UNKNOWN_CHECK_ID`; mirror the same edits into the active worktree snapshot without rewriting the historical A-F1/A-F2 finding text. Acceptance: the two plan copies have identical hashes, lines 18/46/339 match the live schema, normalizer, and dispatch behavior, and `bun run test:audit-satellite-network` plus `bun run test:satellite-network-decommission` remain green.
    - [x] Verified: both implementation-plan copies have identical hashes; Scope and D2 use `0.3.0`, the tension records deferred registered network-comparison IDs and `UNKNOWN_CHECK_ID` for unrecognized IDs, and both acceptance suites pass.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No additional advisory item was raised for this delta. The five AQ items and the two recorded residual risks remain preserved under slot A's addendum.

## Addendum Log

- 2026-08-25: review slot B, delta-scoped recheck (inspector 2, bounded-delta-verifier child) over the plan-only B-F1 reconciliation on `f64426c1`. No findings; 0 required items open across both reviewer subsections; merge-ready, awaiting lifecycle verdict. Reproduced `bun run test:audit-satellite-network` and `bun run test:satellite-network-decommission`, both exit 0. 0 new advisory items, 5 preserved.
- 2026-08-25: review slot A, delta-scoped recheck (inspector 1, in-pane; no `subagent_spawn` capability, no ledger row) over the B-F1 plan-reconciliation delta on `f64426c1` / `b4c37b33`. No findings; 0 required items open across both reviewer subsections; merge-ready, awaiting the peer verdict. 0 new advisory items, 5 preserved, highest advisory severity high. Nothing reproduced — every certificate is fresh against `b4c37b33` and the delta is issue-artifact prose only; R-00 reused on V-08. Blocked-ledger debt `5bf926cd` re-verified as paid inside this diff. Measurement gaps: none.
- 2026-08-25: review slot A, delta-scoped recheck (inspector 1, in-pane; no `subagent_spawn` capability, no ledger row) over the uncommitted repair delta on `14d7dced`. All six A-F items verified closed; 0 required items open; merge-ready, awaiting the peer verdict. 5 advisory items unchanged, highest advisory severity high. Reproduced `bun run quality:maintainer` as V-08 and `bun run hooks:verify` as V-07 after finding the recorded R-00 certificate was the diff-scoped command declared full-tier and the R-07 certificate covered only `.claude/hooks`; reused R-01 through R-06. Measurement gaps: the maintainer gate's analyzed scope excludes every file this issue changed, recorded as residual risk.
- 2026-08-25: review slot A, delta-scoped recheck (inspector 1, in-pane; no `subagent_spawn` capability, no ledger row) over repair commit `14d7dced`. A-F1 and A-F3 through A-F5 verified resolved; A-F2 resolved except its quickref halt-table row; new A-F6 opened for the repair record landing in the worktree snapshot instead of the control root. 2 required items open, 5 advisory items, highest advisory severity high; 3 advisory items voluntarily applied by the repair. Reused R-00 through R-07 on V-08; reproduced all four fixture suites, `hooks:verify`, and `quality:maintainer:diff`. Measurement gaps: none.
- 2026-08-25: review slot A, broad first check (inspector 1, in-pane; no `subagent_spawn` capability, no ledger row). 5 required items, 5 advisory items, highest advisory severity high. Reused R-00 through R-07 on V-08; reproduced the three fixture suites, `hooks:verify`, and `quality:maintainer:diff`. Measurement gaps: none — `quality:maintainer` reports cover duplication, architecture, and dead code; complexity, nesting, size, and speed were hand-swept over the changed surface.
- 2026-08-24: implementation synthesis resolved `implementation-manifest-scope` in favor of the narrow additive placement migration from `a-C4`/`b-C4`; no unrelated manifest fields or owner were invented.
- 2026-08-24: implementation synthesis resolved the normalizer-location fork in favor of the shared satellite-network library from `a-C1`/`b-C1`.
- 2026-08-24: implementation synthesis resolved the repetition fork from `a-C5`/`b-C5` as exact finite scope comparison with no numeric threshold.
- 2026-08-24: implementation synthesis preserved the existing fixture surfaces and adopted the missing package commands from `a-C6`/`b-C6`.
- 2026-08-24: bounded-judgment synthesis completed in-pane because no child-spawn tool was available; no consultant artifact was edited.
- 2026-08-25: bounded QA F1 was resolved by routing legacy dispatch through the shared normalizer and adding duplicate-row fixture coverage.
- 2026-08-25: bounded QA F2-F4 were resolved by applying exact out-of-scope detection to legacy audits, moving legacy row normalization into the shared contract, and updating the stale check-count and cardinality references.
- 2026-08-25: bounded full-scope QA `sa-21` passed with no findings after QA-01 through QA-03 were resolved.
- 2026-08-25: repair applied A-F2 through A-F5 and the promoted quality follow-up items; A-F1 acceptance is blocked by the pre-existing missing decommission peer mock, recorded as V-12.
- 2026-08-25: repair added the Cloudflare Workers peer mock, passed the decommission acceptance as V-12, and passed the final maintainer gate as V-08.
- 2026-08-25: repair closed A-F2 with the `UNKNOWN_CHECK_ID` quick-reference row and reconciled the control-root and worktree plan records for A-F6.
- 2026-08-25: repair closed B-F1 by reconciling the current `0.3.0` scoped-contract and explicit audit-dispatch wording in both implementation-plan copies; focused audit and decommission acceptance suites passed.
