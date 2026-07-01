# Position

Independent planning position for `verify-series-closeout`, written from `planning/plan.md` plus the live gate inventory and the cross-leaf couplings surfaced during this series' planning passes. The peer consultant file was not read. This leaf has no polish scope of its own, so the position concentrates on (a) making the verification sweep complete rather than nominal, (b) enumerating the reconciliation queue the other seventeen leaves have *already* handed this leaf, and (c) keeping the consistency lane inside Part III.

The gate inventory in the brief is confirmed against package.json and matches what the leaf plans rely on; two precisions the plan should add. First, the inventory has **environment-dependent members**: `browser-core:test`/`browser-core:test-render` skip integration cases without a live Chrome, and lifecycle/mirror checks touch `~/.claude`/`~/.codex` (`.claude/browser-core/package.json`) — the closeout record must state per lane what actually executed, not just exit codes, or "all green" overstates coverage. Second, the inventory should be *derived* at execution time from package.json rather than copied from this brief, because leaf 15 records the script names as frozen but leaf plans (e.g., 09's runner family) show the `test:*` set is the part most likely to have grown by closeout time (`package.json`).

The reconciliation queue already visible from planning — the plan should enumerate it explicitly so nothing rides on memory:

- **Canonical spawn-lane paragraph reduction** (~25 sites: ~21 across 13 workflow files per leaf 13's count, plus 4 docs-side sites per leaf 14 — `framework-overview.md:241`, `:431`, `batched-delivery.md:7`, `llm-context.md:163`). Both leaves committed to normalizing their copies byte-identical and deferring *reduction* here. My position on the reduction itself: reduce only if a reference resolves in every context where a copy is read today (the same runtime-reachability test leaf 13 applied); the likely verdict is partial reduction — keep the orchestrator.md master and the llm-context copy (always-injected), reference the rest. Verify the hook prose-matching tests (`test-workflow-forbidden-phrases.ts`, normalize-canonicalization) tolerate removals — they grep for presence, and *absence* may also be asserted somewhere; evidence decides per site.
- **Verdict-vocabulary ledger** (leaf 11): the cross-skill and within-skill verdict/severity inconsistencies (e.g., `test-audit-deliverable`'s two verdict systems) arrive here as deferred findings. This leaf documents them in CLOSEOUT.md as future-issue candidates; it does **not** harmonize them — that is behavior, excluded by Non-Goals.
- **tsconfig-vs-standard tension** (leaf 15): `quality-standards.md` Part I mandates `noUncheckedIndexedAccess`/`verbatimModuleSyntax`; live tsconfigs omit them and `tsconfig.tests.json` sets `strict: false` (`tsconfig.tests.json:4`). Goes in CLOSEOUT.md's residual-risks section as the standard's largest known exception, with the operator escalation trail.
- **`canonical-data-sources.md` row-format coupling** (leaves 08/14): a design-gate verifier parses that doc's rows (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:122`). The terminology sweep must exclude that file's table cells.
- **Batching token-number contradiction** (leaves 13/14: 70K vs 30K in `batching.md:16`/`:42`, plus `batched-delivery.md`'s ~32K/~80K): if still unresolved at closeout, it lands in the ledger as an operator decision, not a consistency fix.
- **Cross-leaf frozen-path registry**: leaves 04/15 (KNOWN_COVERAGE, expectedPhases=18), 10/15 (the cross-workspace ledger-schema import), 11 (audit-core's workspace import), 05/12 (humanizer version pins). The mirror/payload identity checks re-run here (leaf 17's contracts): role-swap-normalized mirror diffs, `issues:pull-init-payload` byte-identity, and the leaf-16 mirror `diff -r`.

On the terminology sweep: the authority chain is llm-context vocabulary first, quality-standards one-term rule second — but the sweep needs a **frozen-token exclusion filter** built from the leaves' frozen maps before any normalization, because the most tempting normalizations are exactly the frozen ones (verdict tokens, gate names, halt codes, "section" in design contexts, role-swap vocabulary in the global mirrors like AskUserQuestion/request_user_input). The sweep's mechanical shape: grep for the known synonym clusters surfaced in planning (gate script/verifier, skill/worker/agent/sub-agent, procedure/subroutine), normalize free-prose instances toward llm-context terms with per-fix evidence, log the rest.

On the spot-check (~10 files × 17 scopes ≈ 170 files): make the sample **stratified and pre-committed** — per leaf scope: 2–3 SKILL.md/doc prose, 2–3 scripts, 1–2 subroutines/libraries, 1 test, 1 kit/config — with file lists drawn by deterministic rule (e.g., largest + most-changed + one random per stratum from the leaf's parity notes) and recorded in CLOSEOUT.md so the sample is auditable. A finding fixes inline only if it passes the same Part III bar every leaf obeyed (Decision 16's one-line obviously-safe class); anything larger logs. The brief's scale question (many failures → reopen a leaf?) is correctly an operator call; the plan should pre-define the reporting threshold — my proposal: >3 substantive findings in one leaf's sample triggers a highlighted "sample suggests residual debt" flag in the report rather than ad-hoc judgment.

On the closeout report and broadcast: `CLOSEOUT.md` at the series root with the five sections the brief names (gate record with per-lane execution facts, benchmark summary aggregated from leaves 01/02/04/09/17's throwaway-benchmark results, drift/consistency actions with evidence, the aggregated deferred-findings ledger organized by future-issue candidate, residual risks). The deferred-findings aggregation deserves structure: each entry carries source leaf, file:line, why-deferred (behavior class), and suggested future-issue grouping — planning already shows natural clusters (silent-catch ledgers across 02/09/10/16, heuristic-engine limitations in 11, vocabulary harmonization, stale-build reinstall if leaf 16's fork chose document-drift). The broadcast goes through the broadcast-issue skill contract; the plan should confirm per-leaf broadcasts fired (Decision 17) by checking whatever trail broadcast-issue leaves, and note gaps honestly rather than back-filling.

One sequencing note the brief implies but the plan should state: this leaf runs **after leaf 17 has already modified the lifecycle machinery and mirrors** — so the closeout's mirror-parity and payload-identity checks are verifying leaf 17's end state, and any failure there is a leaf-17 regression to report, not something this leaf silently repairs. Same for gate failures generally: this leaf's Non-Goals mean a red gate at closeout is *finding, then repair only via Part III-safe fixes or escalation* — the plan must resist the completionist urge to fix whatever it finds.

# Recommended Direction

1. Derive the gate inventory live from package.json plus the per-leaf runner lists in the seventeen implementation plans; run everything with per-lane execution-fact recording (what ran, what skipped, why). Re-verify the three identity contracts (mirror role-swap diffs, payload byte-identity, browser-core mirror diff).
2. Index audit: `docs:audit-drift` plus a manual sweep of rows for every leaf-touched surface (the auditor validates paths, not truthfulness — the manual sweep checks purposes against post-polish reality); repairs with per-row evidence.
3. Terminology sweep behind the frozen-token exclusion filter; spawn-lane reduction executed per the runtime-reachability test with the prose-matching hook tests as the tripwire; all other deferred cross-leaf items dispositioned (fix under Part III, or ledger).
4. Stratified pre-committed spot-check with fix-or-log discipline and the >3-findings flag rule.
5. CLOSEOUT.md with the five sections plus the structured deferred ledger; broadcast last, after the operator has seen the report (the broadcast announces a closed series — it should not precede the operator's read of what closed).

# Risks

- The dominant risk is scope creep in reverse: this leaf sees the whole tree and every unfixed wart; without the Non-Goals discipline it becomes an eighteenth polish leaf. The fix-or-log bar (Decision 16 class only) and the pre-committed sample keep it contained.
- "All gates green" can be false comfort if environment-dependent lanes silently skipped; per-lane execution facts are the mitigation.
- The spawn-lane reduction is the one substantive edit this leaf owns, and it touches always-injected and dispatch-adjacent files (orchestrator.md, llm-context.md) last-in-series with no leaf behind it to catch breakage — stage it early in the leaf, full gate suite after, so there is runway to revert.
- The terminology sweep without the exclusion filter would be the series' most efficient way to break frozen tokens at the last moment; the filter is built first, from the leaves' own frozen maps, and the sweep runs read-only until the filter exists.
- Aggregating seventeen plans' deferred findings risks transcription loss; the ledger should quote each source plan's own wording with a path reference rather than paraphrase.

# Simpler Alternative

Gates-plus-report only: run the full suite, write CLOSEOUT.md, broadcast; skip the terminology sweep, index manual sweep, and spot-check. This satisfies the letter of "verify and close" but abandons the leaf's unique purpose — it is the only place cross-leaf drift is visible — and leaves the deferred spawn-lane reduction homeless (it was deferred *to this leaf* by two briefs). Rejected; the sweep and spot-check are the leaf's actual content.

# Checklist

- [ ] Workstream A: gate inventory derived live; full suite run with per-lane execution facts; mirror/payload/browser-core identity contracts re-verified; failures reported as findings (repair only Part III-safe or escalate).
- [ ] Workstream B: drift audit + manual index sweep with per-row evidence; frozen-token exclusion filter built from leaf frozen maps; terminology sweep with per-fix evidence; spawn-lane reduction per runtime-reachability test with hook prose-tests green; excluded surfaces respected (canonical-data-sources rows, verdict vocab, role-swap terms).
- [ ] Workstream C: stratified pre-committed sample (~10/leaf, recorded); fix-or-log with the >3-findings flag; deferred ledger aggregated with source-quoted entries grouped into future-issue candidates.
- [ ] Workstream D: CLOSEOUT.md five sections complete (gate record, benchmarks, actions, ledger, residual risks incl. tsconfig tension); per-leaf broadcast trail confirmed with gaps noted; closeout broadcast sent after operator review of the report.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus the live gate inventory and cross-leaf couplings surfaced in series planning (2026-07-01); rebuttal pending Codex's independent position.
