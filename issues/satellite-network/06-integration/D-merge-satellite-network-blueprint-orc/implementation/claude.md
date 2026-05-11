# Position

The planning brief is locked and substantive; implementation is now an ordering and composition problem, not a design problem. The execution risk concentrates in three places that the planning brief defers to "implementation detail":

1. **Coordination-ask sequencing.** The integration test reads schema fields (`gate_opened_at`, `halt_reason`, `audit_evidence_ttl_days`, `network_audit_completed_at`) that do not exist in the live schemas yet. Filing those asks at the *end* of this leaf's implementation (after manifest generation) makes the integration test fail on first run. The asks must land in upstream PRs *before* the manifest is generated, not after.

2. **`/pbn-approve` ↔ `resolveCheckpointGate` composition.** The existing checkpoint-gate resolver is invoked only from `.claude/hooks/userprompt/userprompt-controls.ts` line 89, in response to the user typing raw text `A` / `APPROVE` / `B` / etc. There is no host-codebase precedent for a `user-invocable: true` skill body calling `resolveCheckpointGate` from inside its scripts. The planning brief assumes that composition works; the implementation must verify it works (or pick option (b) below) before locking the wrapper shape, because picking the wrong path means the gate either never resolves or resolves before the staleness check ran.

3. **The orchestrator wrapper that calls `hash-canonical`** — the planning brief says "hash-canonical is invoked by every per-phase precondition check" but does not name the file in `.claude/hooks/infrastructure/` or `.claude/workflow/scripts/` where the precondition check lives. Naming it now keeps Workstream B from drifting into a generic helper with no caller.

The planning brief is otherwise execution-ready. The 16-phase array, the ten `/pbn-*` wrappers, the runbook outline, the fixture scope, and the Coordination Ask Registry are all locked. The integration test's Acceptance Criteria 1-16 are testable. Implementation is a seven-step ordered execution with one verification gate.

# Recommended Direction

The implementation runs in this order. Each step's exit condition gates the next.

```text
Step 0: Coordination asks land first
        |
        v
Step 1: hash-canonical helper + tests + caller wired
        |
        v
Step 2: Handoff JSON locked + meta-create-blueprint spawned + manifest verified
        |
        v
Step 3: Ten user-invocable PBN skills authored
        |
        v
Step 4: Runbook authored
        |
        v
Step 5: Integration-test fixture built
        |
        v
Step 6: Framework verification + integration test = acceptance
```

## Step 0 — Coordination asks land first (Workstream F-equivalent, runs early)

Before any manifest generation, file these asks against the upstream leaves' active issue branches. The integration test reads each as live schema. Filing late is a circular dependency.

| Target | Edit | File path |
|---|---|---|
| Leaf 1 | Add `gate_opened_at: string \| null` (date-time) at top level of ledger schema; add `halt_reason: string \| null` to `site_ledger` properties | `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` |
| Leaf 1 | Add `strategy.audit_evidence_ttl_days` (integer, default 30); add `network_concurrency_cap` (integer, optional) at top level | `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` (closed schema; explicit additive edit) |
| Leaf 9 | Add `network_audit_completed_at: string` (date-time) to `09-network/network-deploy-readiness.json` rollup contract | Leaf 9's rollup writer + the JSON schema for the rollup |
| Leaf 13 | Implement stable-window debounce inside the skill (≥ 2s no-transition, hard cap 30s); add ten-command reference + `/pbn-help` link to STATUS.html header template | `.claude/skills/cast-pbn-status-report/scripts/run-per-network.ts` + the HTML template |
| Leaf 15 | Confirm `write-pbn-drip-cadence` exposes a programmatic invocation entry-point that the orchestrator (and `/pbn-drip`) can pass through to | `.claude/skills/write-pbn-drip-cadence/SKILL.md` and its phase script |
| Leaf 16 | Confirm `admin-pbn-network-teardown` exposes the three sub-modes (`stage1`, `stage2`, `abort`) and triggers a status-report regeneration on every stage transition | `.claude/skills/admin-pbn-network-teardown/SKILL.md` |

Each ask is filed as a Review Addendum entry on the target leaf's active phase brief, with the Coordination Ask Registry row number from `planning/plan.md` cited verbatim. Implementation does not advance to Step 1 until each upstream PR has at least merged the schema edits to its branch (the rest can land later, but the schemas must land first because the integration-test fixture imports them).

## Step 1 — `hash-canonical.ts` first

Author one helper, register one test, and wire one caller.

**Helper at `.claude/hooks/infrastructure/hash-canonical.ts`** (NOT `__tests__/`; the host codebase puts hook tests under `.claude/hooks/tests/`). Public surface:

```typescript
export function hashCanonicalContent(buffer: Buffer | string, ext: string): string;
export async function hashCanonicalPath(path: string): Promise<string>;
```

- `hashCanonicalContent(buffer, ext)` is pure; it dispatches by extension:
  - `.json`: `JSON.parse` → sort keys recursively → `JSON.stringify` with `\n` line endings → SHA-256 hex.
  - `.yaml` / `.yml`: `js-yaml` parse → re-emit with sorted keys + `\n` line endings → SHA-256 hex.
  - `.md`: strip trailing whitespace per line → normalize CRLF/CR → `\n` → SHA-256 hex.
  - Any other extension: SHA-256 over the raw bytes (explicit fallback so callers see deterministic behavior on unknown types).
- `hashCanonicalPath(path)` reads the file, derives `ext` from `path.extname`, delegates to `hashCanonicalContent`.
- The recursive key-sort uses the same shape as `cast-pbn-status-report/scripts/lib/hash.ts`'s `sortValue` (already proven on the satellite-network surface). Don't re-implement; export `sortValue` from `hash-canonical.ts` and have the cast skill import it (DRY pass).

**Test at `.claude/hooks/tests/test-hash-canonical.ts`**, wired into `hooks:selftest` in `package.json`. Cases:

- JSON with byte-different key order returns same hash.
- JSON with CRLF vs LF returns same hash.
- YAML with byte-different key order returns same hash.
- Markdown with trailing whitespace stripped consistently.
- `.bin` raw fallback hashes raw bytes (different bytes ⇒ different hash; same bytes ⇒ same hash).
- Cross-platform line-ending case: same content with mixed CRLF + LF in different copies returns same hash.

**Caller at `.claude/workflow/scripts/satellite-network-phase-precondition.ts`** (new file; this is where the orchestrator wrapper that schedules satellite-network phases evaluates whether a phase needs to re-run). Concrete shape:

```typescript
async function shouldRunPhase(phase: PhaseRow, site: SiteId): Promise<boolean> {
  const inputPaths = resolvePhaseInputs(phase, site);   // declared in phase-deliverable-map.json
  const currentHashes = await Promise.all(
    inputPaths.map(p => hashCanonicalPath(p))
  );
  const lastHashes = readLedgerPhaseHashes(phase, site);
  return !arraysEqual(currentHashes, lastHashes);
}
```

The phase-input map is direct-authored data (Step 2's handoff JSON declares the same paths; this script derives its map from there). When this script reports "should not run", the orchestrator emits a "skipped: already complete" entry — that's the literal contract Acceptance Criterion #11 tests.

**Exit condition:** `bun run hooks:selftest` passes including the new test; the precondition script type-checks under `tsc --noEmit -p tsconfig.hooks.json`.

## Step 2 — Handoff JSON + manifest generation

Author the handoff JSON exactly per planning brief's Creation Path table. Lock these fields:

```json
{
  "$schema": "handoff-v1",
  "inputs": {
    "name": "satellite-network",
    "description": "Multi-phase blueprint that drives end-to-end execution of a satellite-network ...",
    "version": "1.0.0",
    "phases": [ /* 16 rows from planning brief */ ],
    "handoffs": [ /* phase-to-phase handoff vocabulary; the meta-skill translates these to manifest prose */ ],
    "checkpoints": [ /* one row: network-human-gate after phase 12 */ ],
    "prerequisites": [ /* skills, folders, user inputs, external services per planning brief */ ]
  },
  "outputs": {
    "deliverable_path": ".claude/workspaces/seo/blueprints/satellite-network.md",
    "log_path": ".spec/meta/logs/create-blueprint/<YYYY-MM-DD>-satellite-network.md"
  }
}
```

Write to `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json`. Spawn `meta-create-blueprint` via Task subagent with `$ARGUMENTS=<that-path>`.

**Verification gate** before advancing to Step 3:

1. Manifest file exists at the deliverable path.
2. Manifest is 50-200 lines (the meta-skill enforces this; verify post-hoc).
3. Frontmatter passes a strict diff against `.claude/schemas/blueprint.schema.yaml`. Specifically: only top-level keys `name`, `version`, `type`, `phases`, plus existing global keys `workspace_package`, `workspace_scope`, `artifact_root`, `planning_root`. Any other top-level key fails the gate.
4. Phase 1 row: `skill: manual` + `actor: system` + `checkpoint: false`. Phase 13 row: `skill: manual` + `actor: user` + `checkpoint: true`.
5. No `lifecycle:`, no `handoffs:` (top-level), no `prerequisites:` (top-level), no `deliverable-path:` (per-phase) keys present.
6. `bun run skills:scan --json` reports no blueprint validation errors.

If the meta-skill emits unsupported keys (e.g., it tries to write `handoffs:` or `deliverable-path:` because its template predates the strict schema), file an in-leaf coordination ask against `meta-create-blueprint` to remove those template fields. Do NOT hand-edit the generated manifest to strip them — that violates the Skill Creation Standard. The handoff JSON must produce a clean manifest, period.

## Step 3 — Ten user-invocable PBN skills

Author under `.claude/skills/pbn-*/SKILL.md`. Each follows the existing `admin-select-blueprint` / `admin-project-status` shape (frontmatter `name`, `description`, `disable-model-invocation: true`, `user-invocable: true`).

**Frontmatter convention for state-changing wrappers**: every state-changing PBN wrapper includes both `user-invocable: true` and `disable-model-invocation: true`. `/pbn-help` may keep `disable-model-invocation: false` since it's documentation-only. The intent_id binding lives as a top-level frontmatter field `intent_id: <foundation_id>` so the registry-driven coordination-ask audit can read it without parsing prose.

**Resolution of the `/pbn-approve` ↔ `resolveCheckpointGate` composition question**: the wrapper invokes `resolveCheckpointGate({action:'approve'})` directly via a TypeScript shim under `.claude/skills/pbn-approve/scripts/resolve-gate.ts`. The trust boundary is preserved at the *invocation* layer (`user-invocable: true` + `disable-model-invocation: true` means only a user typing `/pbn-approve` triggers it; the model cannot invoke), so the wrapper does not need to round-trip through `UserPromptSubmit` text-matching. The shim:

```typescript
import { resolveCheckpointGate, getCheckpointGate, readLedger } from '../../../hooks/infrastructure/hook-state';
// 1. Read network_audit_completed_at from 09-network/network-deploy-readiness.json
// 2. Read strategy.audit_evidence_ttl_days from pbn-network-config.json
// 3. Refuse with precise reason if (now - audit_completed_at) > ttl_days
// 4. Read getCheckpointGate(); refuse if no gate or gate.phase !== 'network-human-gate'
// 5. Record gate_opened_at on the network ledger if first entry
// 6. Call resolveCheckpointGate({action:'approve'})
```

`/pbn-reject` follows the same shim pattern, branching on operator argument: `--site=<site_id>` writes per-site `halt_reason` then calls `resolveCheckpointGate({action:'approve'})` (advance with rejected sites halted); `--all` calls `resolveCheckpointGate({action:'stop'})` (freeze the network).

Per-skill summary (intent_id, preconditions, ledger writes — all bound to foundation README's Operator Intent Vocabulary):

| Skill | intent_id | Preconditions | Ledger writes |
|---|---|---|---|
| `pbn-status` | `status` | Active network exists | none (read-only) |
| `pbn-resume` | `resume` | Default: site in `halted`. `--from-phase --confirm-reset`: site NOT in `live` or `handed_off`; `<phase-id>` is a known build-sequence phase | default: re-enter; force-reset: archive deliverables to `08-audit.failed.event-<N>/`, append `phase_log` entry `event_type: "force_reset"` |
| `pbn-approve` | `approve` | `09-network/network-deploy-readiness.json` `overall_status == "pass"`; `(now - network_audit_completed_at) <= audit_evidence_ttl_days`; checkpoint-gate present at phase 13 | `gate_opened_at` (first entry); `current_state: approved`; calls `resolveCheckpointGate({action:'approve'})` |
| `pbn-reject` | `reject_or_halt` | checkpoint-gate present at phase 13 | per-site `halt_reason`; calls `resolveCheckpointGate` per branch |
| `pbn-drip` | `drip` | At least one site in `live` or `handed_off` | invokes `write-pbn-drip-cadence`; appends `drip_history` |
| `pbn-teardown` | `teardown` (sub-mode `stage1`) | Network in `live`; `--confirm` flag | `current_state: tearing_down`; invokes `admin-pbn-network-teardown` stage1 |
| `pbn-teardown-stage2` | `teardown` (sub-mode `stage2`) | Network in `cooldown`; cooldown elapsed | `current_state: archived`; invokes stage2 |
| `pbn-teardown-abort` | `teardown` (sub-mode `abort`) | Network in `tearing_down` or `cooldown` | invokes abort sub-mode |
| `pbn-mark-handoff` | `mark_handoff` | Per-site state in `live` | per-site state → `handed_off` |
| `pbn-help` | (none — documentation-only) | none | none |

**Static phase-deliverable map.** `/pbn-resume`'s `--from-phase --confirm-reset` mode reads `.claude/skills/pbn-resume/data/phase-deliverable-map.json`. This file is direct-authored alongside the skill and lists, per phase, the deliverable paths that get archived on force-reset. The handoff JSON in Step 2 references the same paths; the map is derived from the handoff (manually authored to keep the dependency direction one-way: implementation reads handoff → writes map; the runtime never reads the handoff again).

**Exit condition:** `bun run skills:scan` reports all ten skills as valid; each skill's frontmatter type-checks against the user-invocable shape; the `intent_id` field is present on each state-changing wrapper.

## Step 4 — Runbook

Direct-author `.claude/workspaces/seo/blueprints/satellite-network.runbook.md`. Sections per the planning brief Workstream D checklist. Two implementation notes:

- The 16-phase reference table mirrors the manifest's phase array exactly; if the manifest changes phase names during meta-skill generation (it shouldn't, but guard for it), the runbook is updated in the same commit so they don't drift.
- The per-phase failure-mode table is compiled by reading each upstream leaf's `Risks` section in its planning brief. Author this incrementally: leaf-by-leaf, paste the risk text, distill to "symptom / detection / recovery" rows. This is the operator's first-aid manual; no template — write each row from the actual leaf risk.

**Exit condition:** runbook exists; all sections from the planning brief Workstream D checklist are present; `bun run hooks:verify-mojibake` reports clean (markdown character-encoding sanity check, host-codebase convention).

## Step 5 — Integration-test fixture

Place fixtures at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`. Structure:

```text
blueprint-integration-fixture/
├── network-config.site-mode.json     # approval_mode: site
├── network-config.network-mode.json  # approval_mode: network
├── seeds/
│   ├── persona-seeds.json
│   ├── ia-seeds.json
│   ├── ds-seeds.json
│   └── ... (one per leaf with randomization)
├── stubs/
│   ├── fixture-deployer.ts           # records deploy invocations; no CF call
│   ├── fixture-domain-purchaser.ts   # records purchase invocations; no CF Registrar call
│   ├── fixture-browser-core.ts       # canned dilutor-verification responses
│   └── fixture-clock.ts              # advance() method for TTL tests
└── assertions/
    ├── coordination-ask-audit.ts     # walks Coordination Ask Registry
    ├── frontmatter-strict.ts
    ├── stable-window-debounce.ts
    └── ...
```

**Runner placement.** `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. Wire into `package.json` as `"test:satellite-network-blueprint": "bun .claude/workflow/scripts/test-satellite-network-blueprint.ts"` and add to `framework:verify` script chain.

**Real `dev-build-astro`.** The fixture invokes the real Astro builder (planning brief Decision #11). To keep test wall-clock manageable on a 5-site fixture: pre-stage a shared `node_modules` once at fixture setup; each per-site build directory symlinks into it where Astro permits, otherwise re-installs (Astro versions matter). Document this in the runbook fixture-replay section.

**Coordination-ask audit assertion.** Reads `planning/plan.md`'s Coordination Ask Registry table; for each row, executes the `verification_probe` against the live merged framework (e.g., row 1: `Ajv` validates a fixture network state through the live ledger schema). Hard-fails with a list of `(source_leaf, target_leaf, target_artifact)` triples for unhonored asks.

**Force-reset live-state refusal.** The fixture exercises this on a synthetic `live` site by mutating the ledger directly (no fixture deploy needed). Assertion is on refusal text + zero state change.

**Exit condition:** all twenty integration-test cases (Workstream G of the planning brief) execute; they may not all pass yet — that's Step 6.

## Step 6 — Framework verification + integration test = acceptance

Run, in order:

```bash
bun run hooks:typecheck                        # type-only sanity
bun run hooks:selftest                         # all hook unit tests including hash-canonical
bun run framework:verify                       # the canonical full check
bun run test:satellite-network-blueprint       # the new integration test
```

Each step's exit code gates the next. Acceptance is reached when all four green on Windows AND POSIX (the planning brief's done means asserts both). Run on a clean fixture state (`bun run clean:state` first — it wipes hook-state, which is what the integration test wants).

# Risks

1. **Coordination-ask race.** Implementation files asks against five upstream leaves in Step 0; if any of those leaves are mid-implementation themselves, the ask might not land in time for Step 5's fixture to use the new schema fields. Mitigation: the asks are filed as schema-only edits (no code), which are low-conflict; if a leaf stalls, the integration-test fixture stubs the affected schema field with a fixture-local override and the runbook documents that the fixture-mode override does not relax the production contract.

2. **`/pbn-approve` direct invocation of `resolveCheckpointGate` may break the existing trust boundary.** The host-codebase precedent for resolving the gate is exclusively `userprompt-controls.ts:89`. If a future framework change adds a check like "gate can only be resolved during a UserPromptSubmit context," the PBN shim breaks. Mitigation: write a single integration test (`test-pbn-approve-trust-boundary.ts` under `.claude/hooks/tests/`) that invokes the shim and asserts the gate clears AND `state.md` syncs AND `advancePhase` runs. Land this test in the same PR as the `/pbn-approve` skill so any future regression in the trust boundary surfaces immediately.

3. **Meta-create-blueprint may emit non-schema-strict frontmatter.** The skill's template (line 248-264 of `meta-create-blueprint/SKILL.md`) emits per-phase keys including `output-type` and `deliverable-path`, which are NOT in `.claude/schemas/blueprint.schema.yaml`'s allowed per-phase keys. Step 2 verification will fail. Mitigation: read `meta-create-blueprint`'s template + generation logic before Step 2 starts; if it emits unsupported keys, file a coordination ask against `meta-create-blueprint` to demote those keys to prose. Time-box this to one day; if the meta-skill is too entangled, escalate to the user about whether a hand-authored manifest is acceptable for this leaf only (it would violate the Skill Creation Standard, which is why escalation is required).

4. **`hash-canonical` line-ending normalization on Windows.** Bun on Windows reads files with native CRLF if `fs.readFile` is used with default encoding. The helper must strip the BOM if present and convert CRLF → LF before hashing. Add a Windows-specific test case that writes a file with CRLF line endings and asserts the hash matches the LF version.

5. **Fixture wall-clock on Windows.** Real `dev-build-astro` plus 5 sites can take 5-10 minutes per integration-test pass on Windows due to slower file I/O. CI policy says "nightly + on-demand via PR label" (Decision #12). Mitigation: factor the integration test into stages — Stage A runs without `dev-build-astro` (uses a stub builder) covering everything except phases 9/10 (15 minute target); Stage B runs the full real build (60+ minutes). PR-label trigger picks Stage A by default; nightly runs Stage B. Document both stages in the runbook.

6. **`network_concurrency_cap` missing from current schema.** The orchestrator wrapper that schedules parallel phases needs this throttle, but it doesn't exist in the schema yet (Step 0 ask). If the implementer reaches Step 5 before the ask is honored, the integration-test fixture has 5 sites × 4 parallel phases = up to 20 concurrent Tasks, which may exhaust framework runtime resources. Mitigation: the precondition script in Step 1 reads the throttle with a default of 4 if the field is absent from the config. The test fixture explicitly sets `network_concurrency_cap: 3` to keep the fan-out tractable.

7. **Force-reset archive directory naming collision.** Multiple `08-audit.failed.event-<N>/` directories accrue per site over a network lifetime. The `<N>` is the ledger `phase_log` event index, which is monotonic per network. Mitigation: enforce in the `/pbn-resume` shim that `<N>` is read from the ledger atomically (read → archive → append-event-log) so two simultaneous force-resets never collide. Add an integration-test case that invokes force-reset twice on different sites in the same fixture run.

8. **`/pbn-help` model-invocation policy.** The planning brief permits `/pbn-help` to keep `disable-model-invocation: false` (so the model can print the reference). Risk: if the model invokes `/pbn-help` opportunistically during arbitrary conversations, it adds context-window cost for no operator benefit. Mitigation: ship `/pbn-help` with `disable-model-invocation: true` like the others; if operator UX feedback says they want the model to surface it, flip in v1.1.

9. **Coordination-ask audit registry parsing.** The audit assertion in Step 5 parses the Coordination Ask Registry from `planning/plan.md`. Markdown table parsing is brittle; if a planner edits the table to add a column or breaks alignment, the audit silently skips rows. Mitigation: convert the registry to a sibling `.json` artifact at `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` that the planning plan references; the integration test reads JSON. The plan's table stays for human readability; the JSON is the machine-readable source of truth. This is a planning-brief addendum, not an implementation drift.

10. **Stable-window debounce ownership.** The planning brief says the debounce lives in "the orchestrator wrapper, not the manifest" (line 167). Concretely: that wrapper is `cast-pbn-status-report` itself (it gets called once per ledger transition; it batches internally before emitting HTML). This is a coordination ask against Leaf 13 (Step 0 row 4). Risk: if Leaf 13's implementation puts the debounce *outside* the skill (e.g., in a runner script), the orchestrator integration shifts. Mitigation: file the ask with the explicit constraint "debounce lives inside the skill body so any caller — orchestrator wrapper, `/pbn-status`, future automation — gets the same debounce semantics for free."

# Simpler Alternative

If implementation pressure forces a v0.5 cut, ship in this reduced shape:

- Steps 0-4 unchanged (asks, hash-canonical, manifest, ten skills, runbook).
- Step 5 fixture reduced: 3-site fixture instead of 5. Drop the byte-different-semantically-identical assertion (still ship `hash-canonical` normalization, just don't assert it cross-platform). Drop the `--from-phase --confirm-reset` integration-test case (still ship the skill flag, manually validate). Drop the partial-deploy recovery test.
- Step 6 acceptance reduced: skip Windows runs in CI; ship Windows as a manual smoke test in the runbook.
- Defer the coordination-ask audit assertion to v1.1; ship the registry but not the audit step.
- Defer the trust-boundary regression test (Risk #2) to v1.1; manually validate `/pbn-approve` in v0.5.

What I do NOT recommend cutting:

- The `hash-canonical` helper itself (without it, idempotency isn't testable on any case).
- The `meta-create-blueprint` route (Skill Creation Standard violation if hand-authored).
- The frontmatter strict-diff verification (without it, the manifest may ship with unsupported keys that fail downstream).
- The ten user-invocable skills (without all ten, the operator surface has gaps that the runbook can't paper over).

# Checklist

## Workstream A — Coordination asks (Step 0; runs first)

- [ ] File ask against Leaf 1: `gate_opened_at` (top-level ledger), `halt_reason` (per-site ledger).
- [ ] File ask against Leaf 1: `strategy.audit_evidence_ttl_days` (config schema), `network_concurrency_cap` (config schema).
- [ ] File ask against Leaf 9: `network_audit_completed_at` in `09-network/network-deploy-readiness.json` rollup.
- [ ] File ask against Leaf 13: stable-window debounce inside skill body; STATUS.html header includes ten-command reference + `/pbn-help` link.
- [ ] File ask against Leaf 15: programmatic invocation entry-point preserved for `/pbn-drip` pass-through.
- [ ] File ask against Leaf 16: three sub-modes (`stage1`, `stage2`, `abort`) + status-report regeneration on every stage transition.
- [ ] File ask against `meta-create-blueprint` (only if Step 2 verification fails): demote unsupported per-phase keys to prose.
- [ ] Convert Coordination Ask Registry to `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` (machine-readable source of truth) and reference it from `planning/plan.md`.
- [ ] Confirm each upstream PR has at least merged its schema edit before advancing to Step 1.

## Workstream B — `hash-canonical` helper

- [ ] Author `.claude/hooks/infrastructure/hash-canonical.ts` exposing `hashCanonicalContent(buffer, ext)` and `hashCanonicalPath(path)`.
- [ ] Export `sortValue` and migrate `cast-pbn-status-report/scripts/lib/hash.ts` to import it (DRY pass).
- [ ] Author `.claude/hooks/tests/test-hash-canonical.ts` covering JSON sort-order, YAML sort-order, Markdown trailing-whitespace, line-ending normalization (LF, CRLF, CR), `.bin` raw fallback, BOM strip, Windows CRLF case.
- [ ] Wire the new test into `hooks:selftest` script in `package.json`.
- [ ] Author `.claude/workflow/scripts/satellite-network-phase-precondition.ts` with `shouldRunPhase(phase, site)` calling `hashCanonicalPath`.
- [ ] Author the static phase-input map at `.claude/workflow/scripts/satellite-network-phase-inputs.json` (deriving from the handoff JSON in Step 2).
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:selftest`; both pass.

## Workstream C — Handoff JSON + manifest generation

- [ ] Author `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json` with the locked 16-phase array, description ≥ 20 chars, version 1.0.0, prerequisites in handoff (not frontmatter), `outputs.deliverable_path` and `outputs.log_path`.
- [ ] Verify every `phases[*].skill` reference resolves to a skill in `D-merge` state (read `issues/satellite-network/SERIES.md`).
- [ ] Spawn `meta-create-blueprint` via Task subagent with `$ARGUMENTS=<handoff-path>`.
- [ ] Capture meta-skill execution log into the implementation Review Addendum.
- [ ] Verify manifest exists at `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Verify manifest is 50-200 lines.
- [ ] Verify frontmatter contains only schema-allowed top-level keys (assert via a small TypeScript guard script).
- [ ] Verify phase 1 row: `skill: manual` + `actor: system` + `checkpoint: false`.
- [ ] Verify phase 13 row: `skill: manual` + `actor: user` + `checkpoint: true`.
- [ ] Verify no `lifecycle:`, `handoffs:` (top-level), `prerequisites:` (top-level), `deliverable-path:` (per-phase), `output-type:` (per-phase) keys.
- [ ] Run `bun run skills:scan --json`; report no blueprint validation errors.

## Workstream D — Ten user-invocable PBN skills

- [ ] Author `.claude/skills/pbn-status/SKILL.md` (intent_id: `status`).
- [ ] Author `.claude/skills/pbn-resume/SKILL.md` (intent_id: `resume`) + `data/phase-deliverable-map.json` + `scripts/force-reset.ts`.
- [ ] Author `.claude/skills/pbn-approve/SKILL.md` (intent_id: `approve`) + `scripts/resolve-gate.ts` invoking `resolveCheckpointGate({action:'approve'})`.
- [ ] Author `.claude/skills/pbn-reject/SKILL.md` (intent_id: `reject_or_halt`) + `scripts/resolve-gate.ts` with branching by argument.
- [ ] Author `.claude/skills/pbn-drip/SKILL.md` (intent_id: `drip`).
- [ ] Author `.claude/skills/pbn-teardown/SKILL.md` (intent_id: `teardown`, sub-mode `stage1`).
- [ ] Author `.claude/skills/pbn-teardown-stage2/SKILL.md` (intent_id: `teardown`, sub-mode `stage2`).
- [ ] Author `.claude/skills/pbn-teardown-abort/SKILL.md` (intent_id: `teardown`, sub-mode `abort`).
- [ ] Author `.claude/skills/pbn-mark-handoff/SKILL.md` (intent_id: `mark_handoff`).
- [ ] Author `.claude/skills/pbn-help/SKILL.md` (no intent_id; documentation-only). Ship with `disable-model-invocation: true` per Risk #8.
- [ ] Each state-changing skill declares both `user-invocable: true` and `disable-model-invocation: true` in frontmatter.
- [ ] Each state-changing skill declares `intent_id: <foundation_id>` in frontmatter.
- [ ] Each state-changing skill performs ledger-state-precondition validation before any side effect.
- [ ] Author `.claude/hooks/tests/test-pbn-approve-trust-boundary.ts` per Risk #2; wire into `hooks:selftest`.
- [ ] Run `bun run skills:scan` clean.

## Workstream E — Runbook

- [ ] Author `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` with all sections from the planning brief Workstream D checklist.
- [ ] Compile per-phase failure-mode table by reading each upstream leaf's Risks section.
- [ ] Document the entry-point flow: `/admin-activate-workspace seo` → `/admin-select-blueprint satellite-network` → phase 1 prompts for the per-network config.
- [ ] Document fixture-replay command (Stage A and Stage B per Risk #5).
- [ ] Document the `--from-phase --confirm-reset` envelope (archive location, refusal conditions).
- [ ] Run `bun run hooks:verify-mojibake` clean.

## Workstream F — Integration-test fixture

- [ ] Author `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/network-config.site-mode.json`.
- [ ] Author `.../network-config.network-mode.json`.
- [ ] Author per-leaf seeds under `seeds/`.
- [ ] Author `stubs/fixture-deployer.ts`, `stubs/fixture-domain-purchaser.ts`, `stubs/fixture-browser-core.ts`, `stubs/fixture-clock.ts`.
- [ ] Author `assertions/coordination-ask-audit.ts` reading the `.json` registry.
- [ ] Author `assertions/frontmatter-strict.ts`.
- [ ] Author `assertions/stable-window-debounce.ts`.
- [ ] Author `assertions/byte-different-semantically-identical.ts`.
- [ ] Author `assertions/force-reset-envelope.ts` (archive-not-delete; live-state refusal; ledger phase_log entry).
- [ ] Author `assertions/gate-staleness.ts` (clock advance past TTL; refusal text).
- [ ] Author `assertions/lifecycle-isolation.ts` (no manifest phase invokes drip/teardown).
- [ ] Author `assertions/partial-deploy-recovery.ts`.
- [ ] Author `assertions/per-site-rejection.ts`.
- [ ] Author `assertions/multi-site-simultaneous-halt.ts`.
- [ ] Author `assertions/discoverability.ts` (`/pbn-help` prints reference).
- [ ] Author `assertions/approval-mode-independence.ts` (gate fires regardless of `approval_mode`).
- [ ] Author `assertions/idempotency-with-input-change.ts` (modify persona for site-2; only persona-consuming phases re-run for site-2).
- [ ] Author `assertions/foundation-init-no-divergent-reinit.ts`.
- [ ] Author runner at `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.
- [ ] Wire into `package.json` as `test:satellite-network-blueprint`.
- [ ] Add to `framework:verify` chain.
- [ ] Implement Stage A / Stage B split per Risk #5.

## Workstream G — Acceptance

- [ ] `bun run hooks:typecheck` green.
- [ ] `bun run hooks:selftest` green (includes `hash-canonical` test, `pbn-approve` trust-boundary test).
- [ ] `bun run framework:verify` green.
- [ ] `bun run test:satellite-network-blueprint` green from a clean state (`bun run clean:state` first).
- [ ] All twenty integration-test cases (Workstream G of planning brief) green.
- [ ] All sixteen Acceptance Criteria from `planning/plan.md` satisfied.
- [ ] Stage B (real `dev-build-astro`) green at least once, even if behind a PR label.
- [ ] Windows + POSIX both green.

## Workstream H — Implementation hygiene

- [ ] No new top-level files outside the directories named above.
- [ ] Implementation log appended to `implementation/plan.md`'s Review Addendum.
- [ ] Coordination Ask Registry rows updated in same PR if any new asks were filed during implementation.
- [ ] On completion, advance issue root from `I-draft` to `I-synth` (after rebuttal round) → `I-ready` (after implementation synthesis approval).

## Rebuttal Addendum

Codex's independent implementation position is overwhelmingly convergent with mine. Both positions agree on: meta-create-blueprint as the only blueprint-authoring path, schema-strict frontmatter, ten user-invocable PBN wrappers under `.claude/skills/pbn-*/SKILL.md` (no `.claude/commands/` tree, no `/pbn-init`), `hash-canonical.ts` at `.claude/hooks/infrastructure/`, `disable-model-invocation: true` on every state-changing wrapper, `intent_id` binding, `resolveCheckpointGate({action})` as the approve/reject integration point, schemas-before-wrappers ordering, fixture last with fake external services and real ledger/gate semantics, and force-reset as archive-not-delete with live/handed-off refusal. Where Codex's framing is sharper, I concede; where mine is sharper on execution sequencing or test concreteness, those should survive synthesis.

### Concessions to Codex

1. **Implementation synthesis must rewrite `implementation/plan.md` into the execution contract before any code lands — and my position should have flagged this as a hard gate, not assumed it.** Codex's Recommended Direction #1 and Risk #1 are correct. The current `implementation/plan.md` is the placeholder scaffolded during P-draft and contains no inherited intent, ordered steps, target surfaces, regression checklist, verification commands, or rollout notes. The consult-issue synthesis pass IS where that rewrite happens, but my position implicitly assumed the rewrite without making it a discrete checklist gate. Concession: add a Workstream A.0 item: "Implementation synthesis rewrites `implementation/plan.md` from this position, Codex's position, and both rebuttals — populating Inherited Intent Snapshot, Implementation Scope, Non-Goals, Deliverables, Complexity Posture, Risks, Ordered Execution Structure, Review Addendum, Regression Checklist, Rollout Notes, Done Means — before `implement-issue` runs against it." Issue root stays at `I-synth` until that rewrite is approved, then advances to `I-ready`.

2. **The `/pbn-approve` trust-boundary regression test must assert that a later-phase spawn is refused while the gate is unresolved, not only that approval clears the gate.** Codex's Risk #2 verification is more thorough than mine. My `test-pbn-approve-trust-boundary.ts` covers the approve-then-clear path; Codex's framing also covers the negative path: while the gate is pending, any attempted Task spawn for phase 14+ must be refused by the existing `checkpoint-gate.ts` enforcement (priority 12, critical-blocking). Concession: extend the regression test to assert: (a) approve clears the gate AND advances phase; (b) reject-with-stop freezes the network AND `checkpoint-gate.ts` continues to block spawns until the operator types `RESUME`; (c) attempted spawn for phase 14 while gate.status is `awaiting_user` is denied with the existing enforcement message. Land all three assertions in the same PR as the wrapper.

3. **`hash-canonical` tests must include "meaningful content changes ⇒ different hash" cases for every dispatched format, not just the `.bin` raw fallback.** Codex's Risk #5 verification names this gap. My test list covers byte-different-semantically-identical (same hash) but only implicitly covers semantically-different (different hash) for `.bin`. Concession: add explicit positive cases for JSON (change a value while preserving key order ⇒ different hash), YAML (same), Markdown (change a paragraph while preserving trailing whitespace pattern ⇒ different hash). Without these, the helper could pass the "same content different bytes" tests by always returning a fixed hash, and the test suite would not catch it.

4. **The fixture must use real ledger writes and real checkpoint-gate state; only external services get mocked.** Codex's Risk #6 mitigation is sharper than mine. My position uses real `dev-build-astro` (planning Decision #11) but is less explicit about ledger and gate state. Concession: the fixture's stubs/mocks list is exactly four — `fixture-deployer.ts` (CF Pages API), `fixture-domain-purchaser.ts` (CF Registrar API), `fixture-browser-core.ts` (browser-core network calls for dilutor verification), and `fixture-clock.ts` (deterministic time advancement for TTL tests). Everything else — manifest parsing, handoff shapes, wrapper preconditions, ledger reads/writes, `setCheckpointGate`/`resolveCheckpointGate` calls, `cast-pbn-status-report` invocation — runs against the real framework. Failures must name the phase, wrapper, ledger path, and expected state transition (Codex's verification phrasing).

### Where my position is sharper and should survive synthesis

1. **Coordination-ask sequencing as a discrete Step 0, not a checklist co-equal.** Codex's checklist line "Add or coordinate schema support for every new config and ledger field before use" is correct in spirit but lives mid-list, alongside dozens of other items. The consequence Codex doesn't surface: filing the asks at the *end* of implementation (after manifest generation) makes the integration test fail on first run because the fixture imports schema fields that don't exist yet. My position elevates this to a discrete first step with an explicit gate ("Implementation does not advance to Step 1 until each upstream PR has at least merged the schema edits to its branch"). Synthesis should preserve the discrete-step framing plus my fixture-local-override fallback for stalled upstream leaves.

2. **`hash-canonical`'s caller is named explicitly: `.claude/workflow/scripts/satellite-network-phase-precondition.ts`.** Codex's Recommended Direction #3 says the helper should be "usable by orchestrator-side tests and per-phase checks" but does not name the per-phase-check file. Without naming the caller, the helper risks shipping as premature abstraction — a function with tests but no production consumer. My position locates the consumer concretely. The static phase-input map at `.claude/workflow/scripts/satellite-network-phase-inputs.json` is the same idea: a named, direct-authored data file that the runtime reads, derived from the handoff JSON but kept as a one-way dependency so the runtime never re-reads the handoff.

3. **Meta-create-blueprint may need a coordination ask if its template emits non-strict frontmatter — with an explicit escalation path.** Codex's Risk #4 says "validate generated frontmatter against the schema." That catches the symptom. My position names the cause: meta-create-blueprint's documented frontmatter contract (line 256 of its SKILL.md) lists `output-type` and `deliverable-path` as per-phase keys, neither of which appears in `.claude/schemas/blueprint.schema.yaml`'s allowed set. If the meta-skill emits these, Step 2 verification fails, and the fix is a coordination ask against `meta-create-blueprint` to demote them to prose — NOT a hand-edit (which violates the Skill Creation Standard). My position pre-flags this and time-boxes it to a single day with an explicit escalation question to the user. Synthesis should keep this branching path because the meta-skill drift is the most plausible Step 2 blocker.

4. **Coordination Ask Registry should ship as a sibling `.json` artifact, not parsed from the Markdown table.** Codex's checklist item "Verify ... coordination-ask audit" doesn't address how the audit reads the registry. My Risk #9 surfaces that Markdown table parsing is brittle (column reorderings or alignment breaks silently skip rows) and proposes `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` as the machine-readable source of truth, with the planning plan referencing it. Synthesis should adopt this — the cost is a 50-line JSON file, the benefit is an audit that fails loud instead of silently passing.

5. **Stable-window debounce lives inside the `cast-pbn-status-report` skill body, not in a separate orchestrator-side helper.** Codex's Recommended Direction #6 says debounce belongs "in the wrapper/orchestrator layer that observes ledger transitions, not in the blueprint frontmatter." That phrasing leaves ambiguity: does the debounce live in a per-blueprint orchestrator script (proliferation risk — one per blueprint) or inside the status-report skill (single-site, reused by every caller)? My position is sharper: inside the skill, so `/pbn-status`, the per-phase trigger, the regeneration-on-ledger-transition trigger, and any future automation all get the same debounce semantics for free. Synthesis should adopt the skill-internal placement. The coordination ask against Leaf 13 (Step 0 row 4) carries this constraint explicitly.

6. **Stage A / Stage B fixture split for Windows wall-clock.** Codex's checklist line "Run `bun run framework:verify` or record the specific blocker" is operationally correct but does not address that real `dev-build-astro` × 5 sites takes 5-10 minutes per pass on Windows. My Risk #5 introduces Stage A (stub builder, ~15 minutes; runs on every PR) vs Stage B (real Astro build, 60+ minutes; runs nightly or via PR label) so the PR-label-gated CI policy from planning Decision #12 is actually achievable. Synthesis should preserve the split.

7. **DRY pass on the existing `cast-pbn-status-report/scripts/lib/hash.ts` helpers.** Codex doesn't surface that `sortValue` and `stableJson` already exist in the satellite-network surface. Without the DRY pass, we ship `hash-canonical.ts` alongside a near-duplicate, and the two helpers can drift. My position migrates the existing helpers to import from `hash-canonical`, keeping a single source of truth. Synthesis should keep this migration line.

8. **`/pbn-help` ships with `disable-model-invocation: true`, not the planning-brief's discretionary phrasing.** Codex's checklist line "Mark every state-changing wrapper `disable-model-invocation: true`" is correct but does not address `/pbn-help`. My Risk #8 and Workstream D recommend shipping `/pbn-help` as `disable-model-invocation: true` to match operator-only convention; flip in v1.1 only if operator UX requests it. Synthesis should adopt the conservative default.

### Adjustments to my position

Codex surfaces three things I should revise in my own independent position:

- **My Workstream A item "Convert Coordination Ask Registry to ... `.json`" should be a Step 0 *prerequisite*, not a parallel item.** The integration-test fixture in Step 5 reads the registry; if the JSON conversion is not done by the time Step 5 starts, the audit assertion has no input.
- **My Workstream H item "On completion, advance issue root from `I-draft` to `I-synth` (after rebuttal round) → `I-ready`"** should explicitly reference Codex's Risk #1 fix: the `I-synth → I-ready` advancement requires that `implementation/plan.md` has been rewritten into the execution contract during synthesis, not just that the synthesis text exists somewhere.
- **My Step 6 acceptance command list should add `bun run skills:scan --json` as a discrete step** — Codex's checklist names it explicitly, and `framework:verify` includes it but the discrete invocation is more diagnostic if it fails.

### What synthesis should adopt

A combined plan that is strictly stronger than either consultant alone:

- **Codex's framing**: implementation synthesis as a hard rewrite gate before code; trust-boundary regression test covers both gate-clear and spawn-refused-while-pending; `hash-canonical` tests include semantically-different positive cases; fixture mocks are exactly four (deployer, domain purchaser, browser-core, clock) and everything else is real.
- **Claude's framing**: Step 0 coordination asks as discrete first gate with named upstream targets and fixture-local fallback; `hash-canonical` caller named at `.claude/workflow/scripts/satellite-network-phase-precondition.ts` with the static phase-input map; meta-create-blueprint escalation path if its template drifts; Coordination Ask Registry as sibling `.json`; debounce inside `cast-pbn-status-report` body; Stage A / Stage B fixture split for Windows wall-clock; DRY pass on existing `sortValue`/`stableJson`; `/pbn-help` ships with `disable-model-invocation: true`.

### What I am not conceding

Codex's Simpler Alternative drops the "byte-different-semantically-identical" assertion, the `--from-phase --confirm-reset` integration-test case, the partial-deploy recovery test, and the multi-site-simultaneous-halt test from the v0.5 cut. Codex itself recommends *not* taking that narrower path "unless implementation time becomes the limiting factor." My Simpler Alternative makes the same recommendation in the same shape, so this is convergence, not disagreement. But on one item I push back: the byte-different-semantically-identical assertion is the *only* test that proves `hash-canonical` normalization works in practice. Without it, the helper's normalization could be subtly broken (e.g., `JSON.stringify` without key sort), and the v0.5 cut would discover this only at v1 acceptance. Recommendation: even in v0.5, keep ONE byte-different-semantically-identical assertion (re-serialize `persona.json` for site-1 with reverse key order; assert no re-runs trigger). The other three assertions can be deferred; this one cannot, because it is the sole runtime proof of `hash-canonical`'s contract.

### Net implementation position after rebuttal

The merged execution path is:

```text
A.0 Implementation synthesis rewrites implementation/plan.md as execution contract
        |
        v
A.1 Convert Coordination Ask Registry to .json + ship under
    .claude/workspaces/seo/satellite-network/coordination-ask-registry.json
        |
        v
Step 0 — Coordination asks land in upstream PRs (schemas first; the rest can trail)
        |
        v
Step 1 — hash-canonical helper + tests (positive + negative cases per format)
       + caller at .claude/workflow/scripts/satellite-network-phase-precondition.ts
       + DRY migration of cast-pbn-status-report/scripts/lib/hash.ts
        |
        v
Step 2 — Handoff JSON + meta-create-blueprint spawn + frontmatter strict-diff verification
       (with explicit meta-skill escalation path if the template emits non-strict keys)
        |
        v
Step 3 — Ten user-invocable PBN skills + scripts/resolve-gate.ts shim
       + test-pbn-approve-trust-boundary.ts (gate-clear AND spawn-refused-while-pending)
       + /pbn-help ships disable-model-invocation: true
        |
        v
Step 4 — Runbook (entry-point flow, force-reset envelope, per-phase failure-mode table,
        Stage A / Stage B fixture-replay)
        |
        v
Step 5 — Integration fixture: real manifest parsing, real handoff shapes, real wrapper
        preconditions, real ledger writes, real checkpoint-gate state. Mocks: deployer,
        domain purchaser, browser-core, clock. Stage A (stub builder, PR-label) +
        Stage B (real Astro, nightly).
        |
        v
Step 6 — Acceptance: hooks:typecheck → hooks:selftest → skills:scan --json → framework:verify
        → test:satellite-network-blueprint, all green on Windows + POSIX.
```

All eight execution risks I logged plus all six of Codex's risks survive in the merged plan. No item ends `User choice required`. The phase is ready for implementation synthesis to rewrite `implementation/plan.md` from these merged inputs.

### Round 2: Response to Codex's Rebuttal Addendum

The user has explicitly requested a deeper-debate round, which is the only sanctioned trigger to break the one-rebuttal-round limit. I have read `implementation/codex.md` lines 152-219 (Codex's rebuttal addendum). Codex raises seven points; three are binding host-codebase corrections that I verified directly against the live code, and the remaining four are framing improvements where Codex's reading is sharper than mine. The Round 2 net is overwhelmingly convergent — six concessions plus three pushback refinements that tighten Codex's tighter contracts further.

#### Concessions (verified against live code)

1. **Skill prefix correction is binding — rename `pbn-*` to `admin-pbn-*`.** Verified directly against the live registry: `.claude/hooks/infrastructure/skill-registry.ts:61` declares `SKILL_NAME_PATTERN = /^(admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+$/`; `findSkillFiles:93` filters every directory through `isValidSkillName(entry.name)` before adding its `SKILL.md` to the registered set. A literal `.claude/skills/pbn-status/SKILL.md` directory would land on disk but be silently excluded from the registry — invisible to `bun run skills:scan --json`, invisible to `getSkillByName('pbn-status')`. The fact that `.claude/hooks/validation/skill-naming.ts` is advisory-only and skips non-prefixed names without warning (line 213-215, "Skip skills without a valid prefix (external/custom skills)") is a head-fake: the validator doesn't block the *write*, but the registry doesn't *register* the skill either, so the operator can never invoke it. Codex is right; my position repeated the planning-brief shape without verifying registration. Concession: rename all ten skills to `admin-pbn-*` (the `admin` prefix matches their operator-only character: `admin-pbn-status`, `admin-pbn-resume`, `admin-pbn-approve`, etc.). Each declares `aliases: [pbn-status]` etc. so the canonical name is registry-valid AND any code that resolves `pbn-status` through `aliasMap` (line 173-181, 219-222) finds the canonical skill. The Operator Intent Vocabulary (`status`, `resume`, `approve`, ...) is unchanged; the Coordination Ask Registry rows reference `intent_id` not skill names; the planning brief's UX target (`/pbn-status` slash command) is preserved IF aliases expose user slash commands in the runtime. If aliases do not (Codex flagged this as uncertain and so do I), the operator UX falls back to `/admin-pbn-*` — still acceptable per the foundation README's vocabulary contract, which is intent-based not literal-string-based.

2. **Coordination-ask gating splits into two distinct gates — manifest generation is not blocked on schema asks merging.** Codex's diagnosis is correct: the manifest's frontmatter does not contain the new schema fields (`gate_opened_at`, `audit_evidence_ttl_days`, `network_audit_completed_at`, `halt_reason`, `network_concurrency_cap`). Those fields are runtime-read by wrappers and the integration fixture, not by the manifest itself. So the manifest can be generated through `meta-create-blueprint` while the schema asks are still in upstream branches. My Step 0 over-serialized this. Concession: refactor as follows:
   - **Pre-manifest gate (was Step 0)**: file the coordination asks; verify the handoff JSON does not require any unsupported frontmatter; lock the v1 strict-Markdown-parsable shape of the registry (see point #6 below).
   - **Pre-wrappers-and-fixture gate (new)**: schema asks must be merged (or locally satisfied via fixture-only override) before Step 3 (wrappers) and Step 5 (fixture) start. Step 1 (`hash-canonical`) and Step 2 (manifest) can proceed in parallel with the schema asks landing.

   This makes the dependency graph match reality: `meta-create-blueprint` is independent of the schema fields; wrappers and fixture are not.

3. **Shim boundary tightens — `hook-state.ts` imports limited to `getCheckpointGate`/`resolveCheckpointGate`; PBN ledger I/O lives in PBN-owned helpers.** Verified: `readLedger` is not exported anywhere in `.claude/hooks/` (Grep returned zero matches). My pseudocode in Step 3 imported it as if it existed. Concession: split the shim into two cleanly-separated layers. The framework-side import is exactly two symbols: `getCheckpointGate, resolveCheckpointGate` from `.claude/hooks/infrastructure/hook-state`. The PBN-side helpers (read network ledger, read network-deploy-readiness rollup, read PBN config, write `gate_opened_at`, write per-site `halt_reason`) live in a PBN-owned helper at `.claude/skills/admin-pbn-approve/scripts/pbn-ledger.ts` — or, if shared across the four state-changing approve/reject/resume wrappers, at `.claude/workspaces/seo/satellite-network/scripts/pbn-ledger.ts` (sibling-umbrella placement, since the helper is satellite-network-specific not generic). The wrappers compose: PBN-side preflight (audit TTL check, ledger read) → framework-side gate resolution (`resolveCheckpointGate({action:'approve'})`) → PBN-side post-write (`gate_opened_at` ledger record). Each layer's imports are auditable; no surprise re-exports.

4. **Debounce stays in the orchestrator wrapper, NOT the renderer.** Verified: planning brief line 31 explicitly states "Implementation detail owned by the orchestrator wrapper, not the manifest." My Round 1 framing relocated the debounce to "inside `cast-pbn-status-report` skill body" — that is a third location distinct from both the manifest AND the wrapper. Codex's argument is correct: `cast-pbn-status-report` is a deterministic renderer with content-hash no-op behavior; making it debounce-by-default breaks direct `/pbn-status` operator invocations (the operator wants the *current* state immediately, not a coalesced echo of the most recent transition burst) and breaks unit tests that invoke the renderer expecting deterministic immediate output. Concession: the debounce lives in the satellite-network orchestrator wrapper (the same wrapper that schedules phases and invokes `cast-pbn-status-report` after ledger transitions). The renderer stays deterministic and immediate when called directly. The coordination ask against Leaf 13 (Step 0 row 4) drops the "stable-window debounce inside the skill body" requirement and keeps only "STATUS.html header includes the ten-command reference and a `/admin-pbn-help` link" plus "atomic-write supports rapid-succession invocation." If a future Leaf 13 maintainer wants a debounce mode, that's an explicit `--debounce` argument, not the default behavior.

5. **Bounded post-generation repair on `meta-create-blueprint` output is acceptable, with audit-log discipline.** Codex's pragmatic reading is right: the Skill Creation Standard says blueprints are *generated through* the meta-skill, not that the generated bytes are sealed against any subsequent edit. A narrow post-generation strip that removes schema-invalid keys (e.g., `output-type`, `deliverable-path`) is acceptable IF the artifact is still traceably produced by the meta-skill. Concession with one tightening: the implementation log MUST record (a) the meta-skill execution log path; (b) the strip diff (literal byte diff between generator output and final committed manifest); (c) the reason each stripped key was removed (cite the schema rule). If those three are recorded in the implementation Review Addendum, the "traceably produced" claim is intact. The escalation to the user is reserved for the case where (i) the handoff was iterated and re-run, (ii) the strip-diff is non-narrow (e.g., generator emits whole sections that don't fit the schema, not just stray keys), AND (iii) the coordination ask against `meta-create-blueprint` cannot be satisfied within this issue's PR.

6. **Drop the parallel `.json` registry; use a strict Markdown parser.** Codex is right that adding `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` is a parallel-primitive addition the planning brief did not bless. The brief locked the inline table in `planning/plan.md` as source of truth. Concession: keep the inline Markdown table. Make the audit's parser strict in three ways: (a) it asserts the literal column header is `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` (regex match, not contains); (b) every data row has exactly six pipe-separated cells (regex `/^\| \d+ \| .+ \| .+ \| .+ \| .+ \| .+ \|$/`); (c) any deviation in column count, header, or alignment fails the audit LOUD with the line number of the first malformed row. This delivers the same audit determinism I wanted from the `.json` artifact, without inventing a parallel source of truth. If a future synthesis judge intentionally wants machine-readable, that's a deliberate planning update; v1 keeps inline.

7. **Precondition-evaluator placement splits into generic helper + sibling-umbrella config.** Codex's host-fit concern is correct: `.claude/workflow/scripts/` does host workflow runners (verified via package.json: `contracts-verify.ts`, `git-executor.ts`, `generate-skill-deps.ts`), but a *blueprint-specific phase-input map* under workflow scripts becomes a third placement lane for what is really blueprint-specific data. Concession: split into two artifacts.
   - Generic helper at `.claude/hooks/infrastructure/phase-precondition.ts` exposing `shouldRunPhase(phaseInputs: string[], lastHashes: string[]): Promise<boolean>` — pure, blueprint-agnostic, callable by any future blueprint that wants idempotency.
   - Satellite-network-specific phase-input map at `.claude/workspaces/seo/satellite-network/phase-input-map.json` — sibling-umbrella placement matching the existing `schemas/`, `examples/`, `per-site-template/` siblings under the same umbrella.
   - The orchestrator runtime invokes `shouldRunPhase(loadPhaseInputs('satellite-network', phase, site), readLedgerPhaseHashes(phase, site))`. The first argument resolves to the umbrella JSON; the helper has no satellite-network knowledge.

   This puts the cross-cutting helper alongside `phase-actor.ts` and `validate-phase-sequence.ts` (where Codex correctly identified runtime helpers belong) and the blueprint-specific data alongside the existing satellite-network sibling-umbrella artifacts (where blueprint-specific data already lives). No third placement lane.

#### Pushbacks (where Codex's rebuttal still needs refinement)

1. **On point #1 (skill-prefix rename): the alias-exposes-slash-command question must be answered before authoring all ten skills.** Codex flags "If aliases do not expose user slash commands in the target runtime, the plan must choose the valid `/admin-pbn-*` command names instead of shipping invisible `pbn-*` folders" — fine, but the implementation should not author all ten wrappers, ship them, then discover at fixture time that `/pbn-status` doesn't resolve. Add an implementation gate at Step 3.0: write *one* wrapper (`admin-pbn-status`) with `aliases: [pbn-status]`, run a smoke check (invoke `/pbn-status` in a test session; assert it resolves), then proceed with the remaining nine. If the smoke check fails, all ten ship as `/admin-pbn-*` from day one. This is a single-day verification, not a blocker.

2. **On point #5 (bounded post-generation repair): the strip MUST be subtractive only, never additive.** Codex's recommendation permits "narrow post-generation validation patch when the generated artifact is still traceably produced by the meta-skill and the patch only removes schema drift." I agree, with one constraint Codex doesn't surface: the strip must NEVER add or modify content, only remove schema-invalid keys. If the schema-strict rule forces content out of frontmatter (e.g., a `deliverable-path` value the generator emitted that actually belongs in prose), that content gets re-routed by re-running the handoff with prose-targeted inputs — never hand-injected into the manifest body post-generation. The audit-trail requirement (point #5 concession (a)-(c)) makes additive edits impossible to hide; the explicit "subtractive only" constraint makes them impossible to justify.

3. **On point #7 (placement): "skill-local wrapper scripts" is the wrong second option.** Codex's framing — "compare two placements: a generic infrastructure helper for phase hashing if the blueprint runtime will call it, or skill-local wrapper scripts if only the satellite-network wrappers call it" — proposes skill-local wrappers as a fallback. That is the wrong path because the precondition check is per-PHASE, not per-WRAPPER. PBN wrappers don't decide "should this phase re-run" — that decision happens in the orchestrator runtime during phase scheduling, before any wrapper is invoked. So skill-local placement is architecturally wrong; the right options are (a) generic infrastructure helper, or (b) generic infrastructure helper + blueprint-specific config in the sibling umbrella. My concession #7 above adopts option (b) precisely because option (a) alone leaves the satellite-network-specific phase-input data with no obvious home.

#### Net Round 2 implementation position

The merged plan adopts Codex's binding host-codebase corrections (skill-prefix rename, two-gate coordination-ask split, narrow `hook-state.ts` imports, debounce in orchestrator wrapper not renderer, bounded post-generation repair with audit log, no parallel `.json` registry, infrastructure-helper-plus-sibling-umbrella placement) plus my Round 1 additions in their tightened forms (Step 0 split into pre-manifest and pre-wrappers gates; `hash-canonical` caller named at the new generic-helper-plus-config placement; meta-create-blueprint escalation reserved for non-trivial generator drift; trust-boundary regression test covering both gate-clear and spawn-refused-while-pending paths; `hash-canonical` tests include both byte-different-semantically-identical and semantically-different-different-bytes cases for every dispatched format).

The merged execution path becomes:

```text
A.0 Implementation synthesis rewrites implementation/plan.md as execution contract
        |
        v
A.1 Pre-manifest coordination-ask gate
    - File asks against Leaves 1, 9, 13 (now without "debounce inside skill"), 15, 16
    - Verify handoff JSON requires no unsupported frontmatter
    - Lock the registry's strict-Markdown-parser format (column header + cell-count regex)
        |
        v
Step 1 — hash-canonical helper + tests (positive + negative cases per format)
       + DRY migration of cast-pbn-status-report/scripts/lib/hash.ts
        |
        v
Step 2 — Handoff JSON + meta-create-blueprint spawn + frontmatter strict-diff verification
       (with bounded subtractive-only post-generation repair if generator emits schema-
        invalid keys; audit log records strip diff; escalation only on non-trivial drift)
        |
        v
A.2 Pre-wrappers-and-fixture coordination-ask gate
    - Schema asks merged or locally satisfied via fixture-only override
    - phase-input-map.json staged at sibling umbrella
        |
        v
Step 3 — Ten admin-pbn-* user-invocable skills with aliases: [pbn-*]
       + Step 3.0 alias-smoke-check: write one skill, verify alias exposes /pbn-status,
         then either proceed with all ten or fall back to /admin-pbn-* command names
       + scripts/resolve-gate.ts shim importing only getCheckpointGate, resolveCheckpointGate
         from hook-state; PBN ledger I/O in scripts/pbn-ledger.ts (sibling-umbrella scope)
       + test-pbn-approve-trust-boundary.ts (gate-clear AND spawn-refused-while-pending)
       + admin-pbn-help ships disable-model-invocation: true
        |
        v
Step 3.5 — Generic phase-precondition helper at .claude/hooks/infrastructure/
         + satellite-network phase-input-map at sibling umbrella
         + debounce wrapper observes ledger transitions and invokes cast-pbn-status-report
           after the stable window; renderer stays immediate when called directly
        |
        v
Step 4 — Runbook (entry-point flow, force-reset envelope, per-phase failure-mode table,
        Stage A / Stage B fixture-replay, alias-smoke-check fallback documented)
        |
        v
Step 5 — Integration fixture: real manifest parsing, real handoff shapes, real wrapper
        preconditions, real ledger writes, real checkpoint-gate state. Mocks: deployer,
        domain purchaser, browser-core, clock. Stage A (stub builder, PR-label) +
        Stage B (real Astro, nightly).
        |
        v
Step 6 — Acceptance: hooks:typecheck → hooks:selftest → skills:scan --json
        → framework:verify → test:satellite-network-blueprint, all green on Windows + POSIX.
```

All twelve planning-phase forks remain resolved. The implementation-phase forks introduced by Codex's rebuttal resolve as: skill prefix → `admin-pbn-*` with aliases (`/admin-pbn-*` fallback if aliases don't expose slash commands); coordination-ask gates → two-gate split (pre-manifest, pre-wrappers); shim boundary → narrow `hook-state.ts` imports + PBN-owned helper for ledger I/O; debounce → orchestrator wrapper not renderer; meta-skill repair → bounded subtractive-only post-generation strip with full audit log; registry → inline table with strict-format parser; precondition placement → generic infrastructure helper + sibling-umbrella config. None require User choice required.

The phase is ready for synthesis.

## Addendum Log

- 2026-05-10: Independent implementation position written from `implementation/plan.md` (placeholder), `planning/plan.md` (synthesized planning brief), and `planning/claude.md` (Claude's planning consultant file with prior position and rebuttals). Did not read `implementation/codex.md` per the consult-issue protocol. Grounded in host-codebase reads of `.claude/skills/meta-create-blueprint/SKILL.md` (handoff JSON contract, frontmatter generation rules, 50-200 line bound), `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (manual-phase precedent and overall manifest shape), `.claude/skills/admin-select-blueprint/SKILL.md` and `.claude/skills/admin-project-status/SKILL.md` (user-invocable skill frontmatter shape), `.claude/hooks/infrastructure/hook-state.ts` lines 1184-1290 (`setCheckpointGate`/`getCheckpointGate`/`resolveCheckpointGate({action})` API), `.claude/hooks/userprompt/userprompt-controls.ts` line 89 (the only existing `resolveCheckpointGate` caller, via UserPromptSubmit text-matching), `.claude/skills/cast-pbn-status-report/scripts/lib/hash.ts` (existing `stableJson` and `sortValue` helpers — DRY-migration target), `package.json` (test infrastructure and `framework:verify` chain), `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (network_state and site_state enums already present; `gate_opened_at` and `halt_reason` net-new), `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` (closed `strategy` schema, `audit_evidence_ttl_days` and `network_concurrency_cap` net-new).
- Six-step ordered execution: Step 0 coordination asks → Step 1 `hash-canonical` helper + caller → Step 2 handoff JSON + meta-skill spawn + frontmatter strict diff → Step 3 ten user-invocable PBN skills → Step 4 runbook → Step 5 fixture → Step 6 acceptance.
- Three planning-brief gaps surfaced as implementation risks: (a) coordination-ask sequencing must run *before* manifest generation, not after; (b) `/pbn-approve` ↔ `resolveCheckpointGate` composition has no host-codebase precedent — recommend direct shim invocation since trust boundary is at the user-invocable invocation layer, paired with a regression test; (c) the orchestrator wrapper that calls `hash-canonical` is unnamed in the planning brief — locate it at `.claude/workflow/scripts/satellite-network-phase-precondition.ts`.
- Three host-codebase corrections to planning-brief paths: (a) hook tests live at `.claude/hooks/tests/test-<name>.ts`, NOT `.claude/hooks/__tests__/`; (b) Coordination Ask Registry should ship as a sibling `.json` artifact for the audit assertion to parse deterministically, not as a Markdown table parse target; (c) `/pbn-help` ships with `disable-model-invocation: true` (consistent with other operator-only wrappers; flip in v1.1 if operator UX requests).
- Ten implementation risks logged: coordination-ask race, `/pbn-approve` trust-boundary regression, meta-skill non-strict frontmatter, `hash-canonical` Windows CRLF normalization, fixture wall-clock on Windows, `network_concurrency_cap` default, force-reset archive collision, `/pbn-help` model-invocation policy, audit registry parsing brittleness, stable-window debounce ownership.
- Simpler v0.5 cut documented: 3-site fixture, drop byte-different-semantically-identical / force-reset / partial-deploy assertions, ship registry without audit step, defer trust-boundary regression test, manual Windows smoke. Do NOT cut: `hash-canonical` helper itself, `meta-create-blueprint` route, frontmatter strict-diff verification, ten user-invocable skills.
- 2026-05-10: Rebuttal addendum written from Codex's independent implementation position only (`implementation/codex.md` lines 1-150). Did not read Codex's rebuttal addendum (line 152 confirms it is still placeholder "Pending rebuttal..."). Conceded four substantive points: (a) implementation synthesis must rewrite `implementation/plan.md` as the execution contract before any code lands — added Workstream A.0 hard gate; (b) trust-boundary regression test must cover both gate-clear AND spawn-refused-while-pending paths; (c) `hash-canonical` tests must include positive (semantically-different ⇒ different hash) cases for JSON, YAML, Markdown — not only the implicit `.bin` case; (d) fixture mocks are exactly four (deployer, domain purchaser, browser-core, clock); ledger writes and checkpoint-gate state run real. Defended eight points where my position is sharper: (1) Step 0 coordination asks as a discrete first gate with named upstream targets and fixture-local fallback for stalled leaves; (2) `hash-canonical` caller named at `.claude/workflow/scripts/satellite-network-phase-precondition.ts` to avoid premature abstraction; (3) explicit meta-create-blueprint escalation path if its template emits non-strict frontmatter keys; (4) Coordination Ask Registry as sibling `.json` artifact for deterministic audit parsing; (5) stable-window debounce specifically inside `cast-pbn-status-report` skill body so every caller gets the same semantics; (6) Stage A (stub builder) / Stage B (real Astro) fixture split for Windows wall-clock manageability; (7) DRY pass migrating `cast-pbn-status-report/scripts/lib/hash.ts`'s existing `sortValue`/`stableJson` to import from `hash-canonical`; (8) `/pbn-help` ships with `disable-model-invocation: true` matching operator-only convention. Adjusted three of my own items to fold in Codex's framing: registry `.json` conversion is a Step 0 prerequisite, not a parallel item; `I-synth → I-ready` advancement requires `plan.md` rewrite during synthesis; Step 6 acceptance lists `bun run skills:scan --json` as a discrete diagnostic step. Pushed back on one Simpler-Alternative cut: even in v0.5, keep ONE byte-different-semantically-identical assertion because it is the sole runtime proof of `hash-canonical`'s normalization contract.
- 2026-05-10: Round 2 rebuttal-of-rebuttal written under explicit user request for a deeper debate (the only sanctioned trigger to break the one-rebuttal-round limit per consult-issue rules). Read `implementation/codex.md` lines 152-219 (Codex's rebuttal addendum). Verified three load-bearing claims directly against the live host codebase before writing concessions: (a) `.claude/hooks/infrastructure/skill-registry.ts:61` regex `^(admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+$` AND `findSkillFiles:93` filtering through `isValidSkillName` confirms literal `pbn-*` skill folders would land on disk but be silently excluded from the registry — Codex's binding correction; (b) `readLedger` is not exported anywhere in `.claude/hooks/` (Grep returned zero matches) — my Round 1 pseudocode invented an import; (c) planning brief line 31 explicitly states "Implementation detail owned by the orchestrator wrapper, not the manifest" — my Round 1 relocation of debounce to "inside cast-pbn-status-report skill body" was a third-location drift. Conceded seven points: (1) skill-prefix rename `pbn-*` → `admin-pbn-*` with `aliases: [pbn-*]` for resolution + `/admin-pbn-*` slash-command fallback if aliases don't expose user slash commands; (2) coordination-ask gating splits into pre-manifest gate (file asks; verify handoff) and pre-wrappers/fixture gate (schema asks merged or locally satisfied) — manifest can generate before all schema asks merge; (3) shim boundary tightens to `getCheckpointGate, resolveCheckpointGate` from `hook-state` only; PBN ledger I/O moves to PBN-owned helper at `.claude/workspaces/seo/satellite-network/scripts/pbn-ledger.ts`; (4) debounce moves to satellite-network orchestrator wrapper; renderer stays deterministic-immediate; coordination ask against Leaf 13 drops the "debounce inside skill" requirement; (5) bounded post-generation repair on meta-skill output is acceptable with three-part audit log (meta-skill log path + literal byte diff + per-key removal reason citing the schema rule); user escalation reserved for non-trivial generator drift; (6) keep Coordination Ask Registry inline in `planning/plan.md` (not parallel `.json`) but add strict-format parser asserting literal column header + six-cell regex per row, fail-loud on drift; (7) precondition placement splits into generic helper at `.claude/hooks/infrastructure/phase-precondition.ts` + satellite-network-specific phase-input map at `.claude/workspaces/seo/satellite-network/phase-input-map.json` (sibling umbrella). Pushed back on three: (i) skill-prefix rename needs a Step 3.0 alias-smoke-check (single wrapper first, verify `/pbn-status` resolves, then proceed or fall back to `/admin-pbn-*`) — don't author all ten before verifying; (ii) post-generation repair must be subtractive only, never additive — content that schema forces out of frontmatter gets re-routed by re-running the handoff with prose-targeted inputs, not hand-injected into the manifest body; (iii) Codex's "skill-local wrapper scripts" fallback for the precondition placement is architecturally wrong because the precondition check is per-PHASE not per-WRAPPER; the right pair is generic infrastructure helper + sibling-umbrella config. All twelve planning-phase forks plus all seven implementation-phase forks introduced by Codex's rebuttal now resolve without `User choice required`. Phase is ready for implementation synthesis.
