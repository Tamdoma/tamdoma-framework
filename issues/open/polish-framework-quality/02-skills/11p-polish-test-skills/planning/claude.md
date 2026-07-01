# Position

Independent planning position for `polish-test-skills`, written from `planning/plan.md` plus a live scan of the nine skill folders. The peer consultant file was not read.

Measured inventory: `test-audit-backlink-portfolio` (~4.4k markdown + 1,784 TS, `run-ahrefs.ts` 730), `test-audit-technical-seo` (~3.5k markdown incl. `schema-recommendations-template.md` 425), `test-audit-deliverable` (~2.2k markdown, SKILL.md 424 embedding a report template at `:279–338`, verdict table `:344–347`, and checklist `:380–424`), `test-content-quality` (~230 markdown + 1,046 TS), `test-audit-pbn-network` (~1k markdown + 1,280 TS with `audit-core.ts` a 1,162-line monolith), `test-audit-7r` (~980 markdown, dispatch scaffold with no judgment logic), `test-audit-design-impeccable` (~286 markdown + 268-line fixtures runner), `test-verify` (~550 markdown + 573 TS + two small CJS extractors), `test-review-code` (459-line SKILL.md, prose-only) (`.claude/skills/`).

The finding that should shape this leaf's plan more than any other: **verdict vocabulary is frozen AND internally inconsistent, both across and within skills**. Confirmed live:

- `test-review-code`: `block`/`fix-required`/`approve` — duplicated between `SKILL.md:285` and `subroutines/validate-verdict.md:23`.
- `test-audit-deliverable`: `pass`/`fail`/`needs-revision` in **three copies** (`SKILL.md:344`, `subroutines/reporting/qa-report.md:34`, `kit/qa-report.md`) — while the same skill's `check-merge.md` uses `PASS`/`FAIL`/`PARTIAL` plus `CRITICAL`/`MAJOR`/`MINOR`/`INFO` severities (`:60`, `:78`) against the SKILL's `Critical`/`High`/`Medium`/`Low`. One skill, two verdict systems and two severity systems.
- `test-audit-technical-seo`: `pass`/`needs-work`/`critical-issues` (`subroutines/severity-classification.md:100`); `test-verify`: `PASS`/`FAIL`.

Reconciling any of this changes audit-report shapes downstream consumers may parse — the brief freezes verdict vocabulary explicitly. My position: the plan mandates a **verdict-vocabulary ledger** as a Workstream A deliverable (every token, every file, every case variant), the three-copy and two-copy duplications get reduced to one canonical statement per skill *with the tokens byte-identical* (pointers replace restatements — allowed because the tokens survive verbatim in the canonical copy that agents load), and the cross-skill and within-skill *inconsistencies* are recorded as deferred findings with severity, never harmonized here. This ledger is also a series-level artifact worth handing to leaf 18's closeout.

Frozen surfaces beyond verdicts, confirmed live: HALT strings in `anti-ai-smell.md:232` and `anti-ai-design-smell.md:171` are matched by the impeccable fixtures' `pass2Blocked` check (`.claude/skills/test-audit-design-impeccable/scripts/run-fixtures.ts:73`) — prose-is-contract again; `audit-core.ts` halt codes (`:311–328`) are fixture-matched; `_schema_version: "1.0.0"` in readiness/payload JSON (`audit-core.ts:393`, `:494` + the AJV schema); `CONTENT_DEPTH_FLOORS` constants (`.claude/skills/test-content-quality/scripts/content-depth-core.ts:9`); the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel (`audit-core.ts:310`); the `binds_to_pass == 1` rule (`anti-ai-smell.md:46`). Cross-leaf couplings: four files import `_shared/libraries/humanizer-validator` paths, the impeccable runner hardcodes the `impeccable-design-contract` INDEX.md path (`run-fixtures.ts:71`) — both leaf-05 surfaces; and `audit-core.ts` imports `resolveRepoPathField` from hooks (leaf 01) **and** `normalizeOrigin` from a workspaces satellite library (leaf 15) — the latter is the series' only skill→workspace code import and must be pinned in both plans (flagged here for synthesis propagation).

Code findings, dispositions:

- `audit-core.ts` (1,162 lines) is the leaf's decomposition candidate: check functions, readiness I/O, and report assembly in one file. In-skill module split with the fixture runner as instrument; TS already, so no conversion question. Two behavioral traps to preserve-and-log: `runNamedCheck` dispatches on string equality with a **silent `pass` fallthrough for unrecognized checkIds** (`:351–370`) — a misspelled check silently passes; and the network-comparison lane silently *skips* (rather than reporting `INSUFFICIENT_SITES`) when fewer than 2 sites (`:526`). Both are gate-outcome behavior; both get deferred-defect entries and byte-preserved semantics through the split.
- Heuristic engines that look improvable but are calibrated behavior, frozen: `textVector` 4-dimension word-count proxy powering the cross-site semantic-similarity threshold (`:655`), `structuralHash` regex without self-closing/entity handling (`:663`), `checkLlmTic` sentence split on `/[.!?]+/` with no abbreviation handling (`:692`). A polish pass must not "fix" these — each would change audit verdicts on real corpora.
- `run-ahrefs.ts:444` deliberately soft-fails competitor pulls into a `failures[]` array — documented-deliberate, keep with a clarifying comment only if none exists.
- `walkMarkdown` is duplicated ×3 across runners in different skill folders — same disposition as sibling leaves: align in place, record the rejected cross-skill extraction (no shared home inside `test-*`; `_shared` is leaf 05's).
- `extract-css-classes.js` (CJS, 50 lines) throws bare errors with no HALT contract — note-only; adding a HALT contract is new behavior.

Prose findings:

- `severity-classification.md:101` contains a real ordering bug: the table row `High > 3` is subsumed by `High > 0` — as written, one branch is unreachable. Fixing the table changes classification behavior (or at least resolves an ambiguity agents currently interpret) — escalate to the operator with both readings spelled out rather than silently picking one; same file has `"5+"` vs `"> 5"` boundary ambiguity (`:162`).
- `check-merge.md:65` holds the *sole* cross-category escalation rule (MAJOR in all 3 categories → CRITICAL) — absent from the SKILL.md that claims to summarize the flow; a pointer from SKILL.md is additive clarity.
- `spider-findings-triage.md:57` uses a `review-needed` label defined in no verdict table — vocabulary orphan for the ledger.
- `test-review-code` SKILL frontmatter says version 2.1.0 while its embedded template says `version: 2.0.0` (`SKILL.md:309`) — evidence-backed fact fix (align the template line to the frontmatter).
- `anti-ai-design-smell.md:67` describes a pass-2 path that cannot execute (`disable-model-invocation: true` blocks it at runtime; the file documents it as future work) — confirmed doc-of-dead-code; record in Doc/Code Tensions, don't delete (it is documented intent).
- On the brief's flagged overlap: `test-review-code` judges code by its own criteria while `quality-standards.md` is now the framework's binding standard. The right planning treatment is an inventory table (criterion → where each doc stands → conflict y/n) delivered in Workstream A, with conflicts recorded as tensions; no semantic edits to either side in this leaf.

# Recommended Direction

1. Workstream A delivers three artifacts before any edit: the verdict-vocabulary ledger (all nine skills, every token/case variant/location), the frozen map (HALT strings incl. the two prose-is-contract files, thresholds, sentinels, schema versions, cross-leaf imports), and the test-review-code vs quality-standards criteria inventory. Baseline the four runners (`test:audit-design-impeccable`, `test:audit-pbn-network`, `test:content-quality`, `test:proper-noun-consistency`).
2. Workstream B sequences prose: `test-audit-7r` and small skills first (dispatch scaffolds, low risk) → technical-seo and backlink-portfolio criteria prose (thresholds byte-frozen; the severity-table bug escalated, not fixed) → `test-audit-deliverable` verdict-table consolidation (three copies → one canonical + pointers, tokens verbatim) → the two anti-ai smell files last (fixture-matched HALT prose; runner re-run per edit).
3. Workstream C: split `audit-core.ts` into in-skill modules (checks / readiness-io / report-assembly) with the pbn runner green at each step and the two behavioral traps preserved-and-logged; Part I pass over the remaining TS; `walkMarkdown` aligned in place with the rejected-extraction note; CJS extractors format-only.
4. De-hedging (brief's Workstream B) proceeds only where a hedge has provably identical meaning without it; anything that sharpens a criterion (e.g., resolving "5+") is a threshold change → escalate or defer.
5. Deliver the vocabulary-inconsistency findings as a structured deferred-findings section explicitly addressed to leaf 18's closeout, since fixing them is a cross-skill behavior project beyond this series.

# Risks

- The dominant risk is well-intentioned harmonization: verdict tokens, severity labels, thresholds, and heuristic constants all *look* like polish targets and are all frozen behavior. The ledger-first sequencing exists to make every such token visibly untouchable before editing starts.
- The two prose-is-contract files (anti-ai smells) can redden the impeccable runner through pure rewording; they are staged last with per-edit runs.
- The `audit-core.ts` split must not disturb the silent-fallthrough dispatch or the minSites skip; a typed check-registry refactor would naturally eliminate the fallthrough — which is exactly why the refactor must deliberately reproduce it (Part III: preserve buggy semantics, log the defect).
- Consolidating the deliverable verdict tables assumes agents load the canonical copy in every execution path where they loaded the duplicates; verify each duplicate's runtime reachability (SKILL vs subroutine vs kit are injected in different contexts) before pointerizing — if any path loses the table, keep that copy.
- The cross-leaf imports (hooks paths, humanizer-validator, workspaces normalizeOrigin) mean leaves 01/05/15 can redden this leaf's runners; pin signatures in the frozen map with re-run triggers.

# Simpler Alternative

Criteria-prose-only: polish the audit criteria and methodology prose, skip all harness code including the audit-core split. This addresses the brief's stated motivation (ambiguous criteria degrade audits) at maybe half the effort, but leaves a 1,162-line monolith with a silent-pass dispatch hazard undocumented and unpolished, and fails Decision 20. Rejected; the split rides on the strongest runner in the family and is bounded to one skill folder.

# Checklist

- [ ] Workstream A: verdict-vocabulary ledger (tokens, case variants, locations, inconsistencies with severity); frozen map (HALT prose spans, thresholds, sentinels, cross-leaf imports pinned); review-code vs quality-standards criteria inventory; four runners baselined.
- [ ] Workstream B: descriptions 40–80 words; small skills → criteria prose (thresholds frozen; severity-table bug and "5+" ambiguity escalated) → verdict-table consolidation with runtime-reachability verification → anti-ai files last with per-edit runner re-runs; check-merge escalation rule pointered from SKILL; version-string fact fix.
- [ ] Workstream C: audit-core three-module split with pbn runner green per step, fallthrough and minSites semantics byte-preserved and logged; Part I pass on remaining TS; walkMarkdown aligned with rejection note; CJS extractors format-only; parity note per file.
- [ ] Workstream D: four runners + repo gates green; frozen-token grep-diff empty (verdicts, thresholds, HALT prose); deferred findings recorded (vocabulary inconsistencies addressed to leaf 18, silent fallthrough, minSites skip, heuristic-engine limitations, review-needed orphan, dead pass-2 path); index rows updated only where purposes changed.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of the nine test-* skill folders (2026-07-01); rebuttal pending Codex's independent position.
