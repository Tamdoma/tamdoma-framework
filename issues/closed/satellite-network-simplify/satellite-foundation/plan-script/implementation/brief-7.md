# Brief 7: Init route

## 1. Goal

Implement plan D2. Checklist item 16. Acceptance A1-A2. Depends on brief-1 (ledger API, validator)
and brief-3 (`effectiveSiteDomain`); verify signatures before editing and return a mismatch on drift.

## 2. Numbered acceptance criteria

1. `init.ts --config --control-root --artifact-root [--now] [--handoff-network-id]` validates the
   config through `assertValidSatelliteConfig`; an invalid config halts with the typed error naming
   the field.
2. On a fresh network it creates the ledger through `createNetworkLedger` with `newLedgerHeader()`
   (never a hand-written version), writes `00-network/persona-seeds.json` as
   `{seed: <configHash>, sites: [<site_id> in config order]}` where configHash is
   `sha256(stableJsonForHash(parsed config))`, and appends one `network-init` entry (`site_id: null`,
   `input_hash` = config hash).
3. Each site's ledger `domain` is `{mode, name: preferred_name, status: 'planned'}` from
   `effectiveSiteDomain`. A per-site domain override is the planned name. On a 0.4.0 network a
   deferred or empty planned domain halts `PLANNED_DOMAIN_UNBUILDABLE` naming the site.
4. A rerun on the same config changes no file (assert bytes and no new ledger entry). A rerun with a
   different config halts naming both config hashes.
5. On a 0.4.0 network whose every config site is `live` or `handed_off`, init with no open cycle halts
   `NO_UPDATE_TARGET`; with an open cycle it is the matching-hash no-op. A two-site network with
   site-1 `live`, site-2 `deploying`, no cycle passes as a no-op. (Cycle reads use the ledger's
   `update_cycles` field directly; the `update-cycle.ts` module lands in brief-8.)
6. Init halts `NETWORK_BINDING_MISMATCH` when `--handoff-network-id` differs from the config's
   `network_id`.
7. `siteSeed()` is exported and pinned by a unit test.

## 3. Read-first list

- `plan.md` D2/D11 and Init CLI interface (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` "Init" (same folder)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (brief-1 API)
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`effectiveSiteDomain`)
- `.claude/hooks/infrastructure/hash-canonical.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/skills/arch-plan-satellite-network/scripts/init.ts`; new tests in that skill's
`test/` dir. Tests build temp control/artifact roots; they never touch the live checkout roots.

```ts
interface InitCli { config: string; controlRoot: string; artifactRoot: string; now?: string; handoffNetworkId?: string }
export function siteSeed(networkSeed: string, siteId: string): string;
```

Init order: read config file, validate, hash; read existing ledger if present (compare-then-decide per
criterion 4, including the A-case guards); build the full ledger object (header, config_hash, states,
sites with planned domains, `network-init` entry, required empty collections per schema); create;
write seeds. Ledger timestamps use `now`. `PlanConfig` is this file's boundary view of the validated
config; the schema is the contract.

## 5. Do-not, reasons and exceptions

- Do not import `update-cycle.ts` (brief-8); read the `update_cycles` array shape inline for the
  criterion-5 guards only. Reason: ordering. Exception: none.
- Do not hand-write `_schema_version`; always use `newLedgerHeader()`. Reason: single producer. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: the cycle module stays for brief-8 because units stay ordered; the header stays single-source
  because producers must not fork; `issues/` stays untouched because the lifecycle rejects it; scope
  changes come back as mismatches unless B revises this brief.

## 6. Ordered steps

1. `siteSeed` + validator-wiring tests first, red then green (criteria 1, 7).
2. Fresh-create path with ledger, seeds, entry, and planned-domain tests (criteria 2-3).
3. Rerun semantics tests (criterion 4).
4. Cycle guards + binding-mismatch tests (criteria 5-6); run section 7.

Advisory size: about 3 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
