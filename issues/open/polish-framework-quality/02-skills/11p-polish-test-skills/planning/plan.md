# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/`

## User Intent Snapshot

Polish test-* skills (~22.2k lines of audit and verification skills).

- Requested change: bring all `test-*` (9 skills) folders up to quality-standards Parts I–II with audit behavior preserved.
- Outcome sought: identical audit verdicts and report shapes with clearer criteria prose.
- Why this matters now: these skills judge every deliverable; ambiguous criteria prose directly degrades audit quality.
- Constraints and exclusions: seed Operator-Locked Decisions bind; verdict vocabulary and report schemas frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01); planning synthesis completed 2026-07-02.

## Observed Symptom

Audit skills carry the framework's judging logic in sprawling prose and scripts.

Concretely: `test-verify` (render-coverage, meta-content-coverage, proper-noun consistency slices), `test-audit-deliverable`, `test-audit-technical-seo` (schema-recommendation planning subroutines for local/national/ecommerce), `test-audit-design-impeccable`, `test-audit-pbn-network`, `test-audit-backlink-portfolio`, `test-audit-7r`, `test-content-quality`, `test-review-code`.

Measured inventory from the planning scan: `test-audit-backlink-portfolio` (~4.4k markdown + 1,784 TS, `run-ahrefs.ts` 730 lines, no package runner), `test-audit-technical-seo` (~3.5k markdown), `test-audit-deliverable` (~2.2k markdown, SKILL.md 424 embedding a report template, verdict table, and checklist), `test-audit-pbn-network` (~1k markdown + 1,280 TS with `audit-core.ts` a 1,162-line monolith), `test-audit-7r` (~980 markdown dispatch scaffold), `test-content-quality` (~230 markdown + 1,046 TS), `test-verify` (~550 markdown + 573 TS + two small CJS extractors), `test-audit-design-impeccable` (~286 markdown + fixtures runner), `test-review-code` (459-line SKILL.md, prose-only).

## Expected Behavior

Identical audit verdicts and report shapes with clearer criteria prose.

Observable end state: `test:audit-design-impeccable`, `test:audit-pbn-network`, `test:content-quality`, `test:proper-noun-consistency` runners green; identical verdict tokens, severity vocabularies, and report file shapes.

## Scope Of The Leaf

.claude/skills/test-*/** excluding fixtures and test corpora.

Named surfaces: the 9 skill folders with their subroutines, libraries, scripts, and fixtures harnesses (harness code polishable; fixture corpora excluded). Runner locations confirmed live: `test/run-fixtures.ts` for impeccable/pbn/content-quality, `scripts/verify-proper-noun-consistency-fixtures.ts` for test-verify (`package.json:26–29`).

## Non-Goals

- No criteria-threshold, verdict-vocabulary, or report-schema changes; no audit-coverage changes.
- No frontmatter edits except `description`.
- No edits to shared validator libraries (leaf 05) these skills dispatch.
- No fixing of discovered behavior defects (silent dispatch fallthrough, minSites skip, heuristic-engine limitations, severity-table ordering bug) — they are preserved byte-for-byte and logged as deferred findings.
- No cross-skill extraction of duplicated helpers (`walkMarkdown` ×3) — no shared home exists inside `test-*`; `_shared` is leaf 05's surface.
- No harmonization of cross-skill verdict-vocabulary inconsistencies — recorded and handed to leaf 18's closeout.

## Deliverables

- Verdict-vocabulary ledger: one artifact, per-skill sections, plus a cross-skill inconsistency appendix (every token, case variant, location).
- Frozen map: HALT strings (incl. the two fixture-matched anti-ai smell files), thresholds, sentinels, schema versions, and pinned cross-leaf imports.
- test-review-code vs quality-standards criteria inventory (criterion → where each doc stands → conflict y/n).
- Polished criteria prose and runner scripts with a parity note per changed file.
- `audit-core.ts` decomposed into in-skill modules under the per-step runner gate (with a bounded abort path).
- Structured deferred-findings section addressed to leaf 18; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index test-* rows, package.json test:* runners, live scans of all nine skill folders (both consultants), `planning/claude.md` and `planning/codex.md` independent positions, both rebuttal addendums, and the operator-requested round-2 counter-rebuttal in `planning/claude.md`.

## Findings

- Four package runners exercise this family directly — the leaf's parity instruments; `test:content-quality` and `test:audit-design-impeccable` also run inside `framework:verify` (`package.json:56`).
- Verdict vocabulary is frozen AND internally inconsistent, across and within skills: `block`/`fix-required`/`approve` (test-review-code, duplicated ×2), `pass`/`fail`/`needs-revision` (test-audit-deliverable, duplicated ×3) alongside that same skill's `check-merge.md` running `PASS`/`FAIL`/`PARTIAL` plus a second severity system, `pass`/`needs-work`/`critical-issues` (technical-seo), `PASS`/`FAIL` (test-verify), and a `review-needed` orphan (`spider-findings-triage.md:57`) defined in no verdict table. All frozen; inconsistencies are deferred findings for leaf 18, never harmonized here.
- Frozen surfaces beyond verdicts, confirmed live: HALT strings in `anti-ai-smell.md:232` and `anti-ai-design-smell.md:171` fixture-matched by `test-audit-design-impeccable/test/run-fixtures.ts:73` (`pass2Blocked`); `audit-core.ts` halt codes (`:311–328`); `_schema_version: "1.0.0"` in readiness/payload JSON; `CONTENT_DEPTH_FLOORS` constants (`test-content-quality/scripts/content-depth-core.ts:9`); the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel (`audit-core.ts:310`); the `binds_to_pass == 1` rule (`anti-ai-smell.md:46`).
- Cross-leaf couplings to pin with re-run triggers: four files import `_shared/libraries/humanizer-validator` (leaf 05); the impeccable runner hardcodes the `impeccable-design-contract` INDEX.md path (leaf 05); `audit-core.ts` imports `resolveRepoPathField` from hooks (leaf 01) and `normalizeOrigin` from a workspaces satellite library (leaf 15) — the series' only skill→workspace code import.
- `audit-core.ts` behavioral traps, preserve-and-log, named at the point of work: `runNamedCheck` silently passes unrecognized checkIds (`:351–370`); the network-comparison lane silently skips below 2 sites instead of reporting `INSUFFICIENT_SITES` (`:526`). Heuristic engines (`textVector` `:655`, `structuralHash` `:663`, `checkLlmTic` `:692`) are calibrated behavior — frozen.
- Prose defects with dispositions: `severity-classification.md:101` ordering bug (`High > 3` subsumed by `High > 0`) and `"5+"` vs `"> 5"` boundary ambiguity (`:162`) — escalate to operator during implementation with both readings spelled out; `check-merge.md:65` holds the sole cross-category escalation rule absent from SKILL.md — additive pointer; test-review-code template `version: 2.0.0` vs frontmatter 2.1.0 (`SKILL.md:309`) — fact fix; `anti-ai-design-smell.md:67` documents a pass-2 path blocked at runtime by `disable-model-invocation: true` — recorded tension, not deleted.
- `run-ahrefs.ts:444` deliberately soft-fails competitor pulls into `failures[]` — documented-deliberate; clarifying comment only if none exists.
- Runner coverage is uneven: impeccable/pbn/content-quality/test-verify are runner-backed; the other five skills are prose-only or manually verifiable — each skill is classified and both classes require parity notes.

## Recommended Direction

Part II for audit criteria prose; Part I for runner scripts; report-shape strings frozen.

Judge synthesis: both consultants converged on inventory-before-edit, freezing all machine-parsed and fixture-matched strings, no new shared abstractions, staging fixture-matched anti-ai prose last, and mandatory deferred-findings output. Three forks were resolved on evidence:

1. **Inventory shape** — Merged: one ledger artifact with per-skill sections (Codex's execution grain) plus a cross-skill inconsistency appendix (Claude's requirement); a purely per-skill inventory cannot record the cross-skill inconsistencies that constitute the family's central deferred finding.
2. **Deliverable verdict-table duplication** — Claude's default adopted: verify runtime reachability of each of the three copies (SKILL.md, `subroutines/reporting/qa-report.md`, `kit/qa-report.md`), then consolidate to one canonical statement with tokens byte-identical and pointers replacing restatements; Codex's keep-that-copy posture is the automatic per-copy fallback whenever verification fails. Evidence: this skill has already drifted internally (`check-merge.md` runs a second verdict/severity system), and unverified duplication is the drift mechanism.
3. **`audit-core.ts` split** — Merged: the three-module split (checks / readiness-io / report-assembly) is a default deliverable, not an option, because Workstream C's Part I mandate on this 1,162-line file means decomposition; executed stepwise with `bun run test:audit-pbn-network` green after each step, with Codex's abort path adopted verbatim — if any step cannot prove parity cleanly, stop, keep the local cleanup already proven, and record the remainder as a deferred finding.

Scope posture (both sides agree): every discovered behavior defect is preserved byte-for-byte and logged; Part III permits logging defects, not fixing them during polish. De-hedging proceeds only where a hedge has provably identical meaning without it; anything that sharpens a criterion is a threshold change — escalate or defer.

## Decision

Approved shape for implementation planning:

- Workstream A (inventory, before any edit): verdict-vocabulary ledger (per-skill sections + cross-skill appendix), frozen map with pinned cross-leaf imports, review-code vs quality-standards criteria inventory, runner-backed vs prose-only classification of all nine skills, four runners baselined.
- Workstream B (prose, Part II): small/dispatch skills first → technical-seo and backlink-portfolio criteria prose (backlink-portfolio sub-sliced by setup/pull/analysis/validation/report/review) → deliverable verdict-table consolidation per Fork 2 → the two anti-ai smell files last with per-edit runner re-runs. Descriptions tuned and checked against reference-index wording. Severity-table bug and `"5+"` ambiguity escalated to the operator, not silently resolved.
- Workstream C (scripts, Part I): `audit-core.ts` split per Fork 3; Part I pass over remaining TS; `walkMarkdown` aligned in place with rejected-extraction note; CJS extractors format-only.
- Workstream D (verification): four runners plus full `bun run framework:verify` (unconditional) green; frozen-token grep-diff empty; deferred findings recorded and addressed to leaf 18.

## Detailed Checklist

Workstream A — inventory (blocking; no edits before completion):
- [ ] Enumerate the 9 skills; classify each as runner-backed (impeccable, pbn, content-quality, test-verify) or prose-only/manual (deliverable, technical-seo, backlink-portfolio, 7r, review-code).
- [ ] Verdict-vocabulary ledger: per-skill sections listing every verdict token, severity label, case variant, and file location; cross-skill inconsistency appendix (incl. deliverable's dual system, the `review-needed` orphan) with severity, addressed to leaf 18.
- [ ] Frozen map: HALT prose spans (`anti-ai-smell.md:232`, `anti-ai-design-smell.md:171`), halt codes (`audit-core.ts:311–328`), `_schema_version`, `CONTENT_DEPTH_FLOORS`, `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, `binds_to_pass == 1`, heuristic constants; pinned cross-leaf imports (humanizer-validator ×4, impeccable INDEX.md path, `resolveRepoPathField`, `normalizeOrigin`) with re-run triggers.
- [ ] test-review-code vs quality-standards criteria inventory; conflicts recorded as Doc/Code tensions, no semantic edits to either side.
- [ ] Baseline the four runners: `bun run test:audit-design-impeccable`, `bun run test:audit-pbn-network`, `bun run test:content-quality`, `bun run test:proper-noun-consistency`.

Workstream B — prose polish (Part II; thresholds, verdicts, severities byte-frozen):
- [ ] `description` frontmatter tuned per skill (40–80 words), each checked against reference-index wording and skill-selection intent.
- [ ] `test-audit-7r` and small dispatch skills first.
- [ ] `test-audit-technical-seo` criteria prose; escalate `severity-classification.md:101` ordering bug and `:162` `"5+"` ambiguity to operator with both readings spelled out.
- [ ] `test-audit-backlink-portfolio` sub-sliced by surface: setup / pull / analysis / validation / report / review.
- [ ] `test-audit-deliverable`: verify runtime reachability of all three verdict-table copies, consolidate to one canonical + pointers with tokens verbatim, keep any copy whose path would lose the table; pointer from SKILL.md to `check-merge.md:65` escalation rule.
- [ ] `test-review-code`: align embedded template `version: 2.0.0` to frontmatter 2.1.0 (`SKILL.md:309`).
- [ ] Anti-ai smell files last: per-edit `bun run test:audit-design-impeccable` re-runs; HALT prose byte-frozen.
- [ ] De-hedging only where meaning is provably identical; sharpened criteria escalated or deferred.

Workstream C — script polish (Part I):
- [ ] `audit-core.ts` three-module split (checks / readiness-io / report-assembly), pbn runner green after each step; `runNamedCheck` silent-pass fallthrough (`:351–370`) and minSites silent skip (`:526`) byte-preserved and logged; abort path: on any noisy parity step, stop, keep proven local cleanup, defer the remainder.
- [ ] Part I pass over remaining TS (run-ahrefs.ts, content-depth-core.ts, test-verify scripts); heuristic engines untouched; `run-ahrefs.ts:444` soft-fail kept, clarifying comment only if none exists.
- [ ] `walkMarkdown` aligned in place across its three copies; rejected cross-skill extraction recorded with reason (no shared home inside `test-*`).
- [ ] CJS extractors (`extract-css-classes.js` et al.) format-only; bare-error behavior noted, not changed.
- [ ] Parity note per changed file.

Workstream D — verification and preservation:
- [ ] Four family runners green; full `bun run framework:verify` green (unconditional).
- [ ] Frozen-token grep-diff empty against the Workstream A ledger and frozen map (verdicts, severities, thresholds, HALT prose, sentinels, schema versions).
- [ ] Deferred findings recorded and addressed to leaf 18: cross-skill vocabulary inconsistencies, silent fallthrough, minSites skip, heuristic-engine limitations, `review-needed` orphan, dead pass-2 path, any aborted split remainder.
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green including test-* fixture runners; parity note per changed file.

Checkable: the four runners and `framework:verify` exit 0; verdict/threshold/HALT-token diff against the ledger is empty; parity notes complete; ledger, frozen map, criteria inventory, and deferred-findings section delivered; escalation items (severity-table bug, `"5+"` ambiguity) surfaced to the operator rather than resolved silently.

## Constraints And Exclusions

Verdict vocabulary, report schemas, and gate names frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 10, 16, 19, 20 (see seed). Behavior defects are logged, never fixed; heuristic constants and calibrated engines untouched; cross-leaf surfaces (leaves 01, 05, 15) pinned, not edited.

## Done Means

All 9 audit skills conform or carry justifications, the four runners and framework:verify are green, every audit verdict pathway is unchanged, and the ledger plus deferred-findings handoff to leaf 18 exists.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-technical-seo/subroutines/severity-classification.md`
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- `.claude/skills/test-review-code/SKILL.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `anti-ai-design-smell.md:67` documents a pass-2 path that `disable-model-invocation: true` blocks at runtime — documented intent for dead code; preserved and recorded, not deleted.
- `test-audit-deliverable/SKILL.md` claims to summarize a flow whose sole cross-category escalation rule lives only in `check-merge.md:65`; the same skill runs two verdict and two severity systems.
- `test-review-code` SKILL frontmatter version 2.1.0 vs embedded template `version: 2.0.0` (`SKILL.md:309`) — fact fix scheduled in Workstream B.
- `test-review-code` criteria overlap `quality-standards.md` (now the binding standard) — inventoried in Workstream A, no semantic edits either side.
- Consultant-position path correction: the impeccable fixtures runner lives at `test/run-fixtures.ts`, not `scripts/` (confirmed against `package.json:26`).

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Claude and Codex independent planning positions plus both rebuttal addendums written; operator-requested round-2 counter-rebuttal added in `planning/claude.md` (2026-07-02).
- Planning synthesis: forks resolved (merged ledger shape; verify-then-consolidate verdict tables with per-copy fallback; audit-core split as default deliverable with bounded abort path); `framework:verify` made unconditional (2026-07-02).
