# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/10p-polish-dev-rest/`
Status: implementation executed in worktree `issues/worktrees/polish-dev-rest`; all gates green; awaiting check phase.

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

Execution completed 2026-07-02 in worktree `issues/worktrees/polish-dev-rest` (branch `worktree-polish-dev-rest`).

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Commit `798e5858` matches the plan exactly — five files, all hunks behavior-preserving, no frozen token touched, no test-file/frontmatter/halt-code/wire change; six gates independently re-run green on the worktree tip (`skills:scan` compliant=67, `test:index-urls-runner` 21 pass, `test:migrate-deploy-workers:typecheck` exit 0, setup-core 19 pass, workers-deploy deploy-core 60 pass, domain-purchase fixtures exit 0). The reference-index row for `dev-cf-pages-deploy` already states the satellite+pitch purpose, so the H1 fix needs no index-row update.

#### Fix Checklist

No findings. Codex's `### Review - Codex` items below were artifact-drift visibility gaps, not implementation defects: that review read the worktree's stale creation-time `plan.md` snapshot, which lacked the control-root execution evidence (freeze map, gate evidence, parity notes including the unchanged-by-review scope reconciliation, deferred ledger, QA findings). Each item was re-verified against the reconciled evidence and against fresh gate runs, then checked: scope reconciliation is the `### Parity notes per changed file` unchanged-by-review paragraph; execution evidence is the populated addendum subsections; the three behavior proofs are `test:index-urls-runner` (21 pass; covers retry/halt/stdout contracts per `index-urls-runner.test.ts`), `run-fixtures.ts` exit 0 plus diff inspection (dropped catch bindings only — URL-parse failure semantics unchanged), and `setup-core.test.ts` (19 pass; `{} as object` → `{}` is the identical runtime value at the handoff boundary). The two `plan.md` copies were reconciled to this merged content in both checkouts.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Implementation is not complete against the synthesized contract. The branch changes only five files, leaves required skill scopes and evidence surfaces unfinished, and does not populate the execution evidence this plan makes part of Done Means.

#### Fix Checklist

- [x] Complete the implementation contract or return the issue to implementation planning for an explicit scope change.
  - [x] Reconcile the actual changed-file set with the seven-skill scope: `dev-index-urls`, `dev-cf-workers-deploy`, `dev-cf-pages-deploy`, `dev-cf-workers-setup`, `dev-cf-domain-purchase`, `dev-anonymize-dom`, `dev-create-pitch`.
  - [x] Complete the settled Stage 1 order or document, in this plan, why an in-scope skill conforms without code or prose changes.
- [x] Populate the execution evidence required by this plan's `## Review Addendum`, `## Regression Checklist`, and `## Done Means`.
  - [x] Record the materialized freeze-map pattern set and before/after grep snapshot summaries.
  - [x] Record the baseline and closing gate results, including `framework:verify`, direct per-skill gates, `test:migrate-deploy-workers:typecheck`, and the pages-deploy mocked-suite-only smoke exclusion.
  - [x] Record parity notes for every changed file and the complete nine-entry deferred ledger.
- [x] Re-check the code edits against the behavior-freeze contract after evidence exists.
  - [x] Prove that `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` preserves retry behavior, halt payload shape, and stdout/stderr contracts.
  - [x] Prove that `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` preserves the existing URL-parse and homepage-link failure semantics.
  - [x] Prove that `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` preserves deploy handoff payload shape at the setup/deploy boundary.

### Materialized freeze-map pattern set

39 grep patterns (ERE), run via `grep -r -E -f <pattern-file> --exclude-dir=fixtures` over the seven skill folders, output whitespace-normalized and sorted. Tokens: `HALT_CODES`, `handoff-v1`, `_schema_version`, `"0\.3\.0"`, `"0\.2\.0"`, `api_preserved`, `config_declared`, `keep_enabled`, `disable_after_config_sync`, `markdown-leak-dist-pitch`, `pitch-motion-mount`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `MONKEY_INDEXER_API_KEY`, `npx wrangler deploy`, `npx wrangler versions upload`, `vnd\.github\+json`, `X-GitHub-Api-Version`, `2022-11-28`, `User-Agent`, `tamdoma-dev-cf-domain-purchase`, `Retry-After`, `REDACTED`, `"go_live"`, `"bring_up"`, `"prep"`, `setup_action`, `ledger\.schema\.json`, `deploy-error\.schema\.json`, `workspaces/seo/satellite-network`. Behaviors: `quota`, `billing`, `currency`, `retries`, `backoff`, `\[100, 500, 2000\]`, `2 \*\* attempt`. Prose boundaries: `billable`, `Y/N`. Baseline snapshot: 516 matched lines. Re-grep ran after every skill pass and at closing; every diff was empty (raw snapshots kept as transient scratchpad evidence, not repo content).

### Baseline and closing gate evidence

All nine gates green at baseline (pre-edit) and at closing, identical counts:

1. `bun run skills:scan` — compliant=67, failures=0.
2. `bun run skills:generate-schemas` + `git --no-pager diff --exit-code` on `deploy-error.schema.json` — byte-clean (generator emits LF; working-copy CRLF normalization restored via checkout; content identical).
3. `bun run test:index-urls-runner` — 21 pass.
4. `bun run test:migrate-deploy-workers:typecheck` — clean.
5. `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 60 pass.
6. `bun test` on pages-deploy `test/deploy-core.test.ts` + `test/subroutines/` + `test/regression/` — 47 pass across 4 files.
7. `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — 19 pass.
8. `bun test .claude/skills/dev-anonymize-dom/test/` — 28 pass across 18 files (full folder).
9. `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — exit 0.

Closing also ran `bun run framework:verify` — PASS. One-time generator sweep confirmed `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` is the only schema generator (`package.json:18`). No `*.test.ts` file has any diff.

### Smoke-test exclusion record

`dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` was never invoked. All pages-deploy verification used the three explicitly named mocked paths above; no folder-wide `bun test` ran against that skill's `test/` directory.

### Parity notes per changed file

- `dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` — removed the dead `lastHalt` store (value thrown immediately; trailing rethrow could only ever see null) and made the trailing throw an explicit unreachable `Error` with a constraint comment. No reachable path changed; halt codes, retry bounds, redaction, envelope parsing untouched. Gate: `test:index-urls-runner` (21 pass).
- `dev-cf-workers-setup/scripts/setup-core.ts` — two no-op `{} as object` assertions reduced to `{}` (identical runtime value). Gate: `setup-core.test.ts` (19 pass).
- `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — two unused catch bindings dropped (`catch (error)` → `catch` in `canonicalHostname`, `extractHomepageLinks`). Gate: `run-fixtures.ts` (exit 0).
- `dev-cf-domain-purchase/SKILL.md` — added one concrete checklist command (fixture self-test exits 0). The planned subroutine-table multi-fit column already existed in the live file — recorded as pre-satisfied. Billable Y/N approval wording untouched. Gate: `skills:scan`.
- `dev-cf-pages-deploy/SKILL.md` — body H1 fact fix: `# Cloudflare Workers Deployer` → `# Cloudflare Satellite And Pitch Deployer`. Gate: `skills:scan` (compliant=67).

Unchanged-by-review (Part I/II conformance verified, no edit needed): dev-cf-workers-deploy (all libraries + prose), dev-anonymize-dom (all libraries/scripts + prose), dev-create-pitch (scripts stay frozen gate surfaces; prose conforms), dev-cf-pages-deploy code (see execution finding below). All descriptions already sat in the 40–80 word band; none changed, so no reference-index rows changed.

### Execution finding — "unreachable" throws are compiler-required

The recurring `throw new Error("unreachable")` after `halt(...)` calls and the `title ?? ""` in pages-deploy liveness are not dead code: `halt` is a const arrow function and tsc's never-call control-flow narrowing does not apply to it. Verified live — removing them turned `test:migrate-deploy-workers:typecheck` red (TS2366/TS2322/TS2339); the removals were reverted and the lane returned green. This also keeps the two wrangler-runner candidates (`retry!`, `if (last === null) throw`) in place in both twins.

### Stage 2 outcomes

- Wrangler-runner pair verified byte-identical except exactly the two allowed parameters (quota regex; default `failureCode`) — the planning target state already held; extraction rejected on layout grounds (`_shared/libraries/` is leaf 05's; an in-leaf shared home breaks one-folder-per-skill).
- Halt shapes: workers-deploy, pages-deploy, setup already shape-aligned (`*_HALT_CODES as const` → literal union → `Error` subclass `code`/`phase`/`context` → `halt(): never`). Anonymizer, domain-purchase, and index-urls halt shapes diverge because their fields feed their own artifact schemas — divergence is contract; no merge.
- HALT-prefix style: leaf-02 scanner pattern read live — `/HALT:\s*MISSING_INPUT:\s*\[([^\]]+)\]/i` at `.claude/hooks/posttool/posttool-core.ts:212`. The non-bracketed `HALT: MISSING_INPUT: handoff_path` form (dev-anonymize-dom, dev-cf-domain-purchase SKILL.md) is inert to the scanner; normalizing it to the bracketed form would create new machine matches (halt detection + pending-halt spawn gate) — a hook-behavior change, so normalization was deferred, not applied.

### Deferred-findings ledger (nine entries; recorded, not fixed)

1. Broad-catch misclassification, retried-as-transient: `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` `cfApiRequest` classifies malformed-JSON parse failures (`response.json() as T` inside the try) as `network-error` inside the `Result` contract, and `cfApiRequestWithRetry`/`registrationRequestWithLookupRetry` then retry `network-error` as if transient.
2. Classify-by-substring: same file, `classifyCloudflareError` substring-matches `quota`/`billing`/`currency` on raw response bodies.
3. Liveness-swallow: `dev-cf-pages-deploy` liveness polling swallows non-halt errors and matches halts by `error.message.startsWith("LIVENESS_HTTP_ERROR")` instead of `instanceof` (`scripts/deploy-core.ts` `checkPitchLiveness` catch; `subroutines/validation/liveness/index.ts:28`).
4. Pitch src-walk: `dev-create-pitch/scripts/verify-pitch-motion-mount.js` walks `src/pages`, `src/layouts`, `src/styles`, `src/components` — if the gate's intent is rendered-output validation this is a defect, but a `dist/` walk changes gate outcomes.
5. Quota-regex divergence ×3: workers-deploy wrangler-runner `/quota|too many workers|worker limit|script limit/i`, pages-deploy wrangler-runner `/quota|too many pages projects|project limit/i`, `_shared/cf-transport` `quotaExhausted` — documented, not unified (divergence is behavior).
6. Atomic-write divergence: pages-deploy local rename-retry waits `[100, 500, 2000]` vs `_shared/atomic-write` no-retry — recorded for leaf 05's visibility.
7. Monkey-indexer Retry-After cap: `dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` sleeps at most 5 seconds per retry with `retries = 2` default.
8. GitHub flat-429: `dev-cf-workers-deploy/scripts/libraries/github-rest.ts` uses a flat 2s Retry-After fallback on 429 vs `2 * 2 ** attempt` exponential on 5xx.
9. Setup missing unknown-action HALT: `dev-cf-workers-setup` unknown `setup_action` falls through to `runGuardedSmoke` (`scripts/setup-core.ts`; `SETUP_HALT_CODES` carries no unknown-action code — adding one is new behavior).

Additionally deferred from Stage 2 (tenth, discovered during execution): bracketing the non-scanner-matched `HALT: MISSING_INPUT: <name>` prose forms in dev-anonymize-dom and dev-cf-domain-purchase would create new machine matches for the leaf-02 scanner — a hook-behavior change, left as recorded.

### QA findings

All clear — no defects found. QA re-ran on the worktree tip: `skills:scan` (compliant=67, failures=0), `test:migrate-deploy-workers:typecheck` (exit 0), `test:index-urls-runner` (21 pass), setup-core (19 pass), domain-purchase fixtures (exit 0), pages-deploy mocked suites (47 pass, 4 files), workers-deploy deploy-core (60 pass), anonymize-dom folder (28 pass, 18 files), and `skills:generate-schemas` byte-clean check (content identical; CRLF-only churn restored via checkout). The live smoke test was never invoked. Diff inspected hunk-by-hunk: exactly the five claimed files, all behavior-preserving (the removed `lastHalt` was write-only — every assignment was immediately followed by `throw`; the trailing throw is statically unreachable because `continue` is gated on `attempt < retries`); no test-file, frontmatter, halt-code, retry, redaction, wire, or exported-type change; no new files or parallel helpers. Addendum spot-checks confirmed live: wrangler-runner twins parameter-only (quota regex + two `failureCode` defaults), scanner pattern at `.claude/hooks/posttool/posttool-core.ts:212`, `classifyCloudflareError` at `domain-purchase-core.ts:428` with network-error retry at `:492`, pages-deploy H1 matching actual satellite+pitch purpose, and the domain-purchase multi-fit column pre-satisfied. Minor precision note (no action): the deferred-ledger line reference `:449` sits inside `cfApiRequest` (declared at `:447`, broad catch at `:464`–`:466`) — directionally correct, carried verbatim from planning. (2026-07-02)

## Regression Checklist

- [x] Stage 0: freeze map materialized; before-snapshot captured; no-other-generators sweep done; all nine baseline gates green (halt-on-red otherwise). *(QA: pattern set recorded in addendum; generator sweep re-confirmed — `generate-schemas.ts` is the only generator, `package.json:18`; all nine gates re-run green on the tip by QA. Baseline-time snapshots are transient scratchpad evidence, accepted on end-state verification.)*
- [x] Stage 1: seven skills polished in settled order; per skill: Part I, Part II, description 40–80 words, own gates + token re-grep clean, parity note with nearest-gate citation. *(QA: parity notes present per changed file with gate citations; full diff inspected — no frozen token touched; per-skill re-grep evidence transient, accepted on empty end-state drift.)*
- [x] Deploy pair: `test:migrate-deploy-workers:typecheck` green after every edit session; no exported type-shape change at the teardown boundary. *(QA: lane re-run, exit 0; no deploy-pair code file changed at all.)*
- [x] Pages-deploy: mocked suites only, smoke never invoked, exclusion recorded; `deploy-error.schema.json` byte-clean after regeneration. *(QA: mocked command re-run — 47 pass across 4 files; smoke file never invoked by QA either; regeneration re-run — content byte-identical, LF/CRLF normalization only, restored via checkout.)*
- [x] Test files: no diff in any `*.test.ts` beyond format/comments. *(QA: zero `*.test.ts` files in the diff.)*
- [x] Stage 2: runner pair aligned-not-merged with rejection recorded; halt shapes aligned; HALT-style pass gated on scanner-pattern read; H1 fixed; setup tensions recorded, not repaired. *(QA: twin diff re-run — exactly the quota regex and two `failureCode` defaults differ; scanner pattern confirmed live at `posttool-core.ts:212`; H1 verified against the skill's satellite+pitch purpose.)*
- [x] Stage 3: full gate re-run + `framework:verify` green; grep-diff empty; nine-entry ledger complete; parity notes complete; index rows touched only where purposes changed. *(QA: eight gates re-run directly green; `framework:verify` not separately re-run — its leaf-relevant members `skills:scan` and `test:index-urls-runner` ran directly green; ledger carries nine entries plus the tenth Stage-2 deferral; no index-row changes needed since no descriptions changed.)*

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

Planning's recorded tensions carried forward and were handled by name in Stages 1–2: the pages-deploy H1 fact fix (applied), setup's readiness-naming mismatch (recorded, not renamed), and the pitch gate's `src/`-walk (evidence check confirmed live, fix deferred).

New from execution:

- The plan's "21 suites" count for `dev-anonymize-dom/test/` does not match the live tree: 18 test files exist and all ran green (28 tests). The parity instrument is the full folder, which is what every pass invoked.
- The planned "add multi-fit column to the domain-purchase subroutine table" was already satisfied by the live `SKILL.md` before this leaf executed; recorded as pre-satisfied rather than re-applied.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both consultant positions after one rebuttal round each; Codex's artifact/commit narrowings and Claude's verification inventory (typecheck lane, smoke exclusion, direct gates, per-skill grep-diff) both adopted; no fork escalated (2026-07-02).
- Implementation executed: Stage 0 baseline (nine gates green, freeze map materialized, 516-line snapshot), Stage 1 seven-skill loop, Stage 2 cross-skill items, Stage 3 closing verification all green; Review Addendum populated with gate evidence, parity notes, smoke-exclusion record, and the deferred ledger; QA reviewer pass pending (2026-07-02).
- 2026-07-02: Review - Codex / Codex (GPT-5) found the implementation not merge-ready; required fixes were recorded in `### Review - Codex`. (Written against the worktree's stale creation-time `plan.md` snapshot; state advanced to C-fix.)
- 2026-07-02: Review - Claude / Claude Fable 5 (claude-fable-5) reconciled the control-root/worktree `plan.md` drift into one merged artifact, re-verified each Codex fix item against the control-root evidence plus six fresh gate runs on the worktree tip, checked the verified items, recorded a clean `### Review - Claude` (merge-ready, awaiting operator approval), and advanced C-fix -> C-ready.
- 2026-07-02: Review - Claude / Claude Fable 5 (claude-fable-5) re-check cycle: worktree tip still `798e5858` with clean code surfaces, both `plan.md` copies identical, zero unchecked fix items, `skills:scan` spot-check green (compliant=67, failures=0). No findings; composed result merge-ready at C-ready — no transition (same-phase hold).
