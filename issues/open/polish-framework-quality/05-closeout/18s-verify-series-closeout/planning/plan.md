# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `05-closeout`
Issue root: `issues/open/polish-framework-quality/05-closeout/18s-verify-series-closeout/`

## User Intent Snapshot

Full-gate sweep, reference-index drift audit, cross-leaf terminology consistency pass, standards spot-check, closeout report and broadcast.

- Requested change: verify the whole polished framework as one tree, reconcile what seventeen independently merged leaves left inconsistent, and close the original 18-leaf polish sweep.
- Outcome sought: every gate green on the final tree with per-lane execution facts; index truthful against a real drift audit; terminology consistent within frozen-token bounds; deviations documented; the polish sweep announced complete.
- Why this matters now: parallel leaves guarantee local parity, not global consistency; this leaf is the only place cross-leaf drift can be seen and fixed.
- Constraints and exclusions: no new polish scope; only reconciliation of what prior leaves left inconsistent; the series container is NOT closed by this leaf while follow-up leaf 19 (`adopt-unknowns-guide`) remains active.
- Decision trigger: all seventeen prior leaves merged (dependency barrier).

## Observed Symptom

Seventeen independently merged leaves may have drifted stylistically or left stale index rows.

Concretely foreseeable: terminology chosen independently per leaf (one leaf says "gate script," another "verifier"), index rows whose purposes changed after leaf merges, the deliberately-deferred cross-leaf items (the canonical spawn-lane paragraph normalized byte-identical across leaves 13/14 surfaces with its *reduction* deferred to this leaf; frozen cross-leaf rename wishes; deferred findings scattered across seventeen plans, some in exported artifact files and some only in plan review addendums).

## Expected Behavior

Every gate green on the final tree; index truthful; terminology consistent; deviations documented.

Observable end state: the live-derived verification inventory passes on the merged tree with what-ran/what-skipped recorded per lane; `audit-reference-index-drift.ts` run in a real diff mode reports clean or repaired; a closeout report aggregates parity evidence, benchmarks, deferred findings, and inline one-line fixes from all leaves; the closeout broadcast announces the 18-leaf polish sweep complete after the report exists.

## Scope Of The Leaf

Read-mostly across the whole repo and global mirrors; writes limited to index repairs, evidence-gated consistency fixes, and the closeout report.

## Non-Goals

- No new polish passes; no scope reopening; no fixing of deferred findings (they remain future issues).
- No consistency "fix" that changes a frozen token or any behavior — consistency edits obey the same Part III protocol as every leaf.
- No new permanent tooling or registries: the frozen-token exclusion filter is an execution discipline built inside this leaf from existing artifacts, not a framework utility.
- No "series closed" claim: leaf 19 keeps the series container open unless live state has changed by execution time.

## Deliverables

- Live-derived, classified gate matrix run on the final tree with per-lane execution facts; identity-contract re-verification (mirror role-swap diffs, payload byte-identity, browser-core mirror diff).
- Real-diff-mode reference-index audit result with row-verdict-driven repairs plus manual purpose sweep.
- Terminology-consistency fixes behind the frozen-token exclusion filter, with per-fix evidence.
- Spawn-lane disposition record (reduced / partially reduced / re-deferred with the leaf-13/14 deferral chain cited).
- Stratified, pre-committed standards spot-check (~10 sampled files per leaf scope, paths and dispositions recorded).
- Aggregated, source-quoted deferred-findings ledger grouped into future-issue candidates.
- Series closeout report at `issues/open/polish-framework-quality/CLOSEOUT.md`.
- Closeout Discord broadcast (dry-run first, sent after the report exists, wording matched to live lifecycle state, no webhook values exposed).

## Inputs Reviewed

Parent seed, quality-standards, all seventeen leaf implementation plans (parity notes, benchmarks, deferred findings) plus exported artifact/evidence files where they exist, reference-index, live `package.json` script table, `issues/.scripts/audit-reference-index-drift.ts`, series `SERIES.md` and `state.yaml`, broadcast-issue skill contract, both planning consultant files with two rebuttal rounds each.

## Findings

- **The gate inventory must be derived live, not copied.** The brief's original prose inventory already omits live `package.json` members (`hooks:analytics-contracts`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `hooks:test-git`, the `validators:*` fixture family, `skills:generate-schemas`, `test:satellite-network-blueprint`, `integration`). `framework:verify` is an umbrella composing ~30 gates but omits `hooks:typecheck`, `hooks:parity`, `hooks:selftest`, `hooks:analytics-contracts`, the browser-core suites, and the payload byte-check — necessary, not sufficient. The implementer generates the final inventory from `package.json` plus leaf-specific evidence and classifies each lane: umbrella-covered, supplemental, identity/parity, browser-core, or broadcast verification.
- **"Green" means execution facts, not exit codes.** Environment-dependent lanes exist: `browser-core:test`/`browser-core:test-render` delegate into `.claude/browser-core`, whose render integration tests skip without a live Chrome binary; lifecycle/mirror checks touch `~/.claude`/`~/.codex`. The gate record states per lane what ran, skipped, or failed, with the environment caveat.
- **`docs:audit-drift` is self-test-only.** The npm alias runs `audit-reference-index-drift.ts --self-test`, which proves the tool, not the tree. The real audit runs in `<base-ref> <head-ref>` or `--worktree <slug>` mode over the final merged range; its report classifies rows as inline-repair-eligible, route-back-required, or ambiguous, and those verdicts drive disposition. The manual purpose sweep (checking row purposes against post-polish reality) runs on top.
- **Terminology authority and enforcement.** Authority chain: `llm-context.md` vocabulary first, quality-standards' one-term-per-concept rule second. Enforcement: a frozen-token exclusion filter is built FIRST — from the leaves' recorded frozen maps and frozen-surface notes plus live matcher surfaces discovered by `rg` (validators, tests, hooks, scripts, schema keys, fixture expectations, gate names, halt codes, skill IDs, paths) — and the sweep stays read-only until the filter exists. Machine-parsed prose is excluded, e.g. `canonical-data-sources.md` table rows regex-parsed by `verify-canonical-section-coherence-fixtures.js:122`. Known excluded vocabularies: verdict tokens, role-swap terms in the global mirrors, design-context "section".
- **The reconciliation queue this leaf inherits** (all enter CLOSEOUT.md as evidence-gated dispositions; a fix happens only if it proves Part III-safe one-line class):
  - Canonical spawn-lane paragraph reduction (~25 sites: ~21 across 13 workflow files per leaf 13, plus `framework-overview.md:241`, `:431`, `batched-delivery.md:7`, `llm-context.md:163` per leaf 14) — deferred to this leaf by both briefs; see Workstream B.
  - Verdict-vocabulary ledger (leaf 11) — documented as future-issue candidates, not harmonized.
  - tsconfig-vs-standard tension (leaf 15): quality-standards Part I mandates `noUncheckedIndexedAccess`/`verbatimModuleSyntax`; live tsconfigs omit them and `tsconfig.tests.json:4` sets `strict: false` — residual-risks entry with the operator escalation trail.
  - Batching token-number contradiction (leaves 13/14: `batching.md:16`/`:42`, `batched-delivery.md`) — operator decision in the ledger if still unresolved.
  - Cross-leaf frozen-path registries (leaves 04/15, 10/15, 11, 05/12) — identity checks re-run here per leaf 17's contracts.
- **The spot-check is a sample, not a re-audit**, and it is pre-committed: stratified per leaf scope (2–3 SKILL.md/doc prose, 2–3 scripts, 1–2 subroutines/libraries, 1 test, 1 kit/config), drawn by deterministic rule, with sampled paths and per-file dispositions recorded so the sample is auditable. Findings fix-or-log under Part III (Decision 16 one-line class only). More than 3 substantive findings in one leaf's sample triggers a highlighted "sample suggests residual debt" flag for the operator; reopening a leaf is an operator call.
- **Residue aggregation consumes both sources.** Some leaves exported artifact files (e.g. leaf 02's `implementation/artifacts/deferred-findings.md`, leaf 12's `implementation/evidence/deferred-findings.md`); others recorded residue only in plan review addendums. The ledger reads both, quotes each source plan's own wording with a path reference, and groups entries into future-issue candidates (silent-catch ledgers across 02/09/10/16, heuristic-engine limits in 11, vocabulary harmonization, etc.).
- **Broadcast confirmation has no framework-level trail.** broadcast-issue writes a local log only when the caller asked for one (`~/.claude/skills/broadcast-issue/SKILL.md:44`); per-leaf confirmation therefore comes from each leaf's addendum log or merge record, and a leaf with no recorded broadcast is reported as unverifiable — not assumed fired, not back-filled.
- **Sequencing constraint.** This leaf runs after leaf 17 modified the lifecycle machinery and mirrors; identity-check failures are leaf-17 regressions to report, not things this leaf silently repairs. A red gate at closeout is a finding: repair only if Part III-safe, otherwise escalate.

## Recommended Direction

Sequence as: (1) closeout-identity preflight, (2) live-derived gate matrix run with execution-fact recording and identity-contract re-verification, (3) real-diff index audit plus manual purpose sweep with row-verdict-driven repairs, (4) exclusion-filter-first terminology sweep and spawn-lane disposition, (5) stratified pre-committed spot-check, (6) residue aggregation, (7) `CLOSEOUT.md` at the series root, (8) dry-run then send the closeout broadcast.

The broadcast announces the original 18-leaf polish sweep complete; the series container stays open while leaf 19 is active. Wording is checked against live `state.yaml` at send time.

## Judge Synthesis

Both consultants converged after one rebuttal round each plus an operator-requested second round; no fork survived to escalation. The merged brief adopts:

- From Codex: the closeout-identity preflight (leaf 19 is live in series state; both the brief's original wording and Claude's first position missed it), the real-diff-mode index audit requirement, the umbrella/supplemental gate classification, dry-run-first broadcast, and the evidence-gated disposition discipline applied uniformly — to the spawn-lane item AND to Claude's reconciliation queue (ledger entries unless a Part III-safe repair is proven).
- From Claude: live derivation of the gate inventory from `package.json` (the brief's copied list already under-runs the live suite), per-lane execution facts for environment-dependent lanes, the frozen-token exclusion filter as enforcement mechanism (Codex adopted it in round two, constrained to an in-leaf execution discipline, which this brief honors), the explicit spawn-lane workstream item with the runtime-reachability test and `test-workflow-forbidden-phrases.ts` tripwire (Codex's plan had dropped it by omission), stratified pre-committed sampling with the >3-findings flag, the source-quoted ledger, and the no-framework-broadcast-trail correction.
- Resolved restatements: broadcast sequencing is an ordering constraint (report exists and reaches the operator before the send), not a new approval artifact; spawn-lane re-deferral needs no extra operator gate because visibility is guaranteed by synthesis approval and the operator's read of CLOSEOUT.md — but the outcome must be recorded with the deferral chain cited, never dropped silently.
- Codex's simpler alternative (drop the spot-check) is recorded as an operator-approved-descope option only, not a default: the sample is a named brief deliverable and the leaf's unique cross-leaf visibility justifies it.

## Decision

Approved direction: the eight-step sequence above, executed under the four disciplines — live-derive before running, evidence before editing, exclusion filter before sweeping, report before broadcasting. All prior operator-locked decisions stand; the only wording change is closeout identity (18-leaf sweep, not series container).

## Decision Framing

- Terminology normalization direction where two leaves' choices are both defensible — llm-context vocabulary wins; genuinely new terms escalate to the operator.
- Spot-check failures at scale: >3 substantive findings in one leaf's sample raises the "sample suggests residual debt" flag in CLOSEOUT.md; whether to reopen a leaf is an operator decision surfaced in the report, not this leaf's call.
- Spawn-lane reduction verdict per site (reduce / keep / re-defer) is decided by the runtime-reachability evidence at execution time; the disposition is recorded whichever way it falls.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream 0 — closeout identity preflight:
- [ ] Re-read live `issues/open/polish-framework-quality/state.yaml` at execution start; confirm which leaves beyond 18 exist and their phases.
- [ ] Fix all "series closed" wording in this leaf's artifacts and the broadcast draft to "original 18-leaf polish sweep complete"; the container-open caveat stands unless live state says otherwise at send time.

Workstream A — full verification:
- [ ] Derive the gate inventory live from `package.json` plus the per-leaf runner lists in the seventeen implementation plans; classify each lane umbrella-covered / supplemental / identity-parity / browser-core / broadcast-verification; record the derived matrix in CLOSEOUT.md before running.
- [ ] Run the complete matrix on the merged tree; record per lane: command, exit code, ref context, what actually ran vs skipped, environment caveats (Chrome availability for browser-core render integration, `~/.claude`/`~/.codex` mirror access).
- [ ] Re-verify the three identity contracts: role-swap-normalized mirror diffs, `issues:pull-init-payload` byte-identity, browser-core mirror `diff -r`. Failures are reported as leaf-17 regressions, not silently repaired.
- [ ] Red gates: repair only Part III-safe one-line class; otherwise record and escalate.

Workstream B — index and consistency:
- [ ] Run `audit-reference-index-drift.ts` in real diff mode over the final merged range (or `--worktree` input); disposition every row by script verdict (inline-repair-eligible → repair with evidence; route-back / ambiguous → report); rerun until clean or explicitly justified. `docs:audit-drift` self-test alone does not satisfy this item.
- [ ] Manual purpose sweep of index rows for every leaf-touched surface; repairs with per-row evidence.
- [ ] Build the frozen-token exclusion filter FIRST from the leaves' recorded frozen maps/frozen-surface notes plus live matcher surfaces found by `rg`; the terminology sweep is read-only until the filter exists; record the filter's sources in CLOSEOUT.md. No new permanent tooling.
- [ ] Terminology sweep across leaf-touched prose behind the filter: normalize free-prose synonym clusters (gate script/verifier, skill/worker/agent/sub-agent, procedure/subroutine) toward llm-context vocabulary with per-fix evidence; log the rest. Excluded surfaces respected: `canonical-data-sources.md` table rows, verdict vocabularies, role-swap terms in global mirrors, all filter-matched tokens.
- [ ] Spawn-lane disposition lane (~25 sites deferred here by leaves 13/14): per-site runtime-reachability test (a reference must resolve in every context where the copy is read today); reduce only where evidence holds, with `test-workflow-forbidden-phrases.ts` and normalize-canonicalization hook tests green as tripwire; stage these edits early in the leaf so the full gate suite re-runs after; record the outcome (reduced / partially reduced / re-deferred citing the leaf-13/14 chain) in CLOSEOUT.md.

Workstream C — spot-check and aggregation:
- [ ] Pre-commit the stratified sample (~10 files per leaf scope, ~170 total): per scope 2–3 SKILL.md/doc prose, 2–3 scripts, 1–2 subroutines/libraries, 1 test, 1 kit/config, drawn by deterministic rule; record the drawn list in CLOSEOUT.md before reviewing.
- [ ] Review each sampled file against the standards checklist; fix only Part III-safe one-line class, log everything else with disposition.
- [ ] Apply the >3-substantive-findings-per-leaf flag rule; flagged leaves get the "sample suggests residual debt" highlight for the operator.
- [ ] Aggregate deferred findings from all seventeen plans AND exported artifact/evidence files into one ledger; quote source wording with path references; group into future-issue candidates.

Workstream D — closeout:
- [ ] Write `issues/open/polish-framework-quality/CLOSEOUT.md` with: gate record (derived matrix + execution facts), benchmarks summary (leaves 01/02/04/09/17), drift/consistency actions with evidence, spawn-lane disposition, deferred-findings ledger, residual risks (incl. the tsconfig tension with escalation trail).
- [ ] Confirm per-leaf broadcasts from leaf addendum logs/merge records only (no framework-level trail exists); report unverifiable leaves as unverifiable.
- [ ] Compose the closeout broadcast ("18-leaf polish sweep complete" wording, checked against live state at send time); dry-run preview first; send after the report exists and has reached the operator; never print, diff, quote, or persist webhook values.

## Acceptance Criteria

Full gate suite green, index audit clean or repaired, spot-check findings resolved or logged, closeout report written, closeout broadcast sent.

Individually checkable: (1) every live-derived inventoried gate exits 0 with execution facts recorded, or its failure is reported with disposition; (2) the real-diff-mode drift audit's final state is clean or every remaining row explicitly justified; (3) sample coverage ≥10 recorded files per leaf scope with per-file dispositions; (4) the exclusion filter existed before any terminology edit and its sources are recorded; (5) the spawn-lane outcome is recorded with the deferral chain cited; (6) CLOSEOUT.md exists with all sections; (7) the broadcast was dry-run, sent after the report, and its wording matched live lifecycle state.

## Constraints And Exclusions

No new polish scope; only reconciliation of what prior leaves left inconsistent.

Binding operator-locked decisions: 1, 2, 4, 5, 7, 13 (final audit), 16, 17 (broadcasts), 18 (sequential last) (see seed). Decision 17 confirmation mechanism refined: leaf addendum logs/merge records are the only evidence source; unverifiable is a reportable state.

## Done Means

The merged framework passes its live-derived verification inventory with honest per-lane execution facts, its index survives a real drift audit, its prose is consistent within frozen-token bounds, every inherited deferral has a recorded disposition, every deviation is documented in CLOSEOUT.md, and the 18-leaf polish sweep is announced complete without overclaiming the series.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `issues/.scripts/audit-reference-index-drift.ts`
- `tsconfig.tests.json`
- `.claude/browser-core/package.json`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `~/.claude/skills/broadcast-issue/SKILL.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Brief's original Findings gate inventory vs live `package.json`: the live script table carries members the inventory never named (`hooks:analytics-contracts`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `hooks:test-git`, `validators:*`, `skills:generate-schemas`, `test:satellite-network-blueprint`, `integration`) — resolved by requiring live derivation at execution time.
- Brief's implied "run docs:audit-drift" vs live alias: the npm script runs `--self-test` only and never audits the tree — resolved by requiring the script's real ref-range or `--worktree` mode.
- Brief's "series closed" framing vs live `state.yaml`: leaf 19 (`adopt-unknowns-guide`, `P-draft`, created 2026-07-05) keeps the container open — resolved by the 18-leaf-sweep wording.
- `quality-standards.md` Part I strictness mandates vs live tsconfigs (`tsconfig.tests.json:4` `strict: false`) — unresolved by design; carried as a CLOSEOUT.md residual risk with escalation trail.
- Decision 17 ("confirm per-leaf broadcasts fired") vs broadcast-issue contract (no framework-level delivery trail, local log only on request) — resolved: confirmation from leaf addendum logs/merge records; unverifiable is a reportable state.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-04 round (closeout bar, broadcast cadence) bound this brief (2026-07-01).
- Planning synthesis (2026-07-05): merged both independent positions plus two rebuttal rounds each (second round operator-requested); adopted Codex's closeout-identity preflight and real-diff audit, Claude's live-derived gates, exclusion-filter-first sweep, spawn-lane disposition lane, and stratified sampling; no fork escalated; awaiting operator approval to advance.
