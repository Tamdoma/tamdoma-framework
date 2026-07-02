# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/10p-polish-dev-rest/`
Status: synthesized; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish remaining dev-* skills (~9.7k lines; deploy, domains, pitch, anonymizer, indexer) to quality-standards Parts I–II.
Execution outcome sought: the seven skill folders conform or carry justifications with observable behavior byte-for-byte preserved — identical handoff parsing, halt codes, evidence artifacts, ledger transitions, API call shapes, and secret-redaction behavior.
Why this implementation matters now: these skills front external infrastructure (Cloudflare, GitHub, registrars, indexer APIs) where typed boundaries and clear prose matter most; planning resolved all forks and froze the boundaries.
Constraints and exclusions: the Operator-Locked Decisions in the series seed bind in full; planning's freeze map (tokens / behaviors / paths + prose boundaries) binds every edit; no live-infrastructure invocation during verification.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

The seven skill folders under `.claude/skills/` — `dev-index-urls`, `dev-cf-workers-deploy`, `dev-cf-pages-deploy`, `dev-cf-workers-setup`, `dev-cf-domain-purchase`, `dev-anonymize-dom`, `dev-create-pitch` — excluding fixtures, executed in four ordered stages (baseline, per-skill polish loop, cross-skill items, closing verification) in the planning-settled skill order: index-urls → workers-deploy → pages-deploy → setup → domain-purchase → anonymize → pitch. Code edits happen in the managed issue worktree per implement-issue; consult artifacts and lifecycle state stay in the control root.

## Non-Goals

- No schema-field, halt-code, deploy-action, or API-contract changes; no retry/redaction/wire/User-Agent/parse-order changes (operator rule 3 violations get deferred ledger entries, not fixes).
- No frontmatter edits except `description` (40–80 words per Operator rule 2).
- No live-infrastructure invocation: `dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` is never run; pages-deploy verification uses explicitly named mocked suites only, never a folder-wide `bun test` on that skill's `test/` directory.
- No cross-leaf shared-library promotion (`_shared/libraries/` is leaf 05's) and no new in-leaf shared homes.
- No gate-outcome-changing fixes; no exported-type-shape changes at the deploy/teardown boundary compiled by `test:migrate-deploy-workers:typecheck` (`package.json:67`).
- No changes to `*.test.ts` beyond formatting/comments; helpers shared with prod code are frozen at call signature.

## Deliverables

- Polished connector code (Part I) and prose (Part II) across the seven skills, each changed file carrying a parity note naming its nearest green gate.
- The materialized freeze map (grep-executable pattern set) and its before/after snapshot results, recorded under `## Review Addendum`.
- The nine-entry deferred-findings ledger per planning Workstream D, recorded under `## Review Addendum`.
- Index-row updates only where descriptions changed purpose wording.

## Judge Synthesis

Both consultants converged on the execution spine — freeze-and-baseline first, index-urls calibration opener, deploy pair while harnesses are strongest, deferred findings instead of behavior fixes, no Cloudflare consolidation, per-file parity notes. Codex's rebuttal adopted Claude's three verification facts as first-class plan content: the `test:migrate-deploy-workers:typecheck` strict lane coupling deploy files to `admin-pbn-network-teardown` (`package.json:67`), the explicit mocked-suite scoping that excludes the live smoke test, and the direct per-skill gates that `framework:verify` does not cover (`package.json:56`). Claude's rebuttal adopted Codex's grounding details: setup's unknown `setup_action` falls through to `runGuardedSmoke` because `SETUP_HALT_CODES` has no unknown-action code (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts`), and the pitch verify script's four named `src/` directories (`.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`).

Two Codex narrowings bind this brief: the freeze map and snapshots live as plan sections and transient execution evidence, not as a new checked-in canonical artifact file (this plan is the judge file; a second required artifact home scatters the source of truth), and no commit-granularity prescription — the baseline must precede any polish edit and a red baseline blocks the leaf, but commit boundaries belong to the implementation runner and lifecycle checkpointing. One Claude mechanism binds over Codex's original: the frozen-token guard is a per-skill grep-snapshot diff (baseline snapshot, re-grep after each skill, diff must be empty), with end-of-leaf `git --no-pager diff` inspection as a supplement — a drift found only at closing costs a bisect across seven skills' work.

## Freeze Map Materialization

The freeze categories are defined in `planning/plan.md` `## Recommended Direction` (token freezes / behavioral freezes / path freezes, plus prose-boundary freezes) and are not duplicated here. Stage 0 materializes them into a concrete grep-executable pattern set built from the live files, records the pattern list and the baseline snapshot summary under `## Review Addendum`, and keeps raw snapshot output as transient execution evidence (scratchpad), not repo content. The pattern set is the single source for every re-grep; never rebuild it from memory.

## Risks

- The strict-typecheck lane is the sneaky regression surface: a Part I type "improvement" in `deploy-core.ts` or `cf-rest.ts` can break `admin-pbn-network-teardown` compilation with every test in this leaf's folders green (`package.json:67`). Mitigation: lane runs at baseline and after every deploy-pair edit session; exported type shapes at that boundary are signature-frozen.
- Accidentally invoking the live smoke test via folder-wide `bun test` on pages-deploy's `test/` violates the no-live-operations Non-Goal. Mitigation: only the enumerated mocked suites are ever invoked; the exclusion is recorded in the Review Addendum.
- Baseline rot: any gate red before polish starts voids every later parity claim. Mitigation: halt-on-red — write `Status: Blocked` / `Blocked by:` / `Unblocks when:` into this plan instead of polishing on a broken floor.
- Behavioral-freeze temptation: retry constants, backoff shapes, User-Agent presence, and parse order look like cleanup fodder but are wire-observable. The freeze map's behavior category and the deferred ledger exist precisely so these are recorded, not "harmonized".
- Anonymizer determinism suites only catch byte drift if fully run — its verification is the whole 21-suite folder, never a sample.
- Generated-schema drift: any pages-deploy halt-code-adjacent edit is followed by `bun run skills:generate-schemas` + byte-clean check on `deploy-error.schema.json`.

## Ordered Execution Structure

**Stage 0 — freeze map and baseline (no polish edits before this completes green).**

1. Materialize the freeze map per `## Freeze Map Materialization`; capture the frozen-token grep before-snapshot.
2. One-time sweep confirming no schema generators exist beyond `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` (`package.json:18`).
3. Baseline every leaf gate and record the evidence:
   - `bun run skills:scan`
   - `bun run skills:generate-schemas` then `git --no-pager diff --exit-code` on `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json`
   - `bun run test:index-urls-runner`
   - `bun run test:migrate-deploy-workers:typecheck`
   - `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
   - `bun test .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts .claude/skills/dev-cf-pages-deploy/test/subroutines/ .claude/skills/dev-cf-pages-deploy/test/regression/` (mocked suites only; `test/smoke/real-cloudflare.test.ts` intentionally not run)
   - `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`
   - `bun test .claude/skills/dev-anonymize-dom/test/` (all 21 suites)
   - `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`
4. Any red baseline gate halts the leaf with the blocked protocol; no polish edit lands on a red floor.

**Stage 1 — per-skill polish loop, in the settled order (index-urls → workers-deploy → pages-deploy → setup → domain-purchase → anonymize → pitch).**

Per skill: (a) Part I pass on its libraries/connectors with typed boundaries per Operator rule 6; (b) Part II pass on SKILL.md and subroutines with frozen tokens and prose-boundary wording untouched; (c) description tuned to 40–80 words; (d) that skill's own gates re-run plus the frozen-token re-grep against the Stage-0 snapshot (diff must be empty); (e) parity note written naming the nearest green gate.

Skill-specific bindings:
- `dev-index-urls` — calibration opener; preserve runner status shapes, halt payload fields, retry behavior, warnings-on-stderr, and the exactly-one-JSON-object stdout contract (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`).
- Deploy pair — `test:migrate-deploy-workers:typecheck` re-run after every edit session; exported type shapes at the teardown boundary frozen.
- `dev-cf-pages-deploy` — mocked suites only, smoke exclusion recorded; regenerate + byte-check `deploy-error.schema.json` after any halt-code-adjacent edit.
- `dev-cf-workers-setup` — unknown-`setup_action` fallthrough to `runGuardedSmoke` recorded in the deferred ledger (adding a halt code is new behavior); readiness-class naming mismatch stays recorded in planning's Doc/Code Tensions, not renamed.
- `dev-cf-domain-purchase` — corrected deferred entries carried verbatim: broad-catch misclassifies malformed-JSON parse failures as `network-error`, then retried as transient (`.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:449`, `:492`); `classifyCloudflareError` substring-matches raw bodies (`:428`). Subroutine-table multi-fit column and concrete checklist commands added; billable Y/N approval wording frozen.
- `dev-anonymize-dom` — full 21-suite folder re-run; determinism/idempotency suites are the parity instruments.
- `dev-create-pitch` — `verify-pitch-motion-mount.js` stays `.js`; its walk of `src/pages`, `src/layouts`, `src/styles`, `src/components` recorded as an evidence check with any fix deferred as gate-outcome-changing (`.claude/skills/dev-create-pitch/verification-gates.json`).

**Stage 2 — cross-skill items.**

- Wrangler-runner pair aligned to byte-identical-except-parameters (quota regex + failure code stay distinct); extraction rejection recorded with layout reasoning.
- The four hand-rolled halt patterns aligned in shape only; no merge.
- HALT-prefix style normalization only after reading the leaf-02 hook scanner's actual matching pattern; verify before normalizing.
- Pages-deploy SKILL.md body H1 fact fix (`# Cloudflare Workers Deployer` → Pages-specific).

**Stage 3 — closing verification.**

- Re-run every Stage-0 gate plus `bun run framework:verify` (which covers only `skills:scan` and `test:index-urls-runner` from this leaf's set — the per-skill suites above are first-class gates, not redundancies) (`package.json:56`).
- Frozen-token grep-diff empty across all categories; supplemental `git --no-pager diff` inspection for drift.
- Deferred ledger complete — nine entries: broad-catch misclassification (retried-as-transient), classify-by-substring, `deploy-core.ts:282` liveness-swallow, pitch src-walk, quota-regex divergence (×3), atomic-write divergence, monkey-indexer Retry-After cap, github-rest flat-429, setup missing unknown-action HALT.
- Parity notes complete per changed file; index rows updated only where purposes changed.

## Review Addendum

None yet. Execution populates this section with: the materialized freeze-map pattern set, baseline evidence per gate, the smoke-test exclusion record, per-skill re-grep results, parity notes per changed file, and the nine-entry deferred ledger.

## Regression Checklist

- [ ] Stage 0: freeze map materialized; before-snapshot captured; no-other-generators sweep done; all nine baseline gates green (halt-on-red otherwise).
- [ ] Stage 1: seven skills polished in settled order; per skill: Part I, Part II, description 40–80 words, own gates + token re-grep clean, parity note with nearest-gate citation.
- [ ] Deploy pair: `test:migrate-deploy-workers:typecheck` green after every edit session; no exported type-shape change at the teardown boundary.
- [ ] Pages-deploy: mocked suites only, smoke never invoked, exclusion recorded; `deploy-error.schema.json` byte-clean after regeneration.
- [ ] Test files: no diff in any `*.test.ts` beyond format/comments.
- [ ] Stage 2: runner pair aligned-not-merged with rejection recorded; halt shapes aligned; HALT-style pass gated on scanner-pattern read; H1 fixed; setup tensions recorded, not repaired.
- [ ] Stage 3: full gate re-run + `framework:verify` green; grep-diff empty; nine-entry ledger complete; parity notes complete; index rows touched only where purposes changed.

## Rollout Notes

Everything is cold-path (operator-invoked deploys); no benchmark obligation and no live rollout surface. The only rollout-shaped risk is the cross-workspace `ledger.schema.json` import in pages-deploy's `ledger.ts:2` coupling this leaf to leaf 15's tree — the deploy tests are the tripwire and no path change is made here. If any baseline or closing gate cannot be made green without a behavior change, the leaf blocks rather than bends a freeze.

## Done Means

The seven skills conform to quality-standards Parts I–II or carry justifications, all leaf gates and `framework:verify` are green without the live smoke test ever running, the frozen-token grep-diff is empty, and the Review Addendum carries complete parity notes plus the nine-entry deferred ledger.

## Grounding Anchors

- `package.json`
- `.claude/docs/quality-standards.md`
- `.claude/docs/reference-index.md`
- `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`
- `.claude/skills/_shared/libraries/cf-transport/index.ts`

## Doc/Code Tensions

None new observed during the implementation grounding pass. Planning's recorded tensions carry forward unchanged and are handled by name in Stages 1–2: the pages-deploy H1 fact fix, setup's readiness-naming mismatch (recorded, not renamed), and the pitch gate's `src/`-walk (evidence check, fix deferred).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both consultant positions after one rebuttal round each; Codex's artifact/commit narrowings and Claude's verification inventory (typecheck lane, smoke exclusion, direct gates, per-skill grep-diff) both adopted; no fork escalated (2026-07-02).
