# Implementation Plan

Issue root: `issues/open/polish-framework-quality/05-closeout/18s-verify-series-closeout/`
Status: approved execution brief; execution is next.

## Inherited Intent Snapshot

Requested change: Full-gate sweep, reference-index drift audit, terminology consistency pass, standards spot-check, closeout report and broadcast.
Execution outcome sought: the merged framework passes its live-derived verification inventory with honest per-lane execution facts, its index survives a real drift audit, its prose is consistent within frozen-token bounds, every inherited deferral has a recorded disposition, and the original 18-leaf polish sweep is announced complete without overclaiming the series.
Why this implementation matters now: seventeen leaves are merged; this leaf is the only place cross-leaf drift can be seen, attributed, and reconciled before the sweep is declared done.
Constraints and exclusions: no new polish scope; only reconciliation of what prior leaves left inconsistent; all Operator-Locked Decisions from the series seed bind (1, 2, 4, 5, 7, 13, 16, 17, 18); leaf 19 (`adopt-unknowns-guide`) keeps the series container open.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is read-mostly; its writes are its deliverables.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

Whole-repo read plus global-mirror comparison; writes limited to reference-index repairs, evidence-gated Part III-safe consistency one-liners, spawn-lane disposition edits, leaf-local evidence files under this issue's `implementation/evidence/`, and `issues/open/polish-framework-quality/CLOSEOUT.md`.

Authority per surface (execution-location rule): lifecycle phase reads and writes go against the control-root `state.yaml` through `issues/.scripts/lifecycle.ts`; consult artifacts and evidence files live in the primary checkout; the identity contracts compare the real `~/.claude`/`~/.codex` mirrors against the real merged tree, so the gate matrix runs where those surfaces are authoritative — the primary checkout. If any repair step later uses a managed worktree, its copied `issues/open/**` state stays an inert snapshot and never gates anything.

## Non-Goals

- No new polish passes, no scope reopening, no fixing of deferred findings (they remain future-issue candidates in the ledger).
- No consistency fix that touches a frozen token or changes behavior; all edits obey the Part III one-line obviously-safe class (Decision 16).
- No new permanent tooling or registries: the gate matrix, exclusion filter, and evidence files are leaf-local execution artifacts, following the leaves 02/12 `implementation/artifacts|evidence/` precedent.
- No "series closed" claim while leaf 19 is active; wording is "original 18-leaf polish sweep complete," re-checked against live state at send time.
- No silent repair of inherited red gates: identity-contract failures are leaf-17 regressions to report; a red gate is a finding first.

## Deliverables

- `implementation/evidence/gate-matrix.md` — live-derived, transitively expanded, classified gate inventory with the derivation commit hash, plus baseline and final per-lane execution facts.
- `implementation/evidence/exclusion-filter.md` — the frozen-token exclusion filter's sources, recorded before any terminology edit.
- `implementation/evidence/sample-draw.md` — the deterministic stratified spot-check draw (~10 files per leaf scope), recorded before review, with per-file dispositions appended.
- Reference-index repairs driven by real-mode audit row verdicts plus the manual purpose sweep, each with per-row evidence.
- Terminology one-liners behind the exclusion filter with per-fix evidence; spawn-lane disposition record (reduced / partially reduced / re-deferred citing the leaf-13/14 chain).
- Source-quoted deferred-findings ledger grouped into future-issue candidates.
- `issues/open/polish-framework-quality/CLOSEOUT.md` composed from the evidence files.
- Closeout Discord broadcast: dry-run first, sent after the report exists and has reached the operator, wording matched to live lifecycle state, no webhook values ever printed, diffed, quoted, or persisted (env names `DISCORD_WEBHOOK_URL_1/2` per `issues/config.yaml`).

## Risks

- **Double full-matrix cost.** The suite is ~40 lanes; browser-core and integration lanes are slow. Accepted deliberately: the brief's "report as leaf-17 regression, don't repair" requirement is unfulfillable without a baseline. The baseline run doubles as environment-caveat discovery.
- **Inventory drift mid-leaf.** Already observed once between planning and I-draft (`framework:verify` now reaches `hooks:typecheck`/`hooks:selftest`/`hooks:parity` transitively via `hooks:verify` — `package.json`). Mitigation: the matrix records its derivation commit; Phase 4 re-derives and diffs inventories before re-running.
- **Exclusion-filter false negatives.** A terminology edit could hit a matcher surface the filter missed (e.g. the regex consumer at `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`). Mitigation: targeted tripwires immediately after each edit class, full Phase 4 re-run as the tripwire of last resort.
- **Environment-dependent lanes skew "green".** `browser-core:test-render` skips without a live Chrome; mirror lanes depend on `~/.claude`/`~/.codex` access. A skipped lane is recorded as skipped, never counted green.
- **Broadcast overclaim.** Wording pinned to "18-leaf polish sweep complete" and re-checked against live `state.yaml` at send time.
- **Executing from a stale contract.** This plan supersedes the scaffold; `implement-issue` runs from this brief only after operator approval.

## Ordered Execution Structure

Baseline → writes → re-verify → report, mapping the planning brief's eight approved steps and four disciplines (live-derive before running, evidence before editing, exclusion filter before sweeping, report before broadcasting) onto five phases:

1. **Phase 1 — Preflight and live derivation (Workstream 0 + A-derive).**
   - Re-read live `issues/open/polish-framework-quality/state.yaml` from the control root; confirm the dependency barrier still holds (leaves 1–17 at `D-merge`) and that leaf 19 remains outside the closeout claim.
   - Fix any residual "series closed" wording in this leaf's artifacts and the broadcast draft.
   - Derive the gate inventory from the live `package.json` script table at a recorded commit hash; expand umbrella composition transitively (`framework:verify` → `hooks:verify` → its chained members) so classification reflects actual reachability, not the top-level list; classify every lane umbrella-covered / supplemental / identity-parity / browser-core / broadcast-verification. Browser-core is a structurally separate lane: root scripts delegate into `.claude/browser-core`, whose package defines its own `test`/`test:integration` (`.claude/browser-core/package.json`).
   - Write the derived matrix to `implementation/evidence/gate-matrix.md` before anything runs.
2. **Phase 2 — Baseline matrix run (A-run, first pass).**
   - Run the full classified matrix plus the three identity contracts (role-swap-normalized mirror diffs, `issues:pull-init-payload` byte-identity, browser-core mirror `diff -r`) on the untouched merged tree.
   - Record per lane: command, exit code, ref context, what ran vs skipped, environment caveats.
   - Any red here is by construction inherited — a leaf-17 or merge-order finding to report with disposition (Part III one-line repair or escalate), never silently fixed.
3. **Phase 3 — All writes (Workstream B, then C).**
   - 3a: `audit-reference-index-drift.ts <base-ref> <head-ref>` over the final merged range (`--worktree <slug>` only if execution moves into a managed worktree; the `docs:audit-drift` alias is `--self-test` only and does not satisfy this item — `issues/.scripts/audit-reference-index-drift.ts`). Disposition every row by script verdict: inline-repair-eligible → repair with evidence; route-back-required / ambiguous → report. Rerun until clean or justified. Manual purpose sweep on top with per-row evidence.
   - 3b: build the frozen-token exclusion filter FIRST from the leaves' recorded frozen maps/frozen-surface notes plus live matcher surfaces found by `rg`; persist its sources to `implementation/evidence/exclusion-filter.md`; the terminology sweep stays read-only until the filter exists. Then sweep leaf-touched prose behind the filter toward llm-context vocabulary with per-fix evidence; excluded surfaces untouched (`canonical-data-sources.md` table rows, verdict vocabularies, role-swap terms in global mirrors, all filter-matched tokens).
   - 3c: spawn-lane disposition lane (~25 sites deferred by leaves 13/14): per-site runtime-reachability test; reduce only where evidence holds; run `.claude/hooks/tests/test-workflow-forbidden-phrases.ts` and normalize-canonicalization hook tests immediately after the edits so a reachability mistake surfaces while cheap to revert; record the outcome (reduced / partially reduced / re-deferred citing the leaf-13/14 chain).
   - 3d: stratified spot-check: draw ~10 files per leaf scope (~170 total; per scope 2–3 SKILL.md/doc prose, 2–3 scripts, 1–2 subroutines/libraries, 1 test, 1 kit/config) by deterministic rule — sort candidate paths lexicographically within each stratum and take fixed positions; record the draw in `implementation/evidence/sample-draw.md` before reviewing; fix only Part III-safe one-liners, log the rest; apply the >3-substantive-findings "sample suggests residual debt" flag per leaf.
   - 3e: residue ledger aggregated from all seventeen plans plus exported artifact/evidence files; quote source wording with path references; group into future-issue candidates. Batch 3d/3e per source leaf so each plan is opened once and mined for both purposes.
4. **Phase 4 — Authoritative matrix re-run (A-run, second pass).**
   - Re-derive the inventory and diff it against the Phase 1 derivation; report any drift.
   - Re-run the full matrix and identity contracts on the final tree.
   - Diff against baseline: red in both = inherited (report with disposition); red only now = this leaf's regression (fix or revert before proceeding). This diff is the gate record CLOSEOUT.md publishes.
5. **Phase 5 — Report and broadcast (Workstream D).**
   - Compose `issues/open/polish-framework-quality/CLOSEOUT.md` from the evidence files with all brief-named sections: gate record (derived matrix + baseline/final execution facts), benchmarks summary (leaves 01/02/04/09/17), drift/consistency actions with evidence, spawn-lane disposition, deferred-findings ledger, residual risks (including the tsconfig tension with escalation trail).
   - Confirm per-leaf broadcasts from leaf addendum logs/merge records only (no framework-level trail exists); report unverifiable leaves as unverifiable.
   - Dry-run the closeout broadcast; check "18-leaf polish sweep complete" wording against live `state.yaml` at send time; send only after the report exists and has reached the operator; never print, diff, quote, or persist webhook values.

Approved descope option (operator-only): skip Phase 2 and run a single final matrix, saving roughly half the gate wall-clock at the cost of ambiguous red attribution. Not the default; requires explicit operator acceptance because it collides with the leaf-17-regression reporting requirement.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-05
- Checked by agent: Claude
- Checker LLM: claude-fable-5
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Implementation matches the contract end to end — finalize commit `752c6b37` contains exactly the three framework one-liners, two index coverage rows, seven evidence files, and CLOSEOUT.md; tripwires and the c28ce385..HEAD drift audit independently re-run green at review time. Broadcast send remains operator-gated by design (dry-run recorded in `evidence/broadcast-dryrun.md`); it is a post-review operator action, not a repair item.

#### Fix Checklist

None — no required fixes.

## Regression Checklist

- [x] Phase 1: fresh control-root `state.yaml` read; barrier confirmed (leaves 1–17 `D-merge`, leaf 19 outside claim); closeout wording fixed; inventory derived live at a recorded commit, umbrellas expanded transitively, every lane classified; matrix persisted before any run.
- [x] Phase 2: baseline matrix + three identity contracts on the untouched tree; per-lane execution facts recorded; inherited reds logged with disposition, none silently fixed.
- [x] Phase 3a: real ref-range drift audit run and dispositioned per row verdict; rerun until clean or justified; manual purpose sweep done.
- [x] Phase 3b: exclusion filter built and sources persisted before any terminology edit; sweep behind the filter; excluded surfaces untouched.
- [x] Phase 3c: per-site reachability evidence across ~25 spawn-lane sites (27 verified live; delta from the leaf-13/14 estimate documented in `evidence/spawn-lane-disposition.md`); forbidden-phrases and normalize-canonicalization tests green immediately after edits; outcome recorded.
- [x] Phase 3d: deterministic sample drawn and persisted before review; per-file dispositions; >3-findings flag applied.
- [x] Phase 3e: ledger quotes every source plan's own wording with paths; grouped into future-issue candidates.
- [x] Phase 4: inventory re-derived and diffed; matrix + identity contracts re-run; every red classified inherited (report) or self-inflicted (fix/revert); final record green or fully dispositioned.
- [x] Phase 5: CLOSEOUT.md complete with all sections; per-leaf broadcast confirmation sourced only from addendum logs/merge records, unverifiable reported as such; broadcast dry-run, wording live-checked, sent after operator has the report (broadcast dry-run recorded in `evidence/broadcast-dryrun.md`; send held for operator); no webhook values exposed anywhere.

## Rollout Notes

The broadcast is the only outward-facing action and is last, behind the report-before-broadcast ordering. Spawn-lane edits land early in Phase 3 so the Phase 4 full re-run covers them with runway to revert. No rollback machinery is needed beyond git: every write is a plain-text edit in the primary checkout, revertible per file.

## Done Means

CLOSEOUT.md exists at the series root composed from persisted evidence, the final tree's gate record is green or fully dispositioned with baseline-attributed causes, every inherited deferral has a recorded disposition, and the 18-leaf polish sweep broadcast has been dry-run and sent without overclaiming the series or exposing webhook values.

## Grounding Anchors

- `package.json`
- `.claude/browser-core/package.json`
- `issues/.scripts/audit-reference-index-drift.ts`
- `issues/.scripts/lifecycle.ts`
- `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issues/config.yaml`

## Doc/Code Tensions

- Planning brief's Findings state `framework:verify` omits `hooks:typecheck`, `hooks:parity`, `hooks:selftest`; the live `package.json` now routes `framework:verify` through `hooks:verify`, which chains all three — those lanes are umbrella-covered transitively today. Resolved by requiring live derivation plus transitive umbrella expansion at execution time; both consultants' static lists are treated as stale on arrival.
- `docs:audit-drift` npm alias vs real audit: the alias runs `--self-test` only; the tree audit requires the script's `<base-ref> <head-ref>` or `--worktree <slug>` modes. Carried forward from planning; unchanged on the live surface.
- Inherited unresolved by design: `quality-standards.md` Part I strictness mandates vs live tsconfigs (`tsconfig.tests.json` `strict: false`) — CLOSEOUT.md residual-risk entry with escalation trail, not this leaf's fix.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis (2026-07-05): merged both independent positions plus one rebuttal round each. Adopted Claude's five-phase baseline→writes→re-verify→report structure, two-run attribution model, and leaf-local `implementation/evidence/` capture (Codex's rebuttal concurred on all three); adopted Codex's Stage 0 dependency-barrier confirmation, browser-core separate-lane framing, and authority-per-surface execution-location phrasing; both static gate lists superseded by live derivation with transitive umbrella expansion after the `framework:verify` drift finding. No fork escalated; awaiting operator approval.
- Contract review (2026-07-05, Claude, checker LLM claude-fable-5): clean — no findings. Independently verified the finalize commit `752c6b37` surface (three framework edits within the Part III one-liner class, two index rows in audit-parsed grammar, seven evidence files, CLOSEOUT.md), re-ran both tripwires and the `c28ce385..HEAD` drift audit (zero rows, exit 0), and checked CLOSEOUT.md claims against the persisted evidence. Verdict: merge-ready, awaiting operator approval; phase held at `C-ready` (no transition). Broadcast send stays operator-gated per the plan.
- Implementation execution (2026-07-05, Claude): all five phases run in the primary checkout per the plan's execution-location rule — no managed worktree was created, so the generic worktree finalize lane (`auto-commit-if-dirty.ts <worktree>`) is replaced by a direct control-root finalize commit; the identity contracts and both matrix runs measured the real tree and real `~/.claude`/`~/.codex` mirrors as required. The operator descope option (skip Phase 2) was NOT taken — both matrix runs executed. Notable deviations inside the contract: `issues:pull-init-payload` byte-identity verified read-only (`cmp` three-way) because the npm lane is a payload→repo write, not a verification; `integration` reclassified excluded-action (parameterized runner, usage-exits-1 with no args; gate form `integrations:verify` is umbrella-covered); spot-check fix policy log-only (every candidate one-liner adjoined a frozen surface). Mid-leaf HEAD drift (`1f49871e`→`a85da1d8`, nine `issues/**`-only commits) re-derived and dispositioned as zero inventory drift. Writes: `patterns.md` terminology one-liner, `framework-overview.md` spawn-lane short-form reduction, `reference-index.md` +2 coverage rows, browser-core EOL normalization to committed bytes (git-invisible), six evidence files, `CLOSEOUT.md`. Broadcast: dry-run only; send held until the operator has this report.
