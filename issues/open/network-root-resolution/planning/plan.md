# Planning Brief

Seed: `issues/open/network-root-resolution.md`

## User Intent Snapshot

- Requested change: make satellite-network root resolution derive from the blueprint's declared two-root layout through one canonical resolver consumed identically by runtime code and test fixtures.
- Outcome sought: a network built to the declared layout is readable — and approvable at the `network-human-gate` — by the framework's own scripts, with no artifact relocation and no framework-code edit.
- Why this matters now: the approval path currently resolves a third root that matches neither declared root, so the blueprint's single human checkpoint fails closed on a structurally unreachable path.
- Constraints and exclusions: do not relocate correctly-placed artifacts to match the buggy path; do not patch individual consumers while fixtures still pin the divergent root; the concurrently-observed checkpoint-gate hook-state desync is out of scope.
- Decision trigger: planning is done when the resolver's shape, home, per-file root mapping, and fixture-binding strategy are settled and both consultants have converged.

## Scope

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `networkRoot()` at line 58 hardcodes `join(rootSpecDir(), 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId)`; every ledger, deploy-readiness, and config read/write routes through it.
- Runtime consumers inheriting that resolution: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`, `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`.
- Test fixtures constructing networks at the divergent root: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (lines 331, 437), `.claude/hooks/tests/test-satellite-resume-force-reset.ts` (line 12), `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` (line 44), `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` (line 13).
- A new canonical network-root resolver deriving both declared roots, plus a resolver-vs-declared-layout regression assertion.

## Non-Goals

- No relocation of any consumer network's correctly-placed artifacts.
- No fix to the checkpoint-gate hook-state desync (separate durability concern).
- No remediation of any one consumer network's local helper edit (tracked separately).
- No change to handoff-input-driven path resolution in consumers that already receive `network_root`/`ledger_path` via handoff inputs (`cast-satellite-status-report`, `test-audit-satellite-network` audit-core). Operator-settled: these stay out of scope entirely; inputs and their existing defaults are untouched.
- No fallback reads and no migration code for state at the divergent `deliverables/seo` root. Operator-settled: hard cut — the divergent path simply stops existing in code; any stranded state is manual remediation outside this issue.

## Deliverables

- One shared network-root resolver deriving the control root (`.spec/workspaces/seo/satellite-network/<network_id>/`) and the artifact root (`seo/satellite-network/<network_id>/`) from the declared layout.
- `satellite-ledger.ts` re-pointed through the resolver with the divergent `deliverables/seo` root removed.
- All four fixture files re-pointed to construct networks at the canonical roots via the resolver.
- A regression assertion pinning each resolved root to the blueprint's declared layout.

## Inputs Reviewed

- Seed report: `issues/open/network-root-resolution.md` (also the lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (partial: rows relevant to satellite-network, paths, and fixtures; unrelated skill rows omitted).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `satellite-ledger.ts:57-58` is the single runtime chokepoint: `ledgerPath`, `readDeployReadiness`, `readSatelliteConfig`, and all ledger writers compose from `networkRoot()`, so the runtime fix is localized to one function once the resolver exists.
- The README (`.claude/workspaces/seo/satellite-network/README.md:58-59`) declares exactly two roots: control state under `.spec/workspaces/seo/satellite-network/<network_id>/` (ledgers, approvals, run metadata) and hard artifacts under `seo/satellite-network/<network_id>/<site_id>/`.
- The seed named two fixture files; live grep found four files constructing the divergent root (the two named plus `test-satellite-approve-trust-boundary.ts` and `test-satellite-network-orchestrator-wrapper.ts`). All four are in scope under the "no occurrence remains" acceptance criterion.
- `hooks/infrastructure/paths.ts` already provides `rootSpecDir()` (env-backed test-root override), `resolveInRepo()`, and workspace-aware helpers, but no satellite-network root primitive; the resolver must compose these so hook-test sandboxing keeps working.
- `test-audit-satellite-network/scripts/audit-core.ts` writes `network-deploy-readiness.json` under a handoff-provided `network_root`/`network_dir` (input-driven), while the approval gate reads it through the hardcoded divergent root — the producer/consumer split that makes the gate structurally unreachable.
- `cast-satellite-status-report` resolves `ledger.json`/`network-config.json` from handoff `network_root` input (`scripts/lib/state-types.ts:137-141`), not from the hardcoded root.

## Decision Framing

- Where does the canonical resolver live: `.claude/workspaces/seo/satellite-network/lib/` (alongside `origin.ts`, `satellite-tokens.mjs`), inside `satellite-ledger.ts` as exported functions, or `hooks/infrastructure/paths.ts`? (Consultant fork.)
- How the resolver-vs-layout regression assertion is expressed (fixture test vs `framework:verify` wiring). (Consultant fork.)
- Settled (operator, grill round 1): per-file root mapping is `ledger.json` → control root, `satellite-network-config.json` → control root (run metadata per the README's control-state wording), `09-network/network-deploy-readiness.json` → artifact root. Handoff-input-driven consumers stay out of scope. Old-root state gets a hard cut with no fallback or migration. These are not re-opened by the consultants.

## Detailed Checklist

- Resolver
  - [ ] Introduce the canonical resolver exposing the control root and artifact root for a `network_id`, composed from existing `paths.ts` primitives so the test-root override propagates.
  - [ ] Map each read target to its settled root: `ledger.json` and `satellite-network-config.json` under the control root (`.spec/workspaces/seo/satellite-network/<network_id>/`), `09-network/network-deploy-readiness.json` under the artifact root (`seo/satellite-network/<network_id>/`).
- Runtime
  - [ ] Replace `networkRoot()` in `satellite-ledger.ts` with resolver-backed per-file resolution; remove the `deliverables/seo` segment entirely.
  - [ ] Verify `resolve-gate.ts` (approve, reject), `force-reset.ts`, and `orchestrator-wrapper.ts` inherit the corrected resolution with no local path logic.
- Fixtures
  - [ ] Re-point all four fixture files to construct networks at resolver-derived roots.
  - [ ] Add the resolver-vs-declared-layout assertion so drift fails CI at the source.
- Verification
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
  - [ ] Blueprint-integration, resume/force-reset, approve trust-boundary, and orchestrator-wrapper tests pass against canonical roots.
  - [ ] Repo-wide grep for `deliverables/seo/satellite-network` returns no runtime or fixture occurrence (seed file excluded).
- Preservation
  - [ ] No behavior change to ledger content, hashing, or phase-log semantics — only path resolution moves.
  - [ ] Handoff-input-driven consumers keep their input-driven resolution.

## Acceptance Criteria

- Ledger, deploy-readiness, and config reads used by human-gate approval resolve to the declared roots for a real network, with no artifact relocation: ledger and config from the control root, deploy-readiness from the artifact root's `09-network/`.
- No occurrence of a `deliverables/seo/satellite-network` network root remains in runtime code or test fixtures.
- A network built to the declared layout is approvable at the human gate without editing framework code or moving artifacts.
- Fixtures construct networks at canonical roots through the shared resolver, so a runtime regression to a divergent root fails CI.
- A regression assertion pins each resolved root to the blueprint's declared layout.

## Done Means

The framework's own approval path reads a declared-layout network correctly, and CI fails if root resolution ever drifts from the declared layout again.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for satellite-network, paths, and fixture rows (partial read: relevant rows only).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` - live divergent `networkRoot()` and all three read helpers.
- `.claude/workspaces/seo/satellite-network/README.md` - declared two-root layout (lines 58-59).
- `.claude/hooks/infrastructure/paths.ts` - existing path primitives (`rootSpecDir`, `resolveInRepo`) the resolver must compose.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - fixture divergent roots at lines 331, 437.
- `.claude/hooks/tests/test-satellite-resume-force-reset.ts` - fixture divergent root at line 12.
- `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` - additional fixture divergent root at line 44.
- `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` - additional fixture divergent root at line 13.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` - gate consumer of `readDeployReadiness`/`readSatelliteConfig`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - handoff-input-driven producer of `network-deploy-readiness.json`.
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` - handoff-input-driven ledger/config resolution (lines 137-141).

## Doc/Code Tensions

- The seed's grounding anchors use sanitized filenames: `scripts/pbn-ledger.ts` resolves to the live `scripts/satellite-ledger.ts`, and `hooks/tests/test-pbn-resume-force-reset.ts` resolves to the live `hooks/tests/test-satellite-resume-force-reset.ts`. Every asserted contract re-verified against the live files and confirmed.
- The seed names two fixture files carrying the divergent root; live grep found four (`test-satellite-approve-trust-boundary.ts:44` and `test-satellite-network-orchestrator-wrapper.ts:13` in addition). The seed's "no occurrence remains" acceptance already covers them; scope updated accordingly.
- The README declares homes for ledger (control state) and `09-network` artifacts (project root) but does not state where `satellite-network-config.json` lives; the runtime reads it from the (divergent) network root. Operator-settled in grill round 1: config is run metadata and lives under the control root.
- `.claude/docs/reference-index.md` has no row for `scripts/satellite-ledger.ts` itself (the workspace umbrella row at `.claude/workspaces/seo/satellite-network/` covers scripts collectively); noted as index granularity, not drift.

## Addendum Log

- Imported from portable seed `issues/open/network-root-resolution.md`; grounding re-verified against live surfaces; two additional fixture files added to scope.
- Grill round 1: operator settled config→control root, handoff-input consumers out of scope, hard cut for old-root state.
