# Position

Codex's implementation position is to treat this phase as a behavior-preserving polish pass whose first deliverable is a concrete freeze ledger, not immediate cleanup. The current `implementation/plan.md` is still scaffold-level, so implementation synthesis should inherit the detailed planning decision and turn it into an execution contract before `implement-issue` touches repo code.

The strongest execution spine is:

1. Build the freeze ledger from live files and tests.
2. Run the compact `dev-index-urls` calibration pass.
3. Polish the deploy pair while their test harnesses are strongest.
4. Move through setup, domain purchase, anonymizer, and pitch with deferred findings recorded instead of behavior-fixed.

This follows the quality standard's behavior-preserving protocol: machine-parsed text, test assertions, schema keys, halt codes, gate names, frontmatter fields, and file paths are frozen unless the implementation plan explicitly authorizes a behavior change `.claude/docs/quality-standards.md`. It also respects the framework's skill model: each skill folder is a scoped worker surface, and new cross-skill homes should not be introduced inside this leaf `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`.

The implementation should not consolidate Cloudflare client code. The shared `cf-transport` sends no User-Agent, parses response text before JSON, applies five retries by default, and throws typed transport errors, while domain purchase's `cfApiRequest` sends `User-Agent: tamdoma-dev-cf-domain-purchase/1.0.0`, returns `Result<T, CfApiError>`, and broad-catches JSON parse failures as `network-error` `.claude/skills/_shared/libraries/cf-transport/index.ts`; `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`. That difference is wire- and outcome-observable, so polish may clarify or localize code but must not route domain purchase through the shared transport.

The deploy runner pair is the best place for small structural polish because the files are near twins with the same public `WranglerRunner` shape, while the quota regex and default failure codes differ by skill `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`. Keep those differences explicit instead of extracting a shared helper.

`dev-index-urls` is the safest calibration opener because the runner has a mocked test lane and a test asserting exactly one parseable JSON object on stdout `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`. That makes it a good place to prove the parity-note format and freeze-ledger method before touching larger deploy code.

# Recommended Direction

Implementation synthesis should rewrite `implementation/plan.md` around five ordered lanes.

Lane 1: freeze and baseline. Create the token, behavior, path, and prose-boundary freeze ledger directly from live files before editing. Include halt-code arrays, generated schema enum values, deploy action and mode strings, gate ids, stdout contracts, env var names, User-Agent differences, retry/backoff values, quota regexes, output paths, and operator approval wording. Confirm that `skills:generate-schemas` only runs `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`, and that its only generated output is the Pages deploy error schema `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`; `package.json`; `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json`.

Lane 2: calibration. Start with `dev-index-urls`, limiting code edits to type/readability improvements that preserve runner status shapes, halt payload fields, retry behavior, warnings-on-stderr behavior, and the one-line stdout contract `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`; `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`.

Lane 3: deploy pair. Align local shape in the Pages and Workers Wrangler runners only where it is byte-identical behavior. Keep the Pages quota detector, Workers quota detector, and default failure codes distinct because tests and halt artifacts can observe them `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`. Treat Pages' pitch liveness broad catch as a deferred defect unless the execution plan explicitly authorizes changed halt classification `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`.

Lane 4: setup and domain purchase. For setup, record that unknown `setup_action` currently falls through to `runGuardedSmoke` instead of a dedicated unknown-action halt; adding a halt code would be new behavior because `SETUP_HALT_CODES` does not include one `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-halt-codes.ts`. For domain purchase, polish local naming, table prose, and typed boundaries without changing the standalone Cloudflare request semantics or the billable approval gate `.claude/skills/dev-cf-domain-purchase/SKILL.md`; `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`.

Lane 5: prose and pitch. Fix the Pages body H1 from `# Cloudflare Workers Deployer` to a Pages-specific H1; this is a factual prose correction, not a runtime contract change `.claude/skills/dev-cf-pages-deploy/SKILL.md`. For pitch, record that `verify-pitch-motion-mount.js` checks `src/pages`, `src/layouts`, `src/styles`, and `src/components`; do not move it to `dist/` in this pass because that would change the blocking gate's outcome surface `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`; `.claude/skills/dev-create-pitch/verification-gates.json`.

Every changed file should get a parity note in the issue artifact, not in production code comments. The note should name the nearest gate that proves parity and the freeze entries the edit avoided.

# Risks

- The implementation plan scaffold still says I-draft has not begun. Synthesis should replace that stale status with the inherited execution contract before implementation starts.
- Broad-catch and success-shaped-error findings are tempting to fix, but doing so changes halt classification or retry behavior. Keep them in the deferred ledger unless the operator opens a separate behavior-fix issue `.claude/docs/quality-standards.md`.
- Generated schema drift is easy to create accidentally. Run `bun run skills:generate-schemas` and confirm `deploy-error.schema.json` is byte-clean after any Pages halt-code-adjacent change `package.json`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`.
- Prose edits can break machine-matched strings. Freeze `go_live`, `prep`, `bring_up`, `handoff-v1`, gate ids, env names, and HALT tokens before editing skill markdown `.claude/docs/quality-standards.md`.
- The two deploy runners are similar enough to invite extraction, but extraction either crosses into shared-library territory or creates a new in-leaf shared home. Both are outside this leaf's decision.

# Simpler Alternative

The simpler alternative is to skip any code-shape alignment and do only markdown description/H1/subroutine prose polish plus the freeze and deferred-findings ledger. That would be lower blast radius, but it would leave the near-duplicate deploy runner shape and local TypeScript quality issues unaddressed even where the harness is strong.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into an execution contract before implementation begins.
- [ ] Build the freeze ledger from live files: tokens, behaviors, paths, and prose boundaries.
- [ ] Baseline `bun run test:index-urls-runner`, both deploy test lanes named by the implementation plan, `bun run skills:generate-schemas`, and `bun run skills:scan`.
- [ ] Confirm no schema generator beyond `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` participates in this leaf.
- [ ] Start with `dev-index-urls`; preserve the one-line stdout JSON contract and all runner halt payload shapes.
- [ ] Align the Pages and Workers Wrangler runner shape only where behavior is identical; keep regexes and failure defaults distinct.
- [ ] Keep Cloudflare REST implementations separate; record consolidation as rejected because the request semantics differ.
- [ ] Fix Pages' body H1 and description wording where needed.
- [ ] Record setup unknown-action, domain-purchase JSON parse misclassification, Pages pitch liveness catch behavior, quota regex divergence, atomic-write divergence, and pitch `src/` gate scope in the deferred ledger.
- [ ] For each changed file, add an issue-artifact parity note naming the nearest green gate.
- [ ] Run the leaf verification commands and inspect `git --no-pager diff` for frozen-token drift before marking implementation ready.

## Rebuttal Addendum

Claude's implementation position improves the execution contract in three important ways that synthesis should adopt.

First, the strict deploy typecheck lane is a real cross-skill regression surface. `test:migrate-deploy-workers:typecheck` includes pages deploy files, workers deploy REST code, the shared Workers deploy library, and `admin-pbn-network-teardown` files in one strict `tsc --noEmit` command, so deploy-polish edits must treat exported deploy-facing type shapes as signature-frozen until that lane stays green `package.json`; `.claude/docs/quality-standards.md`.

Second, Claude is right that Pages verification must not be folder-wide. The Pages deploy test tree contains `test/smoke/real-cloudflare.test.ts`, and the planning brief forbids live operations, so the implementation plan should name mocked Pages suites explicitly and record the smoke test as intentionally not run `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`; `.claude/docs/quality-standards.md`.

Third, the closing gate cannot rely on `framework:verify` alone. `framework:verify` wires `skills:scan` and `test:index-urls-runner`, but not the deploy-core, setup-core, anonymizer, or domain-purchase fixture lanes, so synthesis should list those direct commands as first-class leaf gates `package.json`; `.claude/skills/dev-anonymize-dom/test/`; `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`.

Where I would narrow Claude's plan is artifact and commit shape. A freeze-map and before/after grep snapshot are good mechanics, but they should be expressed as issue execution artifacts or named sections in `implementation/plan.md`, not as a new canonical product file unless synthesis deliberately chooses that storage location. The consult model makes `implementation/plan.md` the judge file for execution, and adding another required artifact home before synthesis risks scattering the source of truth `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `.claude/docs/llm-context.md`.

I would also avoid requiring "Stage 0 -- one commit" as a hard implementation rule. A no-polish baseline step is correct, and a red baseline should block parity claims, but commit granularity belongs to the implementation runner and lifecycle checkpointing rather than this consultant file. The execution contract should require the baseline evidence, the blocked-status write if a baseline gate is red, and the exact commands; it does not need to prescribe a separate commit boundary `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `.claude/docs/framework-overview.md`.

The merged implementation synthesis should therefore keep Codex's sequencing and behavior-freeze emphasis, adopt Claude's stricter verification inventory, and soften Claude's artifact/commit prescriptions into concrete plan requirements: baseline snapshots, explicit no-live test scoping, direct per-skill gates, per-file parity notes, and deferred-ledger completion.

## Addendum Log

- Codex wrote the initial independent implementation position from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and live codebase surfaces without reading the peer implementation consultant file (2026-07-02).
- Codex wrote the rebuttal addendum after reading Claude's independent implementation position and confirming the added gate/smoke-test facts against live repo surfaces; Claude's rebuttal addendum was not read (2026-07-02).
