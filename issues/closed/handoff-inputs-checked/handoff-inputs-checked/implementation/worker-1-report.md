# Worker 1 report: handoff-inputs-checked U1

Commit: bc4640766ff0c2e887e6dc4377d9f46550916434 (`fix: refuse filled-by-orchestrator placeholder in any handoff input`)

check u1-schema: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/handoff-inputs-checked/handoff-inputs-checked/implementation/check-u1-schema-1795358328471-1699525.log

## Tail of targeted test output

```
(pass) handoff-schema-subroutine-contracts > placeholder values are rejected before type-specific validation [2.41ms]
(pass) handoff-schema-subroutine-contracts > no-fill validator catches nested placeholder strings [0.06ms]
(pass) handoff-schema-subroutine-contracts > no-fill validator blocks standalone "TBD" [0.01ms]
(pass) handoff-schema-subroutine-contracts > no-fill validator blocks standalone "placeholder" [0.01ms]
(pass) handoff-schema-subroutine-contracts > no-fill validator blocks standalone "lorem ipsum"
(pass) handoff-schema-subroutine-contracts > no-fill validator allows real content
(pass) handoff-schema-subroutine-contracts > no-fill validator allows "Unknown Coffee Company"
(pass) handoff-schema-subroutine-contracts > no-fill validator allows standalone "unknown"
(pass) handoff-schema-subroutine-contracts > no-fill validator allows JSON-serialized null string
(pass) handoff-inputs-checked > refuses the committed Buffalo a4534fc4 handoff copy naming unit_ids [8.52ms]
(pass) handoff-inputs-checked > refuses the token as an array item of unit_ids [0.20ms]
(pass) handoff-inputs-checked > refuses the token in an optional string input [0.13ms]
(pass) handoff-inputs-checked > refuses the token in an input key the manifest does not declare [0.13ms]
(pass) handoff-inputs-checked > refuses the token in an input of a skill with no inputs manifest [0.10ms]
(pass) handoff-inputs-checked > a value containing < passes, and the token inside objective passes [0.15ms]

 18 pass
 287 filtered out
 0 fail
 27 expect() calls
Ran 18 tests across 1 file. [340.00ms]
```

Note: first `run-check` failed with missing package `js-yaml`; resolved via `bun install --frozen-lockfile --backend=copyfile` per brief step 6, then rerun green.

Changed files and reasons: `.claude/hooks/validation/validate-handoff-schema.ts` — added `/^\s*<filled-by-orchestrator[^>]*>\s*$/i` to `NO_FILL_VALUE_PATTERNS` (AC1); removed the per-entry `validateNoFillInputValue` call in `validateManifestInput` (AC3); added top-level scan of every `h.inputs` entry in `validateHandoffSchema` after `errors.push(...envelopeResult.errors)` (AC2).

Tests run: `akrogon run-check --name u1-schema -- bun test --timeout=60000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "handoff-inputs-checked|no-fill|placeholder"` — 18 pass, 0 fail; all five `handoff-inputs-checked` refusal cases plus the pass case green; existing no-fill and placeholder cases green.

Known limitations: none known.

Unverified criteria: none.
