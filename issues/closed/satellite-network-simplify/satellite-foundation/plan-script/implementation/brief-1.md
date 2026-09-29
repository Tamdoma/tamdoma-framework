# Brief 1: Ledger core, CLI, validator

## 1. Goal

Implement plan D8 (ledger core), the D10 CLI program, and the D2 config validator. Plan checklist
items 1-3 plus the core/version-preservation part of 8. Acceptance A1 (validator half), A9-A11 (core half).

## 2. Numbered acceptance criteria

1. `ledger.schema.json` accepts `_schema_version` `0.3.0` and `0.4.0`; a 0.3.0 ledger carrying
   `update_cycles` fails schema validation; a 0.4.0 ledger with a valid `update_cycles` array passes.
2. `newLedgerHeader()` returns `{ _schema_version: '0.4.0' }`.
3. `createNetworkLedger(networkId, ledger)` validates against `ledger.schema.json`, writes atomically
   to `networkLedgerPath(networkId)`, and refuses to overwrite an existing ledger with a typed error
   naming the path.
4. `updateNetworkLedger(ledgerPath, mutate)` takes the mkdir lock (`${ledgerPath}.lock`, bounded
   retries), reads, applies the pure `mutate`, schema-validates, renames atomically, and unlocks even
   on error. A mutate that changes `_schema_version` throws `LEDGER_VERSION_CHANGED`.
5. `assertValidSatelliteConfig(config, configPath)` validates against
   `satellite-network-config.schema.json` and throws
   `HALT: SATELLITE_CONFIG_INVALID: <path>: <instancePath>: <message>` on violation.
   `readSatelliteConfig` behavior and error text are unchanged.
6. Every existing `satellite-ledger.ts` writer keeps its mutations, halt codes, and transition checks,
   running inside `updateNetworkLedger`. Existing callers need no edits.
7. `satellite-ledger-cli.ts` implements `write-site-domain`, `write-site-state`, `write-halt-reason`,
   `write-network-state`, `append-phase-log`, `write-teardown`, each calling the named helper. Exit 0
   prints the updated ledger path; exit 1 prints the typed error and the arguments. `write-teardown`
   moves the decommission field update into a helper with unchanged behavior.
8. A 0.3.0 ledger stays 0.3.0 and a 0.4.0 ledger stays 0.4.0 across every helper and CLI command.
9. New tests run red before the change and green after; paste both outputs.

## 3. Read-first list

- `plan.md` D8/D10/D2 and Needed interfaces (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` sections "Ledger header and update primitive" and "Update cycle record" (same folder)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` (lock to move) and `atomic-write.ts` (pattern to copy)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `.claude/hooks/infrastructure/hash-canonical.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`. Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Files: `schemas/ledger.schema.json`; `scripts/satellite-ledger.ts` (both under
`.claude/workspaces/seo/satellite-network/`); new `scripts/satellite-ledger-cli.ts`; new tests under
`.claude/workspaces/seo/satellite-network/test/` (report exact paths).

```ts
export type LedgerSchemaVersion = '0.3.0' | '0.4.0';
export function newLedgerHeader(): { _schema_version: '0.4.0' };
export async function createNetworkLedger(networkId: string, ledger: NetworkLedger): Promise<void>;
export async function updateNetworkLedger(ledgerPath: string, mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger>;
export function assertValidSatelliteConfig(config: unknown, configPath: string): asserts config is PlanConfig;
```

`update_cycles` schema shape (mirrors design): array, oldest first; item
`{cycle_id, opened_at, sites: [{site_id, suggestions_sha256, baseline_revision, baseline_dist_tree_hash,
ideas: [{idea, outcome, planned_slug}], state: open|deployed|discarded}], gate_intent: null |
{recorded_at, reason, discard_sites[], halt_sites[], sites: [{site_id, build_record_hash,
dist_tree_hash}]}}`. Gate it with `allOf`: if `_schema_version` const `0.3.0`, then
`{not: {required: ["update_cycles"]}}`. Idea variants: `new_article {idea_id,title,page_kind,rationale}`,
`refresh {idea_id,slug,source_body_sha256,angle,rationale}`, `internal_link
{idea_id,slug,source_body_sha256,target_slug,anchor_text_options[]}`, `outbound_authority
{idea_id,slug,source_body_sha256,target_url,anchor_text_options[]}`, `dilutor_refresh
{idea_id,replace_url,candidate_urls[]}`. Outcomes: `{status: pending} | {status: applied,
slugs[], dilutor_url} | {status: rejected, reason, detail}`.

CLI: `bun satellite-ledger-cli.ts <command> --network <id> [--site <id>] <args>` per criterion 7.

## 5. Do-not, reasons and exceptions

- Do not migrate outside writers (audit-io, deploy ledger, teardown-core, run-drip-cadence); brief-2
  owns them. Reason: one unit, one blast radius. Exception: none.
- Do not change `readSatelliteConfig` error text. Reason: legacy callers assert it. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope or interfaces; return a mismatch with evidence instead. Exception: a
  revised brief from B authorizing the change.
- Restated: outside writers stay for brief-2 because scope stays small; legacy error text stays because
  callers assert it; `issues/` stays untouched because the lifecycle rejects it; scope changes come back
  as mismatches unless B revises this brief.

## 6. Ordered steps

1. Schema: add the version enum and `update_cycles` field plus the 0.3.0 exclusion (criterion 1). Write
   schema-validation tests first, show red, then green.
2. Core: add the four exports; move the lock; wrap existing writers (criteria 2-6). Tests first for
   header, create-refuses-overwrite, lock serialization across processes, version-change throw, and one
   round-trip per wrapped helper including an illegal-transition halt.
3. CLI: implement the seven commands with exit-code tests (criterion 7).
4. Version preservation tests across helpers and CLI (criterion 8).
5. Run section 7 commands.

Advisory size: about 5 files, under 24 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted red/green outputs and the section 7 commands pass. Report
exact new test paths. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
