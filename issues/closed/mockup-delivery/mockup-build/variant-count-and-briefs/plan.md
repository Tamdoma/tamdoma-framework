# Plan: variant-count-and-briefs

## Acceptance criteria

1. One-design blueprint walk: `inputs.variant_count: 1` plus one `supplied_briefs` file produces one variant through variant-planner → design-variant-batch → variant-finalize → test-verify mockup-content → rendered-variants, with staged assets and a real review; the recorded worker unit spec contains the supplied brief verbatim.
2. Refusal before writes: handoffs with `variant_count: 0`, an unreadable supplied brief, an empty supplied brief, or `supplied_briefs.length > variant_count` fail `validateHandoffSchema` naming the reason; a handoff with no `variant_count` validates supplied briefs against the default 3 and the written plan records `count_source: default` (distinct from `explicit`).
3. A supplied brief lands verbatim in its unit spec with provenance, is exempt from the Step 9 structural-repeat rewrite, and a conflict between it and the plan's `hard_requirements` is reported in the assignments file and prep log.
4. A direct design request produces a mini-blueprint walk of the same five phases where every phase handoff carries `mode: blueprint` plus a real, existing blueprint name; no handoff runs with a null blueprint (the blueprint-bound surfaces `batch-lane.ts`, `rendered-variant-review.md`, `gate-repairs.ts` all complete).
5. A targeted edit on an existing mockup runs with no reference input (recorded run); a handoff naming a missing `mockup_path` is refused by the validator before the skill runs.
6. The targeted-edit contract states the post-edit obligations: refresh `selected_artifact_hash` via `select-mockup.ts` when the edited artifact is selected, rerun content coverage (and rendered review unless the refine-round exemption applies).
7. `variant-planner.md` and `admin-design-mini-blueprint/SKILL.md` examples contain no `subroutines` or `outputs.deliverable_path` fields and follow the explicit-route contract (`route`, `outputs.deliverable_dir`/`log_path`).

## Decisions

- **D1 — Manifest-level validation, stated once.** `variant_count` and `supplied_briefs` declare their rules in the `prep/variant-planner` subroutine manifest (`variant-planner.md` frontmatter); `validate-handoff-schema.ts` enforces them generically. Planner doc references the rules, never restates a second enforcement surface. New `ManifestEntry` fields: `minimum` (integer bound), `nonempty` (file must exist and be non-zero), `default` (documentation + bound resolution only — no write-back into inputs, keeping explicit-vs-default visible), `max_items_from` (array length bounded by another integer input, resolved through its `default` when absent). This covers all four refusals in criterion 2 with no handoff-field hardcoding.
- **D2 — No resolver changes.** `handoff-resolver.ts` already merges blueprint phase `inputs` (draft at :725 via `effectivePhaseInputs`) and operator overlays into `handoff.inputs`; the new optional keys flow through untouched. The validator runs on the final merged handoff at the Skill boundary, before the planner writes anything. Design's cite of the resolver is a read-only reference.
- **D3 — Plan contract extension.** `_variant-assignments.yaml` gains `meta.count_source: explicit|default` and per-variant `provenance: generated|supplied` plus `supplied_source: {path, sha256}` on supplied entries. `verify-variant-plan.ts` enforces: `meta.total_variants` equals `variants.length` and `manifest.units.length`, `count_source` is a valid enum, and every `supplied` variant's `brief_path` content contains `supplied_source.path`'s bytes verbatim (byte-prefix match on the brief file's leading block, provenance header excluded) with a recorded sha256 matching the supplied file.
- **D4 — Conflict reporting is data, not a halt.** A supplied brief contradicting a `hard_requirements[]` entry is recorded in `conflicts[]` (variant id, requirement id, description) in `_variant-assignments.yaml` and the prep log; the planner still writes the plan so the operator sees the report.
- **D5 — Mini-blueprint identity via real blueprint names.** Direct-mode handoffs with `blueprint:` + `route:` are already legal (`resolveHandoffPhaseContext` skips phase-name checks when no workspace resolves a blueprint; `handoff-blueprint-mismatch` fires only when the field disagrees with an active resolution). The mini-blueprint guidance gains a design-walk recipe: every phase handoff carries `mode: blueprint`, `blueprint: <real blueprint name>` (e.g. `website/local-business-website`), and `route:` per the phase map. No validator change; the null-blueprint refusals in `batch-lane.ts`, `rendered-variant-review.md`, `gate-repairs.ts` are the enforcement and the recorded walk is the proof.
- **D6 — Reference relaxation.** `targeted/apply-change` `one_of` becomes `at_most_one` over `[reference_site_path, reference_url]`; the wrapper doc and shared skeleton carry the "required only when the change depends on it" rule. `mockup_path` stays `type: path` required — a missing target is refused at validation (`validatePathInput`), preserving the repair-failure outcome with no new code.
- **D7 — Post-edit refresh is a documented orchestrator obligation, not new machinery.** `select-mockup.ts select` already re-hashes and appends `selection_log`; `check-review-evidence`/`check-refine-freshness` already void stale evidence so review/coverage rerun on hash change. This leaf writes the contract into the apply-change docs; no new script.
- **D8 — Recorded runs.** Three `run-*-proof.ts` scripts under `.claude/workflow/scripts/` using `launchSkillSession` (`skipPermissions: false`, trusted consumer `.temp/proof-34b/consumer`, model `claude-sonnet-5-5`), each paired with a `check-*-proof.ts` that replays committed evidence; `hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`) drives the checkers through a `*-proof.test.ts` each — the apply-change-proof pattern verbatim.

## Read-first paths

- `.claude/hooks/validation/validate-handoff-schema.ts` — `manifestInputsToValidate` (~:776), `validateIntegerInput` (~:829), `validateArrayInput`/`validateArrayPathItem`/`validatePathInput` (~:801-869), manifest-entry parse `parseManifestEntry` (~:420-450), removed-fields block (:1275-1286), `resolveBlueprintPhase` (:211-250).
- `.claude/hooks/types/contracts.ts` — `ManifestEntry`, `MANIFEST_INPUT_TYPES`, `MANIFEST_PATH_CLASSES` (:1-30).
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` — frontmatter `inputs`, Steps 1, 8, 9, 11, Prep Handoff Contract (~:336-375).
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` + `test/variant-plan-fixtures/`.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — Phase Plan Shape (:108-140), Output Convention (:144-146).
- `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md` + `.claude/skills/_shared/subroutines/targeted/apply-change.md`.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — handoff construction rules the recipe must match.
- `.claude/workflow/scripts/lib/session-trace.ts`, `lib/context-acceptance-consumer.ts`, `run-apply-change-proof.ts`, `check-apply-change-proof.ts`, `.claude/hooks/tests/apply-change-proof.test.ts` — recording pattern.
- `.claude/workflow/scripts/select-mockup.ts`, `.claude/skills/_shared/scripts/active-set.ts` — selection writer/reader (read-only).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — reads `hard_requirements`/`section_ids` from the same plan (unchanged).
- `.claude/workspaces/website/blueprints/local-business-website.md:67-90` — phase names/routes the walk reuses.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`, `manifest-enforcement.test.ts` — test placement.

## Interfaces

```yaml
# prep/variant-planner manifest additions (optional:)
- key: variant_count
  type: integer
  minimum: 1
  default: 3
  description: "Designs to build; absent resolves to the default 3, recorded as count_source: default"
- key: supplied_briefs
  type: array
  items_type: path
  nonempty: true
  max_items_from: variant_count
  description: "Operator-supplied brief files; each becomes one verbatim unit spec"
```

```yaml
# _variant-assignments.yaml additions
meta:
  count_source: explicit | default   # required
variants:
  - id: variant-NN
    provenance: generated | supplied # required
    supplied_source:                  # required iff provenance: supplied
      path: <repo-relative supplied brief>
      sha256: <hex>
conflicts:                            # omit when empty
  - variant: variant-NN
    requirement: req-N
    note: <conflict description>
```

```text
# mini-blueprint design-walk phase map (guidance, not code)
variant-planner      -> skill design-create-mockup,       route variant-planner
variant-batch        -> skill design-variant-batch,       (batch expansion per parallel.md)
variant-finalize     -> skill design-create-mockup,       route variant-finalize
content-verify       -> skill test-verify,                route mockup-content
rendered-review      -> skill test-audit-design-impeccable, route rendered-variants
# every handoff: mode: blueprint, blueprint: <existing blueprint name>
```

## Units and waves

### Wave 1

- **U1 · Manifest validation extensions**
  - Owns: `.claude/hooks/types/contracts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` (new case block) or a new `validate-handoff-schema-variant-inputs.test.ts`.
  - Work: add `minimum`, `nonempty`, `default`, `max_items_from` to `ManifestEntry` + manifest parser; extend `validateIntegerInput` (minimum), `validatePathInput`/`validateArrayPathItem` (nonempty → exists + `statSync().size > 0`); include array entries with `items_type` or `max_items_from` and integer entries with `minimum`/`default` in `manifestInputsToValidate`; add the cross-input pass resolving `max_items_from` through the bound key's `default`. New refusal messages must name the input and reason. Verified_inputs: `supplied_briefs` (type path items) already triggers `requiresVerification` — confirm enforcement applies to optional entries when present.
  - Tests: each criterion-2 refusal (0, unreadable, empty, oversupplied vs explicit count, oversupplied vs default 3), pass cases (count 1 + 1 brief, absent count + ≤3 briefs, explicit 3 + 3 briefs), and non-interference (other skills' arrays/integers unchanged).
  - Prerequisite: none.

### Wave 2

- **U2 · Planner contract** — owns `variant-planner.md` (manifest `optional:` entries, Step 1 input extraction, Step 8 supplied-spec block, Step 9 exemption, Step 11 assignments shape, handoff example → `route`-based explicit contract, validation checklist, Outputs table), `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts`, `test/variant-plan-fixtures/` (new: `fail-count-source-missing`, `fail-total-mismatch`, `pass-supplied-brief`, `fail-supplied-hash-mismatch`, `fail-supplied-not-verbatim`), `design-create-mockup/SKILL.md` catalog row key-inputs for `prep/variant-planner` if it lists inputs. Dep: U1.
- **U3 · Mini-blueprint guidance** — owns `admin-design-mini-blueprint/SKILL.md` (design-request recipe with the phase map + blueprint identity rule; fix Output Convention to `log_path`/`deliverable_dir` contract; verify `deliverable_paths` usage in the example stays valid). Dep: none.
- **U4 · Targeted edit contract** — owns `design-create-mockup/subroutines/targeted/apply-change.md` (`one_of` → `at_most_one`), `.claude/skills/_shared/subroutines/targeted/apply-change.md` (reference rule + post-edit obligations), `design-create-mockup/SKILL.md` (Final Verification / Operator Overrides line for refresh + coverage rerun; `one_of` at skill level already `at_most_one` — verify no change needed there). Dep: none.

### Wave 3

- **U5 · Recorded proofs** — owns `run-variant-walk-proof.ts` (criterion 1+3: blueprint walk, `variant_count: 1` + one supplied brief; consumer `.temp/proof-34b/consumer`), `run-mini-blueprint-walk.ts` (criterion 4: full five-phase walk, no `variant_count` → default recorded), `run-targeted-no-reference.ts` (criterion 5), plus `check-*.ts` pair each and `.claude/hooks/tests/*-proof.test.ts` drivers. Shared test resource: the trusted consumer dir (serialized via its `.flock`; scripts run sequentially, never concurrently). Deps: U1, U2, U3, U4.

## Done-criteria → proof map

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 2 (refusals, default distinct) | `bun test --isolate ./.claude/hooks/tests` (schema cases) | inputs accepted that must refuse; bound uses wrong count | seconds | validator/manifest change |
| 2/3 (plan shape, verbatim, count_source) | `bun run test:variant-plan` (`verify-variant-plan.ts --self-test` + mockup test dir) | written plans missing provenance/count fields | seconds | planner doc or verifier change |
| 1, 3 (recorded walk) | `bun test --isolate ./.claude/hooks/tests/variant-walk-proof.test.ts` → `check-variant-walk-proof.ts` | recording missing brief verbatim, wrong count, missing review evidence | minutes (record: hours) | planner/instructions change → re-record |
| 4 (mini-blueprint) | `bun test --isolate ./.claude/hooks/tests/mini-blueprint-walk.test.ts` → checker | null blueprint, missing phase, wrong route | minutes (record: hours) | guidance or handoff contract change → re-record |
| 5 (targeted no-reference; missing-target refusal) | `bun test --isolate ./.claude/hooks/tests/targeted-no-reference.test.ts` → checker; missing-target case is a schema test in U1's file | silent reference requirement; skill reached on missing path | minutes (record) / seconds (schema) | apply-change contract change |
| 6 (refresh contract) | `bun run hooks:selftest` selection tests (existing `selection-fields`/`selection-import` still green) + doc gate grep in U4 | refresh requirement silently dropped; selection writer broken | seconds | select-mockup or apply-change doc change |
| 7 (contract-correct docs) | `bun run hooks:selftest` + `bun run contracts:verify` + grep `-n "deliverable_path\|subroutines"` over the two doc sites (checker asserts absence) | removed fields reintroduced in examples | seconds | either doc change |
| All | `bun run hooks:parity && bun run contracts:verify` (configured `checks.test`) | enforcement parity drift, contract drift | minutes | every change |

Restart boundaries (slow runs): each `run-*-proof.ts` is one restart boundary — record → commit evidence → checker replays. Recording scripts exit non-zero on a failed session without partial evidence commits.

## Docs affected

- `variant-planner.md`, `admin-design-mini-blueprint/SKILL.md`, `targeted/apply-change.md` ×2, `design-create-mockup/SKILL.md` — all owned, listed per unit.
- No other agent or human doc is affected: `handoff-schema.md` already documents the explicit-route contract this leaf conforms docs to.

## Known limitation

`max_items_from` bounds `supplied_briefs` against the integer input's declared `default` when absent; a blueprint phase could theoretically bypass by not declaring defaults — mitigated because the bound resolves on the planner manifest itself, the only consumer. The default-3 floor for the count itself lives in the manifest `default`, documented, not enforced as a write-back.

## Implementation notes (2026-10-08, slot A pass 1)

- Blueprint identity is canonical, not textual (refines D5/D8). The
  `handoff-blueprint-mismatch` rule resolves handoff and state values to the
  blueprint file before comparing, so bare names, qualified names, and the
  repo path batch-lane copies from the plan manifest all pass for the same
  blueprint. Planner-written path-form manifests otherwise make batch
  dispatch unvalidatable and criterion 1 unrecordable. Genuinely different
  or unresolvable values still refuse; no locked decision changed.
- Worker pins must match a batch-slot-pool group (refines D8). The proof
  runner pins skill effort from the pool group of the pinned model;
  a model-only pin yields a combo the pretool refuses on batch handoffs.
- Recordings run against dedicated `.temp/proof-34b/consumer-variant-count`
  (refines D8). Sibling lanes rebuild the shared consumer without the flock
  and wiped three walk recordings mid-run; the dedicated path keeps the
  same trust mechanism with no contention. One-time operator trust first.

## Implementation notes (2026-10-08, slot A pass 3)

- Supplied specs end with a Hard requirements appendix carrying each
  assigned requirement's verbatim text (refines D3). Build workers are
  isolated to their brief plus tokens/content and never see the
  assignments file, so verbatim-only supplied specs starved them of
  requirement text; two recorded reviews failed P1 on the dropped CTA
  before this. The supplied bytes stay an intact leading block, so the
  verbatim proof is unchanged. No locked decision changed.
- The proof seeds a brand logo and the checker requires at least one
  staged asset (criterion 1 "with staged assets" proof).
- Batch handoffs carry the qualified blueprint name normalized from the
  manifest path at emit (refines D5): phase resolution only understands
  names, so path-form handoffs were refused at every batch dispatch.
- The spec-path allowlist admits `unit-specs/_variant-assignments.yaml`
  and markdown unit specs (both scopes): Write-tool planners were
  blocked while Bash-heredoc planners masked the gap.
- Dispatch sessions read prior walk logs first (pending-log rule); the
  trace collector skips receipt-less pretools after a posttool grace and
  pairs fallback dispatches strictly. Both keep block-then-retry sessions
  from hanging or corrupting evidence.

## Implementation notes (check.fix, slot A — B F3/F2 handoff)

- A fourth proof case, `conflict`, records a real prep-only planner run on
  a supplied brief contradicting a hard requirement (refines D8/B F3).
  The checker asserts the plan still writes (explicit count, supplied
  provenance/sha/verbatim) and the contradiction is reported in both
  `conflicts[]` and the prep log; stripped/scrubbed evidence replays red.
- Targeted evidence re-records at current instructions whenever targeted
  instructions move (design re-record rule, applied to B's F2 doc move).
