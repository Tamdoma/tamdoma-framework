# Plan: resolver-missing-outputs

Direct synthesis. Debate off. Design wins on conflict.

## Read-first

- `.claude/hooks/AREA.md` — hook commands and test sandbox rules
- `.claude/workflow/AREA.md` — orchestrator contract layout
- `.claude/hooks/validation/validate-handoff-schema.ts:1266-1310` — `validateBatchOutputs` + `validateHandoffOutputs` (current messages)
- `.claude/hooks/infrastructure/handoff-resolver.ts:601-631,861-928` — `createDraftHandoff`, `resolverReport`, `draft` insertion point
- `.claude/hooks/types/contracts.ts:155-210` — `ResolverSource`, `ResolverField`, `OrchestratorNextStep`
- `.claude/workflow/orchestrator/invoke-contract.md:89-103` — Step 5 output rules (already states this leaf's rule)
- `.claude/workflow/orchestrator/handoff-schema.md:228-235` — Outputs section (already states log/batch rule)
- `.claude/workflow/orchestrator/handoff-drafting.md` — note location; `input-resolution.md:195-215` — stale example
- `.claude/hooks/tests/handoff-resolver.test.ts:1-120` — helpers (`draftWithOutputPath`, `existsFromSet`)
- `learnings/LESSONS.md` — 2026-09-26 surgical checksum; 2026-09-13 `bun test ./` prefix; 2026-09-13 checksums last write

## Decisions

D1: Export `getRequiredOutputKeys` from `.claude/hooks/validation/validate-handoff-schema.ts`. Signature `(handoff: Pick<HandoffObject, 'skill' | 'work'>) => Array<'outputs.log_path' | 'outputs.deliverable_dir'>`. Ordered `[log_path, deliverable_dir]`. Logic: always include `outputs.log_path`; include `outputs.deliverable_dir` when `getSkillByName(skill)?.outputType !== 'log'` (unknown or missing skill counts as non-log, matching current `?.outputType === 'log'` check) OR `work.items` is a non-empty array.

D2: Absent means falsy, matching the validator's `!h.outputs?.key` check. `undefined`, missing `outputs`, and `""` count as missing. Whitespace-only counts as present. The resolver must not use its input `hasValue` trim check for outputs.

D3: `validateHandoffOutputs` calls `getRequiredOutputKeys` but keeps every current message. Mapping: required `log_path` + falsy value pushes `Missing outputs.log_path (required for log enforcement)`; required `deliverable_dir` + falsy value + non-log skill pushes `Missing outputs.deliverable_dir (required unless the skill output-type is log)`; `validateBatchOutputs` stays called unchanged for the batch message plus `parallel_max` checks. Artifact + batch + missing therefore still emits two deliverable errors, exactly as today.

D4: Resolver inserts one block in `draft()` after `applyRemainingOverlayInputs` and the `outputOverlayError` throw, before `resolverReport`. It computes `getRequiredOutputKeys(draftHandoff)`, checks each key with the D2 falsy predicate on `draftHandoff.outputs`, and appends to `missingFields`/`nextSteps`. Inputs-first order is kept so existing `[0]` assertions on input fields and steps do not shift.

D5: One `missing_fields` entry per absent key: `{ key, status: 'MISSING', source: 'handoff_contract', verification_required: false }` with dotted `key`. No `value`, `reason`, `candidates`, or `producer_skill`. No `verification_actions` entry for outputs.

D6: One `orchestrator_next_steps` entry per absent key: `{ type: 'provide_output', field: <dotted>, message }`. Omit `candidates` and `producer_skill` keys entirely. Message template: `Supply <dotted> via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists.`

D7: No status-precedence code. `resolverReport` already returns `AMBIGUOUS` > `MISSING` > `RESOLVED`. Outputs only append to `missingFields`.

D8: Table test uses real registry skills with `manifest: { required: [] }` to isolate outputs: artifact `cast-draft-changelog`, log `dev-build-astro`. 8 rows per posture (16 total), each with a literal expected array (never computed by `getRequiredOutputKeys`):
- no `outputs` key; `outputs: {}`; only `log_path`; only `deliverable_dir`; both keys; both `""`; only `log_path` + `work.items: ['u1']`; only `log_path` + `work.items: []`.
- Artifact expected: `[log, dir]`, `[log, dir]`, `[dir]`, `[log]`, `[]`, `[log, dir]`, `[dir]`, `[dir]`.
- Log expected: `[log]`, `[log]`, `[]`, `[log]`, `[]`, `[log]`, `[dir]`, `[]`.
- Valid values: `log_path: '.spec/test/logs/path-policy.md'`, `deliverable_dir: '.spec/test/deliverables/'`. `work` passes via `userOverlay.work`.
- Validator parity per row: build a minimal handoff (`$schema`, `id`, `skill`, `mode: 'direct'`, `inputs: {}`, row outputs/work). If expected is non-empty and outputs is undefined, assert errors contain `Missing outputs object (required for deterministic handoffs)`. Else if expected is non-empty, assert the per-key messages from D3 for each expected key (log message for log; non-log and/or batch message for dir per skill posture and `work.items`). If expected is empty, assert no error contains `outputs.` or `work.items requires`.

D9: Preserve tests: partial overlay (only `log_path` supplied, assert verbatim keep + only `dir` missing); existing-handoff partial (only `dir` supplied, assert verbatim keep + only `log` missing); non-existent destination (both keys point under `.spec/test/deliverables/does-not-exist-<leaf>/` with `fileExists: () => false`, assert `RESOLVED` and byte-equal outputs). Resolver never assigns `draftHandoff.outputs` keys of its own.

D10: Status tests: `manifest: { required: [] }` + no outputs gives `MISSING` with only output keys in `missing_fields`; ambiguous input (overlay path missing on disk per existing `ia_path` pattern) + no outputs gives `AMBIGUOUS` with input in `ambiguous_fields` and outputs in `missing_fields`. Invalid-output-path throw cases and the CLI non-zero test stay unedited.

D11: Existing `RESOLVED` fixtures get explicit valid outputs; input, fidelity, and binding assertions stay byte-strict. Artifact skills (`write-content`, `design-create-mockup`, `test-subroutine-stub`, `test-pa-bound`) get both keys; log skills (`dev-build-astro`, `dev-assemble-batch`) get `log_path` only except tests that already assert output round-trip keep their values. Files: all `RESOLVED`-asserting tests in `.claude/hooks/tests/handoff-resolver.test.ts` (single-file, directory, deliverable-backed, media skip, all page-assembly resolve cases, non-page-assembly, all project-binding resolve cases) plus `phase-advance-replays.test.ts:1716` bind-trio (add both keys via `existingHandoff.outputs` or `userOverlay.outputs`). `MISSING`/`AMBIGUOUS` tests are not edited; D4 order keeps them green.

D12: Docs: `handoff-drafting.md` gains a short Outputs paragraph after ResolverReport stating missing keys return in `missing_fields` with `provide_output` next steps and the orchestrator supplies them via existing handoff or overlay per invoke-contract Step 5, asking the user only when no authorized destination exists. `input-resolution.md:204` example key `outputs.deliverable_path` becomes `outputs.deliverable_dir` with a directory value (`/.spec/[category]/deliverables/[skill-name]/[name]/`).

D13: Checksums update only touched hook files via the exported `generateChecksum`, as the last write to the hook tree. Never run full `generate-checksums.ts`.

## Interfaces

```ts
// validate-handoff-schema.ts (new export, used by resolver)
import type { HandoffObject } from '../types/contracts';
export function getRequiredOutputKeys(
  handoff: Pick<HandoffObject, 'skill' | 'work'>
): Array<'outputs.log_path' | 'outputs.deliverable_dir'>;
```

```ts
// contracts.ts (one literal added)
export type ResolverSource = ... | 'handoff_contract';
```

```ts
// resolver missing-field (per absent key)
{ key: 'outputs.log_path' | 'outputs.deliverable_dir', status: 'MISSING',
  source: 'handoff_contract', verification_required: false }
// resolver next-step (per absent key)
{ type: 'provide_output', field: 'outputs.log_path' | 'outputs.deliverable_dir',
  message: string } // no candidates, no producer_skill
```

Absent predicate: `const v = draftHandoff.outputs?.[shortKey]; absent = !v;` where `shortKey` is `log_path` or `deliverable_dir`.

## Acceptance

- C1: shared function exists, validator uses it, `validate-handoff-schema.test.ts` passes with zero edits.
- C2: 16-row table passes with literal expectations; resolver missing keys equal expected; validator parity holds per D8.
- C3/C4: each absent key appears once in `missing_fields` (D5) and once in next steps (D6); no verification actions for outputs.
- C5: supplied output values round-trip verbatim; non-existent destinations still resolve.
- C6: outputs-only gap is `MISSING`; ambiguous input + missing outputs is `AMBIGUOUS` listing both; invalid-path errors and CLI exit unchanged.
- C7: every prior `RESOLVED`-without-outputs fixture now carries explicit valid outputs; input/fidelity/binding assertions unchanged.
- C8: real CLI without overlay exits 0 with `MISSING` + both keys; with full overlay reports neither; both JSON outputs recorded in the report.
- C9: drafting note present; stale example fixed.
- C10: surgical checksums only; typecheck, verify, contracts pass.

## Ordered checklist

1. `.claude/hooks/types/contracts.ts` — add `handoff_contract` literal. Covers C3. No dependency.
2. `.claude/hooks/validation/validate-handoff-schema.ts` — add `getRequiredOutputKeys`, refactor `validateHandoffOutputs` per D3. Covers C1. Depends on 1 for nothing; independent but before 3.
3. `.claude/hooks/infrastructure/handoff-resolver.ts` — import function, add D4 block with D5/D6 shapes. Covers C3-C6. Depends on 1-2.
4. `.claude/hooks/tests/handoff-resolver.test.ts` — add table (C2), preserve/partial/non-existent (C5), status (C6), fixture outputs (C7). Depends on 3.
5. `.claude/hooks/tests/phase-advance-replays.test.ts` — add both outputs to bind-trio draft at 1711-1715. Covers C7. Depends on 3.
6. `.claude/workflow/orchestrator/handoff-drafting.md` + `.claude/workflow/orchestrator/input-resolution.md` — D12 edits. Covers C9. Independent of code.
7. `.claude/hooks/checksums.json` — surgical entries for files 1-5 only, last write. Covers C10. Depends on all code/test edits.
8. CLI proof + implementation report — run C8 commands, record both JSON outputs. Depends on 1-7.

## Verification

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| C1 | `bun test ./ .claude/hooks/tests/validate-handoff-schema.test.ts` from root (use `./` prefix) | validator refactor changed acceptance or messages | seconds | after any edit to `validate-handoff-schema.ts` |
| C2-C7 | `bun test ./ .claude/hooks/tests/handoff-resolver.test.ts` | table, shape, preserve, status, or fixture regression | seconds | after any edit to resolver, validator export, or that test file |
| C7 replay | `bun test ./ .claude/hooks/tests/phase-advance-replays.test.ts` | bind-trio fixture regression | minutes | after resolver change or replay fixture edit |
| C8 no-overlay | `bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct` | CLI still `RESOLVED` or missing keys absent | seconds | after resolver or contract change |
| C8 overlay | same CLI with `--overlay <tmpfile supplying both keys>` | false missing on supplied keys | seconds | after resolver absent-predicate change |
| C9 | `grep -n provide_output .claude/workflow/orchestrator/handoff-drafting.md` and `grep -n deliverable_dir .claude/workflow/orchestrator/input-resolution.md` plus `grep -rn deliverable_path .claude/workflow/orchestrator/input-resolution.md` expecting no hit | doc note missing or stale example left | seconds | after doc edits |
| C10 | `bun run hooks:typecheck` | type break from new literal or import | seconds | after any hook `.ts` edit |
| C10 | `bun run contracts:verify` | contract drift from new source literal | seconds | after contracts or resolver edit |
| C10 | `bun run hooks:verify` | full selftest/parity/library regression | minutes | once before finish, after checksums |
| C10 checksums | `bun --env-file=/dev/null -e` script importing `generateChecksum` to compare only touched entries, or `git --no-pager diff --name-only` showing only touched files plus `checksums.json` | full-regen drift or stale hash | seconds | after final hook-tree write |

Not slow-run: no restart boundaries.

## Docs affected

- Agent doc `.claude/workflow/orchestrator/handoff-drafting.md`: add Outputs paragraph with `missing_fields` + `provide_output` + Step 5 supply rule.
- Human/agent example `.claude/workflow/orchestrator/input-resolution.md`: fix `outputs.deliverable_path` example to directory-valued `outputs.deliverable_dir`.

## Open limitation

Whitespace-only output values (`"   "`) count as present because the validator's falsy check treats them as truthy. The resolver mirrors this for parity. Tightening to reject blank strings needs a validator acceptance change, which the design forbids here.

## Credentials

None. Brief and design name no variables. No env check needed.
