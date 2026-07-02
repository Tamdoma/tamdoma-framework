# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/10p-polish-dev-rest/`

## User Intent Snapshot

Polish remaining dev-* skills (~9.7k lines; deploy, domains, pitch, anonymizer, indexer).

- Requested change: bring all `dev-*` folders except dev-build-astro up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical deploy/purchase/anonymize behavior with cleaner connectors and prose.
- Why this matters now: these skills touch external infrastructure (Cloudflare, GitHub, registrars, indexer APIs) where clarity and typed boundaries matter most.
- Constraints and exclusions: seed Operator-Locked Decisions bind; handoff schemas and API contracts frozen; no live operations exist to disturb (operator-confirmed).
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Deploy and infrastructure skills with connector code predating the quality standard.

Concretely: `dev-cf-workers-deploy` (domain-readiness, github-rest, repo-provision libraries + JSON schemas), `dev-cf-workers-setup`, `dev-cf-pages-deploy` (dual deploy_mode), `dev-cf-domain-purchase` (14 subroutines), `dev-anonymize-dom` (five-pass pipeline), `dev-create-pitch`, `dev-index-urls`.

## Expected Behavior

Identical deploy/purchase/anonymize behavior with cleaner connectors and prose.

Observable end state: identical handoff parsing, halt codes, evidence artifacts, ledger transitions, and API call shapes; all self-tests and affected runners green; secret-redaction behavior byte-identical.

## Scope Of The Leaf

.claude/skills/dev-*/** except dev-build-astro, excluding fixtures.

Named surfaces: the 7 skill folders with scripts/libraries and data/*.schema.json (structure frozen). Fixture corpora excluded. Measured inventory (both consultants): `dev-cf-workers-deploy` ~325 markdown / 4,869 code lines (incl. a 1,935-line test suite), `dev-cf-pages-deploy` 340 / 3,054 (incl. `deploy-core.test.ts` 828), `dev-anonymize-dom` 274 / 1,933, `dev-cf-workers-setup` 219 / 1,707, `dev-cf-domain-purchase` 405 markdown across 14 subroutines / 1,240 code (`libraries/domain-purchase-core.ts` 745), `dev-index-urls` 283 / 856, `dev-create-pitch` 264 / 279 (the leaf's only `.js`: `scripts/verify-pitch-motion-mount.js`, stays `.js`).

## Non-Goals

- No schema-field, halt-code, deploy-action, or API-contract changes; no retry/redaction semantics changes (operator rule 3 violations get deferred, not fixed).
- No frontmatter edits except `description`.
- No live-infrastructure invocation during verification — parity via self-tests and mocked runners only.
- No cross-leaf shared-library promotion: `_shared/libraries/` is leaf 05's territory; no extraction of in-leaf duplicates into `_shared` and no new in-leaf shared homes (see Decision).
- No gate-outcome-changing fixes: defects whose repair would change halt classification, error payloads, or verification-gate outcomes are recorded in the deferred ledger, not fixed.

## Deliverables

- Polished connector code and prose with parity notes per changed file; the three-category freeze map; the deferred-findings ledger; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index dev-* rows, package.json (`skills:generate-schemas`, mocked runner tests), secret-env docs references, both planning consultant positions plus two rebuttal rounds each (operator-requested deeper debate).

## Findings

- `dev-index-urls` owns mocked runner tests and a one-line stdout JSON contract (exactly one parseable JSON object on stdout, warnings on stderr) — a frozen output surface with a built-in parity instrument.
- `dev-cf-workers-deploy` libraries are typed and structured — likely light-touch; `dev-cf-domain-purchase`'s 14 subroutines are the prose-heavy target and its core the highest-defect-density file.
- `skills:generate-schemas` runs exactly one generator — `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`, regenerating the `deploy-error.schema.json` halt enum (`package.json:18`). The byte-clean gate is scoped to that one output; implementation sweeps once to confirm no other generators exist.
- Three independent Cloudflare REST implementations exist in this leaf's orbit and are not consolidation candidates: `_shared/libraries/cf-transport` (leaf 05's, retries=5, no User-Agent, text-then-parse), the standalone `cfApiRequest` in `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:447` (sends `User-Agent: tamdoma-dev-cf-domain-purchase/1.0.0`, `response.json() as T`, no redaction), and `dev-cf-pages-deploy`'s `cf-rest.ts` which is an empty stub (`export {};` — that skill shells out to wrangler only).
- `ledger.ts:2` in pages-deploy imports `../../../../workspaces/seo/satellite-network/schemas/ledger.schema.json` — a cross-workspace relative path coupling this leaf to leaf 15's workspace tree; deploy tests are the tripwire.
- Retry/backoff constants diverge by design-accident but are wire-observable behavior: github-rest's flat 2s 429 fallback vs its 5xx `2*2^attempt`; monkey-indexer's Retry-After cap 5s with retries=2; cf-transport's retries=5. All frozen.
- The two deploy test suites are Decision-3 frozen (assertions byte-stable); Part I inside `*.test.ts` is format/comment-only, and any helper shared with prod code is frozen at its call signature.

## Recommended Direction

Parity-first polish in four lanes: (1) inventory and freeze, (2) TypeScript Part I polish, (3) markdown Part II polish, (4) parity verification — with the freeze map built in three explicit categories before any edit:

- **Token freezes**: halt codes (workers-deploy 29, pages-deploy 27, setup 10, domain-purchase 22 — test-matched `HALT_CODES` arrays), `handoff-v1` `$schema`, `_schema_version` constants incl. the ledger union `"0.3.0" | "0.2.0"` and write stamp `"0.3.0"`, enums `api_preserved`/`config_declared` and `keep_enabled`/`disable_after_config_sync`, gate IDs `markdown-leak-dist-pitch`/`pitch-motion-mount`, env names `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID`/`MONKEY_INDEXER_API_KEY`, literal commands `npx wrangler deploy`/`npx wrangler versions upload`, ledger transition strings, GitHub REST headers `Accept: application/vnd.github+json` + `X-GitHub-Api-Version: 2022-11-28`, subroutine IDs, dispatch commands, stdout contracts, redaction markers.
- **Behavioral freezes**: retry counts, backoff shapes, Retry-After caps, User-Agent presence/absence, body-parse order, runner exit semantics, quota-regex patterns, Wrangler env injection.
- **Path freezes**: the cross-workspace `ledger.schema.json` import; generated file paths; evidence/artifact paths.

Plus **prose-boundary freezes** (load-bearing operator wording): `go_live` confirmation wording, setup's refusal to run `go_live` smoke, domain purchase's billable registration Y/N approval boundary, Browser Core routing through the framework connector.

Work order is hybrid — calibration opener then harness strength: `dev-index-urls` first (compact stdout contract, mocked runner test as calibration instrument), then the deploy pair `dev-cf-workers-deploy` + `dev-cf-pages-deploy` (strongest test suites make aggressive Part I safest), then `dev-cf-workers-setup`, `dev-cf-domain-purchase`, `dev-anonymize-dom`, and `dev-create-pitch` last. Harness strength sets order and confidence, never permission to change behavior; every changed file carries a parity note plus its nearest green gate.

## Judge Synthesis

Both consultants converged after two rebuttal rounds; no fork required escalation. The merged shape: Codex's four-lane structure and narrow generate-schemas scoping + Claude's three-category freeze map, per-cluster dedup verdicts, named defect inventory, and hybrid ordering (index-urls opener conceded by Claude from Codex's blast-radius argument; deploy-pair spine conceded by Codex from Claude's harness-strength argument). Two Claude findings were corrected against live code during the debate and the corrections bind this brief: the domain-purchase defect is broad-catch misclassification (not an escaped `SyntaxError`), and the index-urls frontmatter finding is retracted entirely (the CC2.x fields are inside the frontmatter; there is no defect and no trial). Codex's path forms are canonical: `scripts/libraries/` and `libraries/domain-purchase-core.ts`.

## Decision

- **No consolidation of Cloudflare client code.** `cfApiRequest` stays standalone (User-Agent, parse order, and retry counts are wire-observable; consolidation onto cf-transport would change wire behavior and cross into leaf-05 territory). The wrangler-runner near-twin pair (3-line diff: quota regex + failure code) is aligned to byte-identical-except-parameters form but not merged; extraction is recorded as considered-and-rejected on layout grounds (`_shared` is leaf 05's; an in-leaf shared lib breaks one-folder-per-skill). The ×3 divergent `quotaExhausted` regexes are documented, not unified (divergence is behavior). The ×4 hand-rolled halt patterns are aligned in shape only. The atomic-write divergence (local rename-retry `[100,500,2000]` vs `_shared/atomic-write` no-retry) is recorded for leaf 05's visibility. `stableJson` stays hand-rolled.
- **Deferred, not fixed** (each gets a ledger entry): `cfApiRequest`'s broad catch misclassifies malformed-JSON parse failures as `network-error`, which `cfApiRequestWithRetry` then retries as if transient (`libraries/domain-purchase-core.ts:449`, `:492`); `classifyCloudflareError` substring-matches `quota`/`billing`/`currency` on raw bodies (`:428`); `deploy-core.ts:282` swallows non-DeployHalt errors during liveness polling and discards the original error; the pitch gate `verify-pitch-motion-mount.js` walks `src/` not `dist/` — recorded as an evidence check with intent verification during implementation planning, any fix deferred as gate-outcome-changing; github-rest flat-429, monkey-indexer cap, quota-regex and atomic-write divergences per Findings.
- **Named prose fixes, with gates**: pages-deploy `SKILL.md` H1 fact fix (currently the copy-pasted `# Cloudflare Workers Deployer`); HALT-prefix style normalization only after verifying the leaf-02 hook scanner's matching pattern; setup's readiness-class naming mismatch vs `setup-readiness.schema.json` recorded in Doc/Code Tensions, not silently renamed; setup's missing unknown-`setup_action` HALT recorded as a gap, adding one would be new behavior (deferred); domain-purchase subroutine-table multi-fit column and concrete checklist commands added (additive clarity). The index-urls frontmatter item is dropped — retracted, not deferred.
- **Descriptions** tuned to 40–80 words per Operator rule 2's exemption.
- Everything is cold-path (operator-invoked deploys); no benchmark obligation.

## Decision Framing

All forks resolved above; inherited operator decisions settled and not re-opened. Escalate only if the operator later wants the `_shared` extraction path (leaf-05 coordination).

## Detailed Checklist

Workstream A — inventory and freeze:
- [ ] Enumerate the 7 skills with scripts, schemas, self-test lanes.
- [ ] Build the freeze map in three categories (tokens / behaviors / paths) plus prose-boundary freezes, per Recommended Direction.
- [ ] Baseline: mocked runner tests (`test:index-urls-runner`), both deploy-core test suites, anonymizer tests, domain-purchase fixtures, `skills:generate-schemas` byte-clean on `deploy-error.schema.json`, `skills:scan` green.
- [ ] One-time sweep confirming no schema generators exist beyond `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`.

Workstream B — code polish (order: index-urls → workers-deploy → pages-deploy → setup → domain-purchase → anonymize → pitch):
- [ ] Part I pass per library/connector; typed boundaries per Operator rule 6; parity note per changed file naming its nearest green gate.
- [ ] Wrangler-runner pair aligned to byte-identical-except-parameters; extraction rejection recorded with layout reasoning (Decision 4 evidence).
- [ ] Halt-pattern shapes aligned in place across the four hand-rolled implementations; no merge.
- [ ] Test files (`*.test.ts`) format/comment-only; shared helpers frozen at call signature.
- [ ] `verify-pitch-motion-mount.js` stays `.js`; its `src/`-walk finding recorded as an evidence check for implementation planning.
- [ ] No retry/redaction/wire/User-Agent/parse-order changes anywhere; free perf wins only on cold paths.

Workstream C — prose polish:
- [ ] Descriptions to 40–80 words across the 7 skills.
- [ ] Pages-deploy H1 fact fix.
- [ ] Part II subroutine pass with halt/checkpoint/confirm-gate tokens and prose-boundary wording frozen.
- [ ] HALT-style normalization gated on verifying the hook scanner's matching pattern first.
- [ ] Setup readiness-naming tension and missing unknown-`setup_action` HALT recorded, not repaired.
- [ ] Domain-purchase subroutine-table multi-fit column and concrete checklist commands added.

Workstream D — verification and preservation:
- [ ] All repo gates plus this leaf's runners green; schema regeneration byte-clean; frozen-token grep-diff empty.
- [ ] Deferred-findings ledger complete: broad-catch misclassification (retried-as-transient), classify-by-substring, liveness-swallow, pitch src-walk, quota-regex divergence, atomic-write divergence, monkey-indexer cap, github flat-429, setup missing-HALT gap.
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green including affected runners; parity note per changed file.

Checkable: runners exit 0; `deploy-error.schema.json` regeneration byte-identical; frozen-token grep-diff empty across all three freeze categories; parity notes complete with nearest-gate citations; deferred ledger carries every entry named in Workstream D; no diff in any `*.test.ts` beyond format/comments.

## Constraints And Exclusions

Handoff schemas, halt codes, and API contracts frozen; no live operations exist to disturb.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6 (cold), 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

The 7 skills conform or carry justifications, all runners are green, and external-facing behavior is provably unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/_shared/libraries/cf-transport/index.ts`
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `dev-cf-pages-deploy/SKILL.md` body H1 reads `# Cloudflare Workers Deployer` — a copy-paste error against the skill's actual Pages purpose; scheduled as a fact fix in Workstream C.
- `dev-cf-workers-setup` prose uses readiness-class names that do not match `setup-readiness.schema.json` naming; recorded here, not renamed in this leaf.
- `verify-pitch-motion-mount.js` walks `src/pages`, `src/layouts`, `src/styles`, `src/components` — if the gate's intent is rendered-output validation this is a defect, but fixing it changes gate outcomes; evidence check in implementation planning, fix deferred.
- Resolved during debate (no longer tensions): the claimed `SyntaxError` escape in `cfApiRequest` is actually broad-catch misclassification caught inside the `Result` contract; the claimed out-of-frontmatter CC2.x fields in `dev-index-urls/SKILL.md` are inside the frontmatter (line 31 closes the fence) — finding retracted.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis merged both consultant positions after two rebuttal rounds; all forks resolved without escalation (2026-07-02).
