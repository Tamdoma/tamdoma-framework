# Plan: prep-assignments-obligation

Brief `done-criteria` 1-3 are proven by cases added to `.claude/hooks/tests/deliverable-verification.test.ts`, all failing on the base for the intended reason and passing after one frontmatter edit per subroutine file. Debate is off (`debate: no`); this synthesis uses the brief and locked design directly. The brief's route-name wording ("write-content prep route") maps to the skill's `prep` route, whose entries `prep/extract-unit-specs` + `prep/init-manifest` are also the `default` route entries.

## Decisions

- **D1.** `extract-unit-specs.md` loses its whole `outputs_written:` block (its only entry is the candidate). `collectRouteObligations` treats an absent key as `absent` and skips it, so no obligation replaces it there; the `outputs:` block, Step 8.5 text and Rewrite Mode text stay verbatim.
- **D2.** `init-manifest.md` gains `outputs_written:` with exactly one entry, `path: "[spec_path]/_batch-assignments.yaml"`, description naming it the published batch assignments renamed from the candidate after fit in a full prep and left untouched in rewrite mode. No `ownership` key (matches the removed entry and keeps `matchSubroutineOwnership` consumers unchanged). `[spec_path]` is init-manifest's own required input key, so `substituteTemplateSegments` resolves it from `handoff.inputs`.
- **D3.** Proof lives in `.claude/hooks/tests/deliverable-verification.test.ts` beside the existing `routeHandoff` pattern, using the real `write-content` skill's `prep` route declarations and `setTestSpecRoot` so `.spec/...` paths resolve under the test spec root. `routeHandoff`'s `inputs` parameter widens from `Record<string, string>` to `Record<string, unknown>` so criterion 1 carries `rewrite_unit_ids` as an array, the type `extract-unit-specs.md` declares.
- **D4.** Each proof handoff carries `spec_output_path` and `spec_path` naming the same spec dir (`.spec/writing/context/prep-obligation/unit-specs`), mirroring recorded prep handoffs, so a base failure names the candidate path rather than an unresolved template.
- **D5.** (answers the design's open question) An unresolved `spec_path` fails the same way an unresolved `spec_output_path` did: `substituteTemplateSegments` leaves `[spec_path]` in place, `collectRouteObligations` records an `unknown` (which fails the run) instead of a failed obligation, and `validateSubroutineOutputParity` emits `subroutine-output-placeholder-unresolved` before its parity filter. The `.spec`-context parity exclusion applies post-substitution and is unchanged. Confirmed by reading `substituteTemplateSegments`, `collectRouteObligations` and `validateSubroutineOutputParity`; no behavioral change, no extra test needed beyond criterion tests exercising resolved values.
- **D6.** No change to `deliverable-verification.ts`, `validate-spec-path.ts`, `validate-write-lane-reachability.ts` or `contracts-verify.ts`: `batch-assignment-staging.test.ts` already allows the canonical file under `unit-specs/` for all categories; both old and new declarations are placeholder-rooted so the probe set is unchanged; `validateSubroutineOutputsWrittenShape` requires only path + description.

## Read-first

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (frontmatter `outputs_written` block, lines ~44-46)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` (frontmatter, add block after `outputs:`)
- `.claude/hooks/tests/deliverable-verification.test.ts` (new cases committed at fb6a38bc8)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (`collectRouteObligations`, `obligationSatisfied` — unchanged)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`substituteTemplateSegments`, `loadSubroutineOutputsWrittenResult`, `resolveRouteEntries` — unchanged)
- `.claude/hooks/validation/validate-spec-path.ts` (unit-specs assignment patterns, family `context` — unchanged)
- `.claude/hooks/tests/batch-assignment-staging.test.ts` (write-permission precedent — unchanged)

## Needed interfaces

None new. Consumers reused as is: `collectObligations`/`obligationSatisfied` (deliverable-verification), `matchSubroutineOwnership` (shared-promotion), `validateSubroutineOutputParity` (validate-handoff-schema), `collectSubroutineProbes` (validate-write-lane-reachability), `validateSubroutineOutputsWrittenShape` (contracts-verify), `validateSpecPath`/`decideSpecPath` (write permission for the published file).

## File/criterion checklist

### Wave 1 — serial-solo (single unit; implement-issue's serial-solo rule applies)

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: delete the `outputs_written:` frontmatter block (3 lines). No other edit.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`: add `outputs_written:` block after the `outputs:` frontmatter section:

  ```yaml
  outputs_written:
    - path: "[spec_path]/_batch-assignments.yaml"
      description: "Published batch assignments, renamed from _batch-assignments.candidate.yaml after the batch-lane fit check passes in a full prep and left untouched in rewrite mode"
  ```
- `.claude/hooks/tests/deliverable-verification.test.ts`: already committed (fb6a38bc8); no further test work.

## Done-criteria → observation

Each proof is `runDeliverableVerification` over a `routeHandoff('write-content', 'prep', …)` with the real route declarations — the same boundary the failing production path uses (posttool skill completion → `runDeliverableVerification` → `collectRouteObligations`). Failure observed: a correct prep end state (published file, no candidate) fails `VERIFICATION_FAILED` naming the candidate.

| # | Criterion | Test (file: `deliverable-verification.test.ts`) | Proof command | State before → after | Size | Rerun trigger |
|---|-----------|--------------------------------------------------|---------------|----------------------|------|---------------|
| 1 | Rewrite handoff, published file, no candidate → pass, no failed obligation naming the candidate | `prep rewrite handoff passes over the published batch assignments without a candidate` | `bun test ./.claude/hooks/tests/deliverable-verification.test.ts -t 'prep rewrite'` | Base: fails, `failed` contains `…/_batch-assignments.candidate.yaml` → After: `passed: true` | seconds | Any change to `outputs_written` in `prep/extract-unit-specs.md`, `prep/init-manifest.md`, or obligation resolution in `deliverable-verification.ts`/`subroutine-registry.ts` |
| 2 | Full handoff, published file, no candidate → pass | `prep full handoff passes over the published batch assignments without a candidate` | `bun test ./.claude/hooks/tests/deliverable-verification.test.ts -t 'prep full'` | Base: fails naming the candidate → After: `passed: true` | seconds | Same as #1 |
| 3 | Spec dir holding only the candidate → fail naming `_batch-assignments.yaml` | `a staged candidate alone does not satisfy the published assignments obligation` | `bun test ./.claude/hooks/tests/deliverable-verification.test.ts -t 'staged candidate'` | Base: `passed: true` (the old declaration considered the candidate sufficient) → After: `passed: false`, `failed` contains `…/_batch-assignments.yaml` | seconds | Same as #1 |

One command also observes all three: `bun test ./.claude/hooks/tests/deliverable-verification.test.ts`.

### Red evidence (recorded at plan.synthesis, base tree)

- `check criterion-tests-red` (`bun test … -t 'batch assignments'`): exit 1. Criterion 1: `expect(result.failed.map(…)).not.toContainEqual(StringContaining "_batch-assignments.candidate.yaml")` failed — verifier reported `Obligation not found (route prep entry prep/extract-unit-specs): .spec/writing/context/prep-obligation/unit-specs/_batch-assignments.candidate.yaml`. Criterion 2: `passed` false for the same cause. Log: `implementation/check-criterion-tests-red-1792577131300-281141.log`.
- `check criterion-3-red` (`bun test … -t 'staged candidate'`): exit 1. `Deliverable verification passed (4 checks)` — the candidate alone satisfied the only declared obligation; `passed` expected false. Log: `implementation/check-criterion-3-red-1792577138198-291304.log`.

## Implementation notes

- 2026-10-21 (check.fix after red merge, `verify` run 9d72dcaa): admission `validateSubroutineOutputParity` substitutes every route entry's `outputs_written` against the handoff, which on the write-content prep route carries `spec_output_path` (first-entry contract, `thin-admission.test.ts`) and never guarantees `spec_path`. D2 is refined: `init-manifest` keeps the declaration (binding 1a preserved — the publisher declares it), but the template is `[spec_output_path]/_batch-assignments.yaml`, the required key guaranteed by the admission contract and resolved at completion as the same directory `spec_path` names. The candidate-only criterion's failure path still substitutes to the spec dir the tests carry.

## Affected docs

- Agent docs: none beyond the two subroutine files already listed (no doc outside them states the prep route's `outputs_written` entries; `validation.md` describes the parity rule generically, not the file list).
- Human docs: none — `docs/reference-index.md` and `.claude/docs/` carry no reference to the candidate-vs-published declaration.

## Verification

1. `akrogon run-check --name 'criterion-tests' -- bun test ./.claude/hooks/tests/deliverable-verification.test.ts` — all new cases green, no regressions in the file.
2. `checks.cheap` as configured (`akrogon run-check --name 'cheap' -- sh -c …`) — frontmatter shape and scans stay green; `contracts:verify` in it exercises `validateSubroutineOutputsWrittenShape`.
3. `git status` clean; the product commit touches only the two subroutine files.
