# Brief 1: U1 ledger record and swap removal

## 1. Goal

The network ledger can hold operator attestation rows `dilutor_attestations: [{url, attested_at, note}]`, the read side rejects malformed rows loudly, and a dilutor withdrawal drops the URL's attestation row in the same ledger write. Plan decisions D1, D2, D4 (`plan.md` in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/`).

## 2. Acceptance criteria

1. `ledger.schema.json` accepts a root `dilutor_attestations` array of rows that have exactly `url` (non-empty string), `attested_at` (`format: date-time`) and `note` (string with at least one non-space character). It refuses any other row shape.
2. `parseDilutorAttestations(undefined, path)` returns `[]`. A valid list returns the typed rows. A row with the wrong shape, an extra key, a missing key, an unparseable or impossible date (`yesterday`, `2026-02-30T00:00:00Z`), a blank note (`'   '`) or a second row for the same `url` throws `Error('HALT: DILUTOR_ATTESTATION_INVALID: <ledgerPath>: <instancePath>: <message>')`. The duplicate error names the url.
3. `appendWithdrawal(ledger, url, now)` returns a ledger with no `dilutor_attestations` row for `url` and every other row unchanged, in order. A ledger without the key gets no key added. When `url` is already withdrawn, it still returns the same ledger object (unchanged behavior).
4. The planned test "swap: withdrawing an attested URL leaves no attestation row for it and keeps the others" passes. The other cases in that file keep passing. The `attest:` cases in the same describe stay red here, because the attest script is unit U3.

Planned test (already committed; do not edit): `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, describe `dilutor attestations`.

## 3. Read first

- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`: `withdrawn_dilutors` at about line 146 is the pattern to copy. The root is closed (`additionalProperties: false`). `$defs` starts at about line 236. `$id` is `https://tamdoma.local/schemas/seo/satellite-network/ledger.schema.json`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `NetworkLedger` (about line 77), `ledgerValidator()` and `assertLedgerSchemaValid()` (about lines 203-226). Error string style: `HALT: LEDGER_SCHEMA_INVALID: ...`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:30-48`: `WithdrawnDilutor` and `appendWithdrawal`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:150-160`: the single withdrawal write that calls `appendWithdrawal`. It needs no edit.
- `.claude/workspaces/seo/satellite-network/README.md:50`: the `withdrawn_dilutors` sentence.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

- `ledger.schema.json`:
  - Add the root property `"dilutor_attestations": {"type": "array", "items": {"$ref": "#/$defs/dilutor_attestation"}, "default": []}` next to `withdrawn_dilutors`.
  - Add `$defs.dilutor_attestation`: `type` object, `additionalProperties: false`, required `["url", "attested_at", "note"]`. Properties: `url` (`{"type": "string", "minLength": 1}`), `attested_at` (`{"type": "string", "format": "date-time"}`), `note` (`{"type": "string", "pattern": "\\S"}`).
  - Do not change `_schema_version`.
- `satellite-ledger.ts`:
  - `export interface DilutorAttestation { url: string; attested_at: string; note: string }`.
  - `NetworkLedger` gains `dilutor_attestations?: DilutorAttestation[]` with a one-line comment like the `withdrawn_dilutors` one.
  - `export function parseDilutorAttestations(value: unknown, ledgerPath: string): DilutorAttestation[]`. Validate `value ?? []` with a validator compiled from the same schema file's `$defs/dilutor_attestation` wrapped as an array. One way is to compile `{ type: 'array', items: { $ref: '<$id>#/$defs/dilutor_attestation' } }` after `ajv.addSchema(schema)` on the same `Ajv2020({strict:false, allErrors:true})` + `addFormats` setup, cached like `ledgerValidate`. There must be one definition of the row shape, never a copy in TS. Then refuse a duplicate `url`, with instancePath `/<index>/url` and a message naming the url.
- `update-cycle.ts`, `appendWithdrawal`: after the already-listed early return, also return `dilutor_attestations` filtered to rows whose `url !== url`, only when `ledger.dilutor_attestations !== undefined`. Use a conditional spread with no key when absent. Update its comment to say it also drops the URL's attestation row.
- `README.md:50`: add one sentence. The ledger root also accepts optional `dilutor_attestations` rows (`url`, `attested_at`, `note`), written only by `attest-dilutor.ts` and removed by `predeploy-dilutor-swap` when it withdraws the URL. A row records the operator's claim.

Owned paths: the four files above. Must land first: nothing. Shared test resource: none. Worktree created at commit: f45279a6a779860352964c2dd4159e5bb2afffa1 (worktree /home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources-u1).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The planned tests are locked. If one is wrong or stays red once your code is correct, return a mismatch with the failing output instead.
- Do not touch `audit-core.ts`, `render-sites.ts`, the runbook or any attest script. Those are other units, and touching them conflicts at cherry-pick.
- Do not bump the ledger `_schema_version`. `withdrawn_dilutors` was added the same way (commit `f9492decc`), and the version gate covers only `.claude/schemas/`.
- Do not change the swap script or the `alreadyWithdrawn` guard. Plan D4 keeps them.
- Never run any `git stash` subcommand. Every worktree of this repo shares one stash, and a pop can lift a sibling's edit. To check base behavior, use a second worktree of the base. To set work aside, make a WIP commit. Before returning, run `git reset --soft <creation commit>` and make the unit's one returned commit.
- Never stop a process by pattern (`pkill -f`, `killall`).

Reasons and exceptions restated: tests are locked (exception: none, return a mismatch), other units own the other files (exception: a revised brief from A), the version and swap guard are plan decisions (exception: a revised brief), and the stash is shared (exception: none).

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `ledger.schema.json` (criterion 1).
3. Add the type and parser to `satellite-ledger.ts` (criterion 2). Check the parser quickly with `bun -e` on the malformed inputs listed in criterion 2. That check is throwaway; delete anything written.
4. Edit `appendWithdrawal` (criterion 3).
5. Edit the README line.
6. Run the targeted test (criterion 4) and `bun run skills:typecheck` (it covers these files). The `attest:` cases staying red is expected.
7. Commit once.

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `akrogon run-check --name u1-swap -- bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`. Expected: everything passes except the 4 `attest:` cases, which fail with `Cannot find module '../scripts/attest-dilutor'`.
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`. Errors that name only `attest-dilutor` (the missing module imported by the test) are expected. Report any other error.

## 8. Done when, evidence and report

All four criteria hold. Paste the `check <label>: <exit> <path>` lines and a short excerpt of the pass/fail list. Commit message: `feat(satellite-ledger): dilutor_attestations record, read-side parse, withdrawal removes the row`. No test file is changed, so no `Test-Change` trailer is needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
