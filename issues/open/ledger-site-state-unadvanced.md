# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the satellite-network blueprint's per-site producer phases advance each site's ledger `current_state` through the declared `site_state` lifecycle as the work actually completes, so that a built-and-audited site is recorded as such and the downstream deploy consumer can gate on the ledger without an out-of-band manual state edit.

**Outcome sought:** For every satellite site, `ledger.sites[].current_state` reflects the furthest producer stage genuinely completed on disk (at least `built` once dist + a passing `08-audit/deploy-readiness.json` exist), and the deploy phase's preflight finds the state it requires without human remediation.

**Why this matters now:** A fully built, anonymized, and audited network (10/10 audit `pass`, network-level `current_state: approved`) could not reach deploy because every site's `current_state` was still `planned`, and the deploy preflight hard-requires `built`.

## Observed Symptom

On network `fredericksburg-hvac-2026-q3` — dist present for every site, `08-audit/deploy-readiness.json` = `pass` for every site, network `current_state: approved` — every site's per-site `current_state` was `planned` in BOTH the workspace-deliverables ledger and the approve-created control-root ledger. The producer phases (`per-site-build`, `per-site-dom-anonymize`, `per-site-audit`) had completed and left durable evidence on disk, yet none had advanced `sites[].current_state` past `planned`.

The deploy consumer then cannot proceed: its preflight reads the ledger, finds `current_state !== "built"`, and halts `LEDGER_STATE_NOT_BUILT` for every site. A network that passed every gate is undeployable until an operator manually advances the state — the same disconnect between "evidence on disk" and "ledger says so" that the sibling `ledger-deliverable-location` issue describes for artifact paths.

## Expected Behavior

Each producer phase advances the per-site `current_state` to the stage it completes (`building`/`built` at build, `audited` at audit, and so on through the declared enum), so the ledger is a faithful record of producer progress. The pre-deploy state the deploy consumer requires is reached by the pipeline itself, not by a manual edit. The state model the producers write and the state the deploy consumer reads must agree.

## Violated Intent

- The ledger is meant to be the single source of truth for each site's lifecycle stage; instead its `current_state` stayed at the initial `planned` regardless of completed build/anonymize/audit work.
- A network that passes every per-site audit and the network comparison is meant to be deployable; here "audit-green" and "deployable" are disconnected because no phase records the state the deploy gate reads.
- The declared `site_state` lifecycle enum implies a progression the producers are expected to drive; the producers never drive it.

## Why This Is Systemic

The defect lives in shared, framework-authored contracts — the satellite producer phases, the satellite ledger helper, and the ledger schema's `site_state` lifecycle — not in any one network. Every satellite network built under these phases reproduces it by construction: the producers never advance `current_state`, so it is guaranteed to be `planned` at deploy time regardless of completed work. The mismatch surfaces only at the deploy phase, long after the artifacts were correctly produced. No operator input sets these states.

There is also a state-model mismatch: the satellite `site_state` enum progresses `planned → building → built → audited → awaiting_approval → approved → domain_ready → deploying → live`, so a correctly advanced site would be at `audited`/`approved`/`domain_ready` by deploy time, yet the generic deploy consumer's preflight requires exactly `built`. Even if the producers advanced state, the deploy gate's single-value `=== "built"` requirement would reject the later legitimate states.

## Broken Systemic Contract

The ledger `current_state` contract promises that the recorded per-site state locates each site in its lifecycle for every downstream consumer. That promise is broken twice: the producers never write the progression, and the deploy consumer reads a single value (`built`) that does not correspond to where a correctly advanced satellite site would be at deploy time.

## Scope Of The Problem

In scope (systemic):
- The per-site `current_state` advancement (or absence thereof) in the satellite producer phases (`per-site-build`, `per-site-dom-anonymize`, `per-site-audit`) and the satellite ledger helper that writes state.
- The satellite `site_state` lifecycle enum in the ledger schema and its intended progression.
- The generic deploy consumer's preflight requirement of exactly `current_state === "built"` versus the satellite lifecycle that legitimately advances past `built` before deploy.

Out of scope (excluded):
- The one-off local remediation on `fredericksburg-hvac-2026-q3` (manually advancing the 8 verified-built, audit-passed sites from `planned` to `built`).
- The sibling `ledger-deliverable-location` artifact-path contract (cross-reference and co-plan).

## Recommended Direction

Pick one coherent lifecycle contract and make producers, schema, and the deploy consumer honor it. Candidate directions (to be decided in planning):

1. **Producers advance state at each phase**: `per-site-build` sets `built`, `per-site-audit` sets `audited`, etc., via the sanctioned ledger helper, so the ledger tracks real progress; then reconcile the deploy gate to accept the correct pre-deploy state.
2. **Reconcile the deploy gate to the satellite lifecycle**: have the deploy preflight accept the range of states that mean "built and past" (e.g. `built`, `audited`, `approved`, `domain_ready`) rather than a single literal, so a correctly advanced site is deployable.
3. **Both**: advance state in producers AND widen/normalize the deploy gate so the writer's states and the reader's expectation coincide.

Co-plan with `ledger-deliverable-location` since both derive from the satellite ledger failing to reflect real producer state.

## Acceptance Criteria

- For any satellite network, completing `per-site-build` leaves `sites[].current_state` at a value the deploy preflight accepts, with no manual edit.
- The producer-written state and the deploy-consumer-read state agree for a fixture network.
- `08-audit` pass + present dist coincide with a ledger state that means "deployable".
- No deploy/audit gate is weakened to make states "work"; the state-advancement contract is fixed instead.
- A framework test asserts producer-write state and deploy-read expectation coincide.

## Constraints And Exclusions

- Do not weaken any audit/deploy gate to make states pass; fix the state-advancement contract.
- Do not fold in the sibling `ledger-deliverable-location` artifact-path issue; cross-reference and co-plan it.
- Preserve the meaning of the declared `site_state` lifecycle; any reconciliation must keep producer states and consumer expectations coherent.

## Sanitized Evidence Summary

A satellite network's producer phases completed build, anonymize, and audit with durable on-disk evidence (dist + passing audit readiness) and the network was approved, yet every site's ledger `current_state` remained `planned` because no producer phase advances it, and the deploy preflight reads a single required value (`built`) — so an audit-green network is undeployable until an operator manually edits state. The failure is in the shared lifecycle contract between the satellite producers, the ledger schema, and the deploy consumer, reproducible on every satellite network.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json
- .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
- .claude/workspaces/seo/blueprints/satellite-network.md
- .claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts
- .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts
- issues/open/ledger-deliverable-location.md

## Doc/Code Tensions

- The satellite `site_state` enum (`$defs.site_state`) declares a progression through `built → audited → ... → domain_ready → deploying → live`, implying producers advance state; the producer phases never write past `planned`.
- `dev-cf-pages-deploy` preflight requires per-site `current_state === "built"` (single literal), which contradicts the satellite lifecycle where a correctly advanced site would be at `audited`/`approved`/`domain_ready` before deploy — the writer's model and the reader's expectation are mutually inconsistent even when both are honored.
