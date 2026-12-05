# Sub-brief U1 — deploy-edge-report: contract types and deploy-log schema

Leaf: deploy-edge-report. You implement unit U1 of the plan. Creation commit: 6707b96437 (your worktree HEAD).

## 1. Goal

Add the `edge_check` contract types and schema property the rest of the leaf builds on. Plan decisions D3 (contract shape), D7 (carrier types) and D11 (schema). Nothing else — no edge-check module, no wiring.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` holds these new exported types, with `DeployLog` gaining the optional `edge_check` field:

```ts
export type EdgeProbeRecord = { url: string; pass: boolean } & (
  | { status_code: number; location: string | null }
  | { unresolved: string }
  | { error: string }
);
export type EdgeCheck =
  | { skipped: true; reason: string }
  | { skipped: false; http: EdgeProbeRecord; www: EdgeProbeRecord };
export type SiteDeployOutcome = { log: DeployLog; edge: EdgeCheck | null };
```

and `DeployLog` gains exactly one new optional property `edge_check?: EdgeCheck` (mirror where `liveness_check` lives in the type). The union members are distinguished by key presence so no record can be both a response and a failure, and a skipped check cannot carry probe records.

2. `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json` gains `edge_check` under `properties` only (never in `required`), as `oneOf` of:
   - the skipped shape: required `skipped` (const true) and `reason` (string), `additionalProperties: false`
   - the probes shape: required `skipped` (const false), `http` and `www`, `additionalProperties: false`, where each probe is `oneOf` of: a response object (required `url` string, `pass` boolean, `status_code` integer, `location` string-or-null, `additionalProperties: false`), an unresolved object (required `url`, `pass`, `unresolved` string, `additionalProperties: false`), an error object (required `url`, `pass`, `error` string, `additionalProperties: false`).
   Follow the file's existing style exactly (it is hand-maintained, has `additionalProperties: false` at the root, uses `type`/`enum`/`required` blocks).

3. No other file changes.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` — the `DeployLog` and `LivenessCheck` shapes to mirror
- `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json` — whole file; copy its style
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — the test `deploy log schema validates legacy logs and every edge_check shape` (near line 600) is the exact shape contract; read it before writing the schema
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns exactly: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json`.
- Chunks that must land first: none.
- No shared test resource.
- The schema test file exists on your checkout already (committed red-first); do not edit any test.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is wrong or red for a reason other than the missing schema/type is a mismatch returned to the plan author, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not add `edge_check` to `required` in the schema: a 1.1.0 log without it must keep validating. Exception: none.
- Do not touch `deploy-log.schema.json`'s `_schema_version` enum or any unrelated property — minimal diff. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from the plan author authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 6707b96437` and make the unit's returned commit once, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed value that is not declared is a mismatch. Reason: no human answers a seat's command. No exception.

## 6. Ordered steps

1. Read the test `deploy log schema validates legacy logs and every edge_check shape` in `test/deploy-core.test.ts` — it is the exact contract.
2. Edit `contracts.ts` (criterion 1).
3. Edit `deploy-log.schema.json` (criterion 2).
4. Run the targeted command below; judge: the schema test passes, `legacy Pages deploy evidence schemas remain valid` still passes. Every other failing test in the file (edge_check field assertions) is expected red — U3 lands later — and is not yours to fix.
5. Commit only these two files.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
akrogon run-check --name u1-schema -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t "schema"
```

(If `-t` filtering proves unsupported in this runner, run the whole file with the same run-check form and judge only the schema-named tests.)

## 8. Done-when, evidence and report

Done when: both files changed, the schema shape test green, legacy schema tests still green, one commit on top of 6707b96437 in your worktree. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line; at most a short excerpt pasted in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
