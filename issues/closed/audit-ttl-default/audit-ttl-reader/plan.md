# Plan: audit-ttl-reader

## Confirmed locked decisions (design Q2a, verbatim scope)

- One exported reader in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: configured value, else `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')`, refusing anything not a positive integer with a plain `Error` naming the field. `resolve-gate.ts` and `audit-core.ts` call it. `audit-core.ts`'s `attestationTtlDays` is deleted; its caller keeps `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`.
- `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` becomes optional.
- The gate comparison fails closed on `NaN` (`!(now - completedAt <= ttlMs)`); the stale message prints the resolved days.
- Exclusions: no Ajv `useDefaults`, no schema or config-file change, no touch of the other raw-read defaulted fields (`lighthouse_sample_size_per_site`, `lighthouse_floors`), the lesson line `learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md` stays.

No conflicts between brief and design. `Open for the plan:` in the design is answered by D4 below (no other typed reader exists).

## Decisions

- D1. Reader shape: `export function auditEvidenceTtlDays(config: { strategy?: { audit_evidence_ttl_days?: unknown } }): number` in `satellite-ledger.ts`, beside `satelliteConfigSchemaDefault`. It takes the whole config object (covers `SatelliteNetworkConfig` and `AuditConfig` structurally); the `audit_evidence_ttl_days` element is `unknown` so refusal inputs are representable. Resolution: `config.strategy?.audit_evidence_ttl_days ?? satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days').value`; anything not a positive integer (including a corrupt schema default or undefined value) throws `new Error('strategy.audit_evidence_ttl_days: …')` naming the field and the value, no `HALT:` prefix, no Error subclass.
- D2. Audit integration: `attestationTtlDays` is deleted. In `attestedRows` (audit-core.ts) the window comes from `auditEvidenceTtlDays(config)` wrapped in the smallest possible catch: `try { days = auditEvidenceTtlDays(config) } catch { throw new AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days') }` — the reader is the only throwing operation inside the try. This is the design's "the audit catches the refusal at its single call site" form; the design's alternative (plain error propagating) cannot satisfy the criterion's `AuditHalt` shape, so the catch form is chosen. The refusal is a config error, so rethrowing the halt unconditionally is correct. `AuditConfig` already types the field optional; no change there. The existing `satelliteConfigSchemaDefault` import in audit-core.ts drops if unused.
- D3. Gate: `const ttlDays = auditEvidenceTtlDays(config); const ttlMs = ttlDays * 24 * 60 * 60 * 1000;` then `if (!(now - completedAt <= ttlMs)) throw` with the existing message shape `SATELLITE_APPROVAL_STALE_AUDIT: network_id=… completed_at=… ttl_days=${ttlDays}` — message wording unchanged except the value now comes from the reader. Invalid TTLs cannot reach this line: `readSatelliteConfig` (called two statements above) schema-refuses 0/-1/1.5/strings first. The reader's own refusal inside the gate is therefore unreachable in practice and needs no translation.
- D4. Type: `audit_evidence_ttl_days: number` → `audit_evidence_ttl_days?: number` in `SatelliteNetworkConfig.strategy`. Answers the design's open question: grep shows the only typed readers are `resolve-gate.ts:195,197` (moved to the reader in D3) and `test-satellite-network-blueprint.ts`, which declares its own `FixtureNetworkConfig` type and reads a fixture it controls, not the ledger type — nothing else breaks; anything the typecheck surfaces moves to the reader in this leaf.
- D5. `satellite-config-fixture.ts` needs no change: it copies the shipped example (which omits the field) and only writes the key when the override is defined, so the omitted-TTL shape already builds through the example; the gate test additionally `delete`s the key explicitly so the proof does not depend on the example staying as-is.
- D6. Test placement: reader unit cases go in a new file `.claude/workspaces/seo/satellite-network/test/audit-ttl-reader.test.ts` (a new file so the missing-export module failure never red-blocks the existing `satellite-ledger-core.test.ts` suite — the lessons on shared-process file failures apply). Gate cases extend `.claude/hooks/tests/resolve-gate.test.ts`. Audit cases extend the existing case in `dilutor-liveness.test.ts`.
- D7. Serial-solo run: two waves of one unit each (the compile-gap below orders them), so per implement-issue A implements the leaf itself with no workers.

## Read-first paths (grounding)

- `docs/reference-index.md` (index), `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` not needed — no fixture-network involvement.
- `learnings/LESSONS.md` relevant lines already applied in this plan:
  - 2026-11-19 raw config read skips nested schema default (the lesson this leaf implements the stop for on the TTL path only; the line stays since other fields remain raw-read — exclusion).
  - 2026-09-13 `bun test` path needs `./` prefix — all commands below use it.
  - 2026-11-21 async-expect inflation applies to browser-heavy promises only; the gate tests follow the file's existing `.rejects`-free try/catch style regardless.
  - 2026-09-26 bun shared-process ordering — commands run single files; `--isolate` used on full-file runs.
  - 2026-10-24 Test-Change trailer single lines — the test commit carries one line per touched existing test file.
  - 2026-11-12 changed function across test files — grep evidence for `attestationTtlDays` covers the deletion.
- `docs/reference-index.md` linked areas consulted: `.claude/hooks/AREA.md` family (harness `temp-project-root`, `satellite-config-fixture`).

## Interfaces needed (all exist at AKROGON_BASE)

- `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')` — satellite-ledger.ts:345, nested-walk confirmed (criterion: design says "already walks nested properties (C, final check)": verified live — `field.split('.')` reduce over `properties`).
- `satelliteConfigFixture` — `.claude/hooks/tests/harness/satellite-config-fixture.ts`; omit-on-undefined confirmed.
- `createTempProjectRoot` — `.claude/hooks/tests/harness/temp-project-root.ts`.
- Gate fixture builders `writeRendererNetwork`/`writeRendererReviews` in resolve-gate.test.ts.
- Runner: `bun test` with `--test-name-pattern` (exact full test name), `./`-prefixed paths.

## File/criterion checklist and waves

### Wave 1 — U1: ledger reader + type, gate move

Paths owned: `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`, `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`.
Shared test resources: none (in-process unit tests; the gate tests write only under their own temp project root).
Compile-gap note: making the field optional breaks `hooks:typecheck` at resolve-gate.ts:195 until D3 lands, so the ledger change and the gate change are one unit; no other unit can typecheck between them.

### Wave 2 — U2: audit rewiring

Paths owned: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (delete `attestationTtlDays`, rewire `attestedRows` to the reader per D2, drop the `satelliteConfigSchemaDefault` import if unused).
Depends on wave 1 (the reader export). Disjoint paths from U1's remainder, but nothing else exists, so the run is serial-solo: W1 = [U1], W2 = [U2], one unit per wave.

### Criterion checklist

1. C1 (gate TTL default) — new tests in resolve-gate.test.ts, committed with this plan. Red at base: `check c1-gate-stale: 1` (approval accepted an audit 31 days old under the NaN bug — exact product failure #990). Proof command after implementation: `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts` must exit 0. Observation: in-process gate invocation over the temp-project fixture; boundary = `approveSatelliteGate` with real `readSatelliteConfig`/`readDeployReadiness`; before-state = audit 31 days old + TTL absent, after-state = refusal naming `ttl_days=30` and gate still pending, then 29 days = full approval. Product failure caught: approving a stale audit. Size: seconds (base run 3.7 s). Rerun trigger: any change to resolve-gate.ts, satellite-ledger.ts, satellite-config-fixture.ts, the schema, or the example config.
2. C2 (reader refusal + audit halt + schema first) — new file audit-ttl-reader.test.ts plus extended dilutor-liveness.test.ts case. Red evidence: `check c2-ttl-reader: 1` (missing export — missing behavior), `check c2-schema-violation: 1` (violation: validation skipped in `readSatelliteConfig` → case fails with empty message; discarded), `check c2-audit-halt-violation: 1` (violation: positive-integer validation removed in the audit helper → halt replaced by `DILUTOR_LIVENESS_UNVERIFIED`; discarded). Baseline `check c2-audit-halt-base: 0` shows the extended inputs already behave on the private helper, so the criterion is a refactoring invariant guarded by the violation probe. Proof commands: `bun test ./.claude/workspaces/seo/satellite-network/test/audit-ttl-reader.test.ts` exit 0 and `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` exit 0. Size: seconds. Rerun trigger: any change to the reader, the schema's `strategy` section, audit-core.ts.
   - Condition tracing done at planning: (a) refuse-on-read — the reader validates on every call with no caching layer, covered by the reader unit cases (violation: permissive reader, proven red via missing export; the permissive-stub shape was exercised in c2-schema-violation where the refusal cases fail); (b) values refused never reach the gate — covered by the readSatelliteConfig schema-first case (violation proven red in c2-schema-violation); (c) the audit halts with the `AuditHalt` shape — violation proven red in c2-audit-halt-violation; (d) the resolved default must stay fresh from the schema file — the reader resolves through `satelliteConfigSchemaDefault` per call, same code path the audit already used; no stale-cache state exists to violate.
3. C3 (unparseable completed_at) — new test in resolve-gate.test.ts. Red at base: `check c3-gate-unparseable: 1` (approval accepted the unparseable timestamp — exact product failure). Proof: same full-file command as C1. Size: seconds.
4. C4 (type/grep fact) — proof: `bun run hooks:typecheck` and `bun run skills:typecheck` exit 0 (these are inside the configured `cheap` check, which also covers them at merge) plus implementation-report grep evidence `grep -rn "attestationTtlDays" .claude/` empty. Typecheck size: minutes; grep seconds. Rerun trigger: any `.ts` change in the leaf (the verify run covers it).
5. C5 (existing TTL-setting tests unchanged) — the TTL-setting lines in manual-gate-entry.test.ts, orchestrator-wrapper.test.ts, satellite-replay-consumer.test.ts, test-satellite-network-paths.ts, purchase-approval.test.ts, run-fixtures.ts, network-plan.test.ts, update-cycle.test.ts, admin-satellite-discard fixture.ts are untouched by this leaf (no diff). Proof: full-file runs `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts` and `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` green (baseline green on the new cases' siblings recorded at base: `check c5-gate-full` = 40 pass with only the two new red tests failing; `check c5-audit-full` = 30 pass). Size: seconds. Rerun trigger: same as C1/C2. The wider TTL-touching suites (manual-gate-entry, orchestrator-wrapper, satellite-replay-consumer, test:satellite-network-blueprint) run under the configured `cheap`/`verify` checks the merge runs anyway; they are not named as additional leaf proofs since the brief does not name a whole run.

## Docs

Affected docs, one line each:
- `.claude/skills/admin-satellite-approve/SKILL.md` — no edit: its statements ("enforces the strategy.audit_evidence_ttl_days freshness window") stay true under the default-resolving reader.
- `.claude/workspaces/seo/satellite-network/runbook.md` — no edit: the TTL description stays accurate; the schema already declared the default.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — no edit: behavior contract unchanged.
- `learnings/LESSONS.md` — no edit: the raw-config-read lesson line stays per the locked exclusion (other defaulted fields are still read raw).
No other agent or human doc is affected.

## Credentials / operator blockers

None. No `env` input, grant or paid session is needed by any proof: all tests are in-process; `akrogon status` shows no `Missing:` lines. The early-check seam in the gate tests is the existing `alwaysOkEarlyCheck` stub, never Cloudflare.

## Implementation notes

(none yet)

## Red-run log for this plan's test commit

- `check c1-gate-stale: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-ttl-default/audit-ttl-reader/implementation/check-c1-gate-stale-1796207793470-2421360.log` — red on base, exact bug.
- `check c3-gate-unparseable: 1 …/check-c3-gate-unparseable-1796207797814-2422433.log` — red on base, exact bug.
- `check c2-ttl-reader: 1 …/check-c2-ttl-reader-1796207802697-2422810.log` — red on missing export.
- `check c2-audit-halt-base: 0 …/check-c2-audit-halt-base-1796207837512-2427829.log` — green baseline of the extended audit case at base.
- `check c2-audit-halt-violation: 1 …/check-c2-audit-halt-violation-1796207853184-2430924.log` — red with validation removed (discarded edit).
- `check c2-schema-violation: 1 …/check-c2-schema-violation-1796208003535-2445648.log` — red with validation skipped in readSatelliteConfig and a permissive reader stub (both discarded); also proves the reader refusal cases fail under a permissive reader.
- `check c5-gate-full: 1 …/check-c5-gate-full-1796207863431-2431818.log` — 40 pass, only the two new tests red at base.
- `check c5-audit-full: 0 …/check-c5-audit-full-1796207869374-2432761.log` — 30 pass at base.
