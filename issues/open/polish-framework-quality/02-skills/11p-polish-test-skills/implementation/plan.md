# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/`
Status: C-ready; review addendum repairs completed and re-check is next.

## Inherited Intent Snapshot

Requested change: Polish test-* skills (~22.2k lines of audit and verification skills) to quality-standards Parts I–II.
Execution outcome sought: the leaf's scope conforms to `.claude/docs/quality-standards.md` with observable audit behavior byte-for-byte preserved — identical verdicts, report shapes, thresholds, HALT strings, and schemas.
Why this implementation matters now: these skills judge every deliverable; ambiguous criteria prose directly degrades audit quality.
Constraints and exclusions: the seed's Operator-Locked Decisions bind in full; verdict vocabulary and report schemas are frozen; discovered behavior defects are preserved-and-logged, never fixed.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

The nine `test-*` skill folders under `.claude/skills/` (subroutines, libraries, scripts, fixture harness code), excluding fixture corpora. Prose gets a Part II pass; TypeScript gets a Part I pass; the `audit-core.ts` three-module split is a default deliverable per planning Fork 3. Parity instruments: `bun run test:audit-design-impeccable`, `bun run test:audit-pbn-network`, `bun run test:content-quality`, `bun run test:proper-noun-consistency` (`package.json:26–29`) plus unconditional `bun run framework:verify` (`package.json:56`). The four family runners are non-collapsible into `framework:verify`, which omits `test:audit-pbn-network` and `test:proper-noun-consistency`.

Skill edits happen in the issue worktree during implement-issue. Consult artifacts — this plan, the ledger, deferred-findings handoff — stay in the primary checkout.

## Non-Goals

- No criteria-threshold, verdict-vocabulary, or report-schema changes; no audit-coverage changes.
- No frontmatter edits except `description`.
- No edits to shared validator libraries (leaf 05) these skills dispatch; no edits to hooks paths (leaf 01) or workspace libraries (leaf 15) — pinned, not touched.
- No fixing of discovered behavior defects (silent dispatch fallthrough, minSites skip, heuristic-engine limitations, severity-table ordering bug) — byte-preserved and logged as deferred findings.
- No cross-skill extraction of duplicated helpers (`walkMarkdown` ×3) — aligned in place with a rejected-extraction note.
- No harmonization of cross-skill verdict-vocabulary inconsistencies — recorded and handed to leaf 18.

## Deliverables

- `implementation/ledger.md` (primary checkout, referenced from this plan; `plan.md` remains the judge file): verdict-vocabulary ledger with per-skill sections plus cross-skill inconsistency appendix; frozen map written as literal grep-able tokens; pinned cross-leaf imports with re-run triggers; test-review-code vs quality-standards criteria inventory; runner-backed vs prose-only classification; runner baselines; per-file parity notes; deferred-findings handoff addressed to leaf 18. No existing phase-file primitive covers a bulk inventory artifact — the canonical model names only `plan.md`/`claude.md`/`codex.md` — so this one companion file is the smallest addition.
- Polished criteria prose (Part II) and runner scripts (Part I) with a parity note per changed file.
- `audit-core.ts` decomposed behind a stable facade: `audit-io.ts`, `audit-checks.ts`, `audit-report.ts`, with `audit-core.ts` retained as the entry module re-exporting the existing public surface verbatim so all 21 wrapper import sites on `./audit-core` are untouched.
- Structured deferred-findings section addressed to leaf 18; reference-index rows updated only where purposes changed.

## Risks

- **Split-step parity noise (highest):** a move that changes hoisting or module-init order could alter behavior invisibly to fixtures. Mitigation: io → checks → report dependency order, byte-identical function bodies, re-export facade, pbn runner plus `bun run hooks:typecheck` after each step, and the bounded abort path — stop at the first noisy step, keep proven cleanup, defer the remainder.
- **Prose-only skills have no mechanical verdict check beyond the token diff:** a rewording could shift criterion meaning without touching a frozen token. Mitigation: de-hedge only where meaning is provably identical; anything that sharpens a criterion escalates or defers; parity notes force per-file attestation.
- **Escalation latency:** the two technical-seo escalations are raised at the end of Stage 1; if answers have not arrived when Stage 3 reaches technical-seo, those two spans are skipped-and-deferred, not blocking.
- **Baseline reds:** a red on any of the four family runners at baseline blocks all edits — halt and escalate. A red inside `framework:verify` outside this leaf's owned gates is recorded as a baseline discriminator and does not block, unless it obscures parity proof for this leaf's surfaces.
- **Cross-leaf import drift:** `resolveRepoPathField` (leaf 01), `normalizeOrigin` (leaf 15), humanizer-validator ×4 and the impeccable INDEX.md path (leaf 05) can change under this leaf; the ledger's pinned-import re-run triggers name which runners to re-run.

## Ordered Execution Structure

Execution order is Stage 0 → 1 → 2 (scripts) → 3 (prose) → 4. The planning brief's B-before-C listing was scope grouping, not a dependency — the two workstreams touch disjoint files. Scripts run before prose so the parity baseline is freshest for the highest-risk work and so the operator escalation round-trip (raised at Stage 1 exit) overlaps script work instead of blocking prose. This inversion is recorded here explicitly, not applied silently.

**Stage 0 — baseline (Workstream A part 1).** In the worktree, run the four family runners and `bun run framework:verify`; record exit codes and any pre-existing failures in the ledger. Red on a family runner: halt and escalate before any edit. Red in `framework:verify` outside this leaf's gates: record as discriminator, proceed.

**Stage 1 — inventory (Workstream A part 2; blocking, no edits before completion).** Build `implementation/ledger.md`:
- Verdict-vocabulary ledger: per-skill sections (every verdict token, severity label, case variant, location) plus cross-skill inconsistency appendix (deliverable's dual verdict/severity systems incl. `check-merge.md`; the `review-needed` orphan at `spider-findings-triage.md:57`), addressed to leaf 18.
- Frozen map as grep-able literal tokens: HALT prose spans (`anti-ai-smell.md:232`, `anti-ai-design-smell.md:171`), halt codes (`audit-core.ts:311–328`), `_schema_version: "1.0.0"`, `CONTENT_DEPTH_FLOORS`, `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, `binds_to_pass == 1`, heuristic constants.
- Pinned cross-leaf imports with re-run triggers: humanizer-validator ×4 and impeccable INDEX.md path (leaf 05), `resolveRepoPathField` (leaf 01), `normalizeOrigin` (leaf 15).
- test-review-code vs quality-standards criteria inventory (criterion → where each doc stands → conflict y/n); conflicts recorded as tensions, no semantic edits either side.
- Runner-backed (impeccable, pbn, content-quality, test-verify) vs prose-only (deliverable, technical-seo, backlink-portfolio, 7r, review-code) classification.
- Stage exit: escalate `severity-classification.md:101` ordering bug (`High > 3` subsumed by `High > 0`) and `:162` `"5+"` vs `"> 5"` ambiguity to the operator with both readings spelled out. Corrected path: `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`.

**Stage 2 — scripts (Workstream C, Part I).**
- 2a: extract `audit-io.ts` (`readHandoff`, `readConfig`, `readJson`, `writeJson`, `writeText`, `hashFile`, `hashTree`, `walkFiles`, `appendPhaseLogEvent`, `commandOutput`, `runtimePackageVersion`); `audit-core.ts` re-exports; pbn runner + `hooks:typecheck` green.
- 2b: extract `audit-checks.ts` (the `check*` functions plus private helpers, heuristic engines `textVector`/`structuralHash`/`checkLlmTic` byte-identical); re-export; gates green.
- 2c: extract `audit-report.ts` (`runPerSite`, `runPerSiteStrict`, `failPerSite`, `buildPayload`, `runNetworkComparison`, `buildPairwiseResults`, `postAudit` and validators); re-export; gates green. `audit-core.ts` retains types, `AuditHalt`, frozen constants and halt codes, `preflight`, `runNamedCheck` with its silent-pass fallthrough (`:351–370`) byte-preserved, the minSites silent skip (`:526`) byte-preserved, and `runCli`. Both traps logged as deferred defects at the point of work.
- Abort path (verbatim from planning): if any step cannot prove parity cleanly, stop, keep the local cleanup already proven, record the remainder as a deferred finding.
- 2d: Part I pass over remaining TS — `run-ahrefs.ts` (soft-fail at `:444` kept; clarifying comment only if none exists), `content-depth-core.ts` (`CONTENT_DEPTH_FLOORS` untouched, advisory-only behavior preserved), test-verify scripts (proper-noun source-key behavior preserved); `walkMarkdown` aligned in place ×3 with rejected-extraction note; CJS extractors format-only, bare-error behavior noted not changed.

**Stage 3 — prose (Workstream B, Part II; thresholds, verdicts, severities byte-frozen).**
- `description` frontmatter tuned per skill (40–80 words), checked against reference-index wording.
- Order: `test-audit-7r` and small dispatch skills → technical-seo criteria prose applying operator answers (if unanswered, the two escalated spans are skipped-and-deferred) → backlink-portfolio sub-sliced by setup/pull/analysis/validation/report/review → deliverable verdict tables per Fork 2: verify runtime reachability of all four verdict surfaces (`SKILL.md:344`, `subroutines/reporting/qa-report.md:34`, `kit/qa-report.md`, and `finalize/check-merge.md`'s separate system), consolidate to one canonical statement with tokens verbatim, keep any copy whose load path would lose the table; pointer from SKILL.md to the `check-merge.md:65` escalation rule → review-code embedded template `version: 2.0.0` aligned to frontmatter 2.1.0 (`SKILL.md:309`) → the two anti-ai smell files last with a `bun run test:audit-design-impeccable` re-run after every edit; HALT prose byte-frozen.
- De-hedging only where meaning is provably identical; sharpened criteria escalated or deferred.

**Stage 4 — closeout (Workstream D).**
- Frozen-token grep-diff empty against the ledger's frozen map.
- Four family runners green; full `bun run framework:verify` green (unconditional), judged against the Stage 0 baseline discriminator.
- Parity note per changed file complete in the ledger.
- Deferred findings recorded and addressed to leaf 18: cross-skill vocabulary inconsistencies, silent fallthrough, minSites skip, heuristic-engine limitations, `review-needed` orphan, dead pass-2 path (`anti-ai-design-smell.md:67`), severity-classification path correction, any aborted split remainder.
- Reference-index rows updated only where purposes changed.

## Review Addendum

QA reviewer pass (2026-07-02):

- [x] Add or explicitly waive a `.claude/docs/reference-index.md` row for the new `.claude/skills/test-audit-pbn-network/scripts/audit-io.ts` module. Resolved by adding the `audit-io.ts` row in the worktree reference index.
- [x] Complete or explicitly defer the Stage 2d remaining-TS pass. Resolved as an explicit no-change/defer: `run-ahrefs.ts`, `content-depth-core.ts`, test-verify scripts, `walkMarkdown` duplication, and CJS extractors were inventoried; no safe behavior-preserving edits were necessary, and speculative cleanup remains deferred under the non-goals.
- [x] Complete or explicitly defer the Stage 3 deliverable consolidation/pointer work. Resolved by adding the `finalize/check-merge` pointer to `test-audit-deliverable/SKILL.md` and retaining the four verdict surfaces because each is a distinct load path; table removal would risk dropping a contract from at least one surface.
- [x] Record final closeout evidence in the ledger if already run: QA reran `bun run framework:verify` and recorded the closeout gate in the ledger.

QA verification run in this pass: `bun run test:audit-pbn-network`, `bun run hooks:typecheck`, `bun run framework:verify`, `git --no-pager diff --check`, frozen-token `rg` scan, targeted diff review of all listed implementation files, and reference-index `audit-io` lookup.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified all four repair items against live surfaces (nine-skill Part II disposition table, circular-dependency parity note plus leaf-18 remainder, corrected Status line, single-newline `audit-io.ts` EOF with `diff --check` exit 0) and re-ran all gates green (four family runners, `hooks:typecheck`, `framework:verify`). Both reviewer subsections are clean; merge-ready pending operator approval.

#### Fix Checklist

- [x] Record a per-skill Part II disposition in `implementation/ledger.md` for the body prose of the nine skills. Resolved by adding one disposition line per skill under `## Part II Body-Prose Disposition`.
  - [x] One line per skill: conforms, or the reason no provably-identical de-hedge was safe under the frozen-token constraints.
- [x] Record the deliberate `audit-core.ts` ↔ `audit-io.ts` circular dependency in the ledger's Stage 2a parity note (`audit-io.ts:5` imports `AuditHalt` back from the facade; safe because usage is deferred to call time and all 44 PBN fixtures pass) and add breaking it to the deferred `audit-checks.ts`/`audit-report.ts` remainder for leaf 18.
- [x] Update this plan's `Status:` line (line 4) — it now records C-ready re-check readiness.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The implementation is functionally consistent with the contract in the reviewed surfaces, but one required whitespace fix remains because `git --no-pager diff --check main...HEAD` fails on the new `audit-io.ts` file.

#### Fix Checklist
- [x] Remove the extra blank line at EOF in `.claude/skills/test-audit-pbn-network/scripts/audit-io.ts` so `git --no-pager diff --check main...HEAD` passes.

## Regression Checklist

- [x] Stage 0: four family runners + `framework:verify` baselined in the worktree; family-runner red halts; framework-only red recorded as discriminator.
- [x] Stage 1: `implementation/ledger.md` complete (verdict ledger + appendix, grep-able frozen map, pinned imports + re-run triggers, criteria inventory, skill classification); escalations raised with both readings.
- [x] Stage 2a–2c: three-step facade split, pbn runner + `hooks:typecheck` green per step; `runNamedCheck` fallthrough and minSites skip byte-preserved and logged; 21 wrapper import sites untouched.
  - QA note: Stage 2a is complete and re-verified; Stage 2b/2c are explicitly deferred after the recorded abort, satisfying the plan's bounded abort path.
- [x] Stage 2d: remaining TS Part I pass; heuristic engines untouched; `walkMarkdown` aligned with rejection note; CJS extractors format-only.
  - QA note: completed as explicit no-change/defer after inventory. Existing behavior is preserved; `walkMarkdown` remains local x3 under the non-goal rejecting cross-skill extraction.
- [x] Stage 3: prose polished in order; anti-ai files last with per-edit impeccable runs; deliverable four-surface verify-then-consolidate; version fact fix; descriptions checked against reference-index.
  - QA note: description changes, review-code version fact fix, and deliverable `finalize/check-merge` pointer are evidenced; duplicate verdict tables are retained because their load paths are distinct.
- [x] Stage 4: frozen-token grep-diff empty; all gates green vs baseline; parity notes complete; deferred findings handed to leaf 18; index rows updated only where purposes changed.
  - QA note: PBN/typecheck/framework/frozen-token evidence exists, and the new `audit-io.ts` indexed-scope row is present.

## Rollout Notes

No runtime rollout — skill files and in-repo scripts only. Merge risk concentrates in `audit-core.ts` module layout; the facade keeps every consumer import stable, so sibling leaves and external callers see no path changes. If the split aborts mid-way, the proven extracted modules plus facade remain a valid intermediate state (each step ends green).

## Done Means

All nine audit skills conform or carry justifications, the four family runners and `framework:verify` are green against the Stage 0 baseline, every audit verdict pathway is byte-identical, and `implementation/ledger.md` with parity notes plus the deferred-findings handoff to leaf 18 exists.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- `.claude/skills/test-review-code/SKILL.md`

## Doc/Code Tensions

- Planning brief's grounding anchor cites `test-audit-technical-seo/subroutines/severity-classification.md`; the live file is under `libraries/` (confirmed against the live tree). Corrected here; correction itself is a deferred finding for leaf 18's records.
- `framework:verify` omits `test:audit-pbn-network` and `test:proper-noun-consistency` (`package.json:56` confirmed) — the four family runners are independent gates, never collapsed.
- Inherited from planning, still binding: `anti-ai-design-smell.md:67` dead pass-2 path preserved; deliverable skill runs two verdict/severity systems; review-code template version mismatch scheduled as fact fix; review-code criteria overlap with quality-standards inventoried, not edited.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis written from both consultant positions plus both rebuttal addendums; forks resolved: facade split with named module boundaries adopted, `implementation/ledger.md` adopted, scripts-before-prose order adopted with explicit recording, gate-zero absorbed into this synthesis, baseline halt policy differentiated per Codex, deliverable verification widened to four surfaces (2026-07-02).
- Review cycle 1 — checked by Claude (Claude Fable 5): independently re-ran the four family runners, `hooks:typecheck`, and `framework:verify` (all green); verified facade split, frozen tokens, wrapper import sites, and reference-index row. Found three record-keeping repairs (per-skill Part II disposition, circular-dependency parity note, stale Status line); routed `C-ready -> C-fix` (2026-07-02).
- 2026-07-02 Codex review (GPT-5 Codex): one required `diff --check` whitespace fix recorded; issue routed to C-fix.
- 2026-07-02 reconciliation (Claude, Claude Fable 5): Codex's review subsection was written into the stale worktree copy of this plan; copied verbatim into this canonical primary copy per this plan's consult-artifact rule. Codex's `C-ready -> C-fix` transition landed first; Claude's identical composed target held without a second write.
- 2026-07-02 C-fix repair (Codex, GPT-5 Codex): completed Claude's three record-keeping repairs in the primary plan/ledger and Codex's EOF whitespace repair in the worktree `audit-io.ts`.
- Review cycle 2 — checked by Claude (Claude Fable 5): re-check of the repair pass; all four fix items verified against live surfaces and all gates re-run green (four family runners, `hooks:typecheck`, `framework:verify`, `diff --check` exit 0). Composed result merge-ready; phase already `C-ready`, held without transition; recorded merge-ready, awaiting operator approval (2026-07-02).
