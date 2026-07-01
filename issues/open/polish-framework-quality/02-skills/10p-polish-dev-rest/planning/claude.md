# Position

Independent planning position for `polish-dev-rest`, written from `planning/plan.md` plus a live scan of the seven skill folders. The peer consultant file was not read.

Measured inventory: `dev-cf-workers-deploy` is the code heavyweight (~325 markdown / 4,869 code lines incl. a 1,935-line test), followed by `dev-cf-pages-deploy` (340 / 3,054 incl. `deploy-core.test.ts` 828), `dev-anonymize-dom` (274 / 1,933), `dev-cf-workers-setup` (219 / 1,707, `setup-core.ts` 730), `dev-cf-domain-purchase` (405 markdown across 14 subroutines / 1,240 code, `domain-purchase-core.ts` 745), `dev-index-urls` (283 / 856, `monkey-indexer-rest.ts` 258), and `dev-create-pitch` (264 / 279, the leaf's only `.js` — `verify-pitch-motion-mount.js` 138 CJS) (`.claude/skills/`).

The structural headline, and the answer to the brief's Decision-Framing question: there are **three independent Cloudflare REST implementations** in this leaf's orbit, and they are *not* consolidation candidates despite appearances:

1. `_shared/libraries/cf-transport` (`requestCf`: no User-Agent header, text-then-parse body handling, 429 handling via Retry-After with backoff, retries=5) — used by workers-deploy and workers-setup, but owned by **leaf 05**, out of scope here (`.claude/skills/_shared/libraries/cf-transport/`).
2. `domain-purchase-core.ts:447` — a standalone `cfApiRequest` that sends `User-Agent: tamdoma-dev-cf-domain-purchase/1.0.0` (`:455`), parses with `response.json() as T` (`:463`), and does no redaction; a `SyntaxError` on malformed JSON escapes the `Result<T,CfApiError>` contract entirely.
3. `dev-cf-pages-deploy`'s `cf-rest.ts` is literally `export {};` — a stub; that skill shells out to wrangler only.

Consolidating 2 onto 1 would change wire behavior (User-Agent presence, body-parse order, retry counts are all observable to Cloudflare and to error paths) and would create a cross-boundary import into leaf-05 territory. My position: no consolidation; document the three-implementation reality and its rationale in the plan, log the `SyntaxError`-escapes-Result defect as deferred (`.claude/skills/dev-cf-domain-purchase/scripts/domain-purchase-core.ts:447`).

The frozen-surface map, confirmed live: `handoff-v1` `$schema`; `_schema_version: "1.0.0"` constants in `data/*.schema.json`; the ledger `_schema_version` union `"0.3.0" | "0.2.0"` (`.claude/skills/dev-cf-pages-deploy/scripts/lib/contracts.ts:64`) with the hardcoded write stamp `"0.3.0"` (`ledger.ts:8`); enums `api_preserved`/`config_declared` and `keep_enabled`/`disable_after_config_sync` (`project-deploy.schema.json:53`); gate IDs `markdown-leak-dist-pitch` and `pitch-motion-mount` (`.claude/skills/dev-create-pitch/verification-gates.json:6`); test-matched `HALT_CODES` arrays (workers-deploy 29, pages-deploy 27, setup 10, domain-purchase 22); wrangler-fixed env names `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` (`wrangler-runner.ts:16`); the literal commands `npx wrangler deploy`/`npx wrangler versions upload` (`deploy-core.ts:517`, `:533`); ledger transition strings like `"built->deploying"` (`ledger.ts:16`); `MONKEY_INDEXER_API_KEY`; GitHub REST frozen headers `Accept: application/vnd.github+json` + `X-GitHub-Api-Version: 2022-11-28` (`.claude/skills/dev-cf-workers-deploy/scripts/lib/github-rest.ts:86`); and one path-shaped freeze: `ledger.ts:2` imports a schema from `../../../../workspaces/seo/satellite-network/schemas/ledger.schema.json` — a cross-workspace relative path that couples this leaf to leaf 15's workspace tree (any `git mv` there breaks a deploy skill).

Retry/backoff constants are behavior, therefore frozen (brief's Non-Goals; operator rule 3 violations get deferred): github-rest's flat 2s 429 fallback with no growth (`:101`) vs its 5xx `2*2^attempt`; monkey-indexer's Retry-After cap at 5s with retries=2 (`monkey-indexer-rest.ts:170`); cf-transport's retries=5. These inconsistencies are exactly the kind a well-meaning polish would "harmonize" — the plan must list them as untouchable with a deferred-finding entry each.

Dedup evidence within the leaf, with my disposition per cluster:

- `wrangler-runner.ts` is near-identical between pages-deploy and workers-deploy — a 3-line diff (quota regex + failure code). This is the leaf's strongest dedup candidate, but the two copies live in different skill folders that are stamped and consumed independently; extraction needs a new shared home (`_shared` is leaf 05's; an in-leaf shared lib breaks the one-folder-per-skill layout). My position: keep both copies, align them to byte-identical-except-parameters form, and record the considered-and-rejected extraction with the layout reasoning (Decision 4 evidence). If the operator wants extraction, the natural home is `_shared/libraries/` via a leaf-05 coordination — an escalation, not a default.
- The `quotaExhausted` regex exists ×3 with divergent patterns (`cf-transport:45`, both runners `:11`) — divergence is behavior (different quota strings match); document, defer unification.
- The `DeployHalt` + `halt()` pattern is hand-rolled ×4 (`halt-codes.ts` ×2, `setup-halt-codes.ts`, `DomainPurchaseHalt`) — same disposition as wrangler-runner: within-skill each is small and self-contained; cross-skill extraction fails the layout bar. Align shape, don't merge.
- Local atomic-write with rename-retry `[100,500,2000]` diverges from `_shared/atomic-write` (no retry) — same primitive, two behaviors; record both sides so leaf 05 sees it too.
- `stableJson` hand-rolled (`domain-purchase-core.ts:249`) — fine as-is; stdlib has no stable stringify.

Deferred-defect ledger (log, don't fix): `classifyCloudflareError` substring-matches `quota`/`billing`/`currency` on raw response bodies to decide retry-vs-halt (`domain-purchase-core.ts:428`) — fragile but behavioral; `deploy-core.ts:282` swallows non-DeployHalt errors during workers.dev liveness polling for attempts <5 and discards the original error at final halt — error-context loss, but changing it changes halt payloads; the pitch `.js` gates hand-roll `walkFiles` and — per my scan — appear to walk `src/` rather than `dist/` (`.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`) — this needs **verification during implementation planning**: if confirmed, it means the pitch gates validate sources not build output, a real defect that is nonetheless a gate-outcome change to fix → deferred with high-visibility flag.

Prose findings: HALT prefix style is inconsistent across the seven skills (anonymize uses backticked `HALT: MISSING_INPUT:`, deploy prose writes "Halt with INVALID_HANDOFF", setup specifies nothing) — a one-style pass is possible only around the frozen tokens themselves; the style chosen must match what the halt-scanning hooks (leaf 02's control-token regexes) actually match, so verify the scanner's pattern before normalizing. Both pages-deploy and workers-deploy SKILL.mds carry the same body H1 `# Cloudflare Workers Deployer` — one is a copy-paste error; fixing the pages-deploy title is an evidence-backed fact correction (`.claude/skills/dev-cf-pages-deploy/SKILL.md`). `dev-cf-workers-setup` lacks an `inputs:` frontmatter block, uses prose-only readiness classes that don't match `setup-readiness.schema.json` naming, and specifies no HALT for an unknown `setup_action` — the naming mismatch is a genuine doc/code tension to record; adding a HALT spec would be new behavior (defer). `dev-index-urls/SKILL.md:26` has CC2.x fields placed AFTER the first `---` close — structurally outside the YAML frontmatter, so parsers ignore them; moving them inside is a frontmatter *structure* change on a hook-scanned file — trial on this one file with `skills:scan` plus the registry parser before committing, and treat as an escalatable fix if anything reddens. `dev-cf-domain-purchase`'s subroutine table lacks the multi-fit column its siblings carry, and its checklist gives no concrete commands (`SKILL.md:114`) — additive clarity fixes.

# Recommended Direction

1. Workstream A builds the frozen map with three explicit sub-maps: token freezes (halt codes, schema versions, gate IDs, env names), **behavioral freezes** (retry counts, backoff shapes, caps, User-Agent presence/absence, parse order), and **path freezes** (the cross-workspace ledger-schema import). Baseline the mocked runner tests, both deploy-core test suites, `skills:generate-schemas` diff-clean, and `skills:scan`.
2. Workstream B sequences code by harness strength: workers-deploy and pages-deploy first (1,935- and 828-line test suites — the leaf's best instruments), then setup, domain-purchase, anonymize, index-urls, pitch. Per file: Part I pass, catches narrowed where semantics allow, parity note; the wrangler-runner pair aligned-not-merged; `verify-pitch-motion-mount.js` stays `.js` (no restructuring need) with the src-vs-dist question answered and recorded.
3. Workstream C: descriptions 40–80 words; the H1 fact fix; HALT-style normalization only after verifying the hook scanner's matching pattern; index-urls frontmatter fix trialed in isolation; setup's readiness-naming tension recorded in Doc/Code Tensions rather than silently renamed.
4. Answer the brief's consolidation question in the plan with the three-implementation table and the no-consolidation rationale; escalate only if the operator wants the `_shared` extraction path (leaf-05 coordination).
5. Everything is cold-path (operator-invoked deploys); no benchmark obligation — state it.

# Risks

- The biggest trap is invisible behavioral freezes: retry constants, backoff shapes, header sets, and parse order look like cleanup fodder but are wire-observable. The plan's behavioral-freeze sub-map exists precisely so an implementer cannot "fix" the github-rest flat-429 while typing around it.
- The cross-workspace schema import means leaf 15 can break this leaf silently; both plans must carry the coupling (I flag it here for synthesis propagation), and the deploy tests are the tripwire.
- Frontmatter surgery on `dev-index-urls` risks changing what the registry parses; the isolated trial with `skills:scan` + registry check gates it.
- HALT-style normalization could break leaf-02's control-token scanning if the scanner matches the prose form; scanner-pattern verification precedes any normalization.
- The two deploy test suites are Decision-3 frozen (assertions byte-stable); Part I polish inside `*.test.ts` files is format/comment-only, and any helper the tests share with prod code is effectively frozen at its call signature.

# Simpler Alternative

Prose-plus-light-code: polish the 7 SKILL.mds and subroutines, run Part I only on the two core files with the strongest tests (deploy-core pair), skip the rest. This concentrates effort where instruments are strongest but leaves ~8k lines of connector code unexamined — including the highest-defect-density file (`domain-purchase-core.ts`) — and fails Decision 20. Rejected; the harness-strength ordering already puts the best-instrumented code first without dropping the tail.

# Checklist

- [ ] Workstream A: 7-skill inventory; three-part frozen map (tokens / behaviors / paths); mocked runners + deploy test suites + `skills:generate-schemas` + `skills:scan` baselined.
- [ ] Workstream B: Part I per library in harness-strength order with parity notes; wrangler-runner pair aligned not merged (rejection recorded); halt-pattern shapes aligned in place; pitch gate src-vs-dist verified and recorded; test files format-only; no retry/redaction/wire changes.
- [ ] Workstream C: descriptions; pages-deploy H1 fact fix; HALT-style pass gated on scanner-pattern verification; index-urls frontmatter trial; setup naming tension + missing-HALT gap recorded; domain-purchase table/checklist clarity additions.
- [ ] Workstream D: all repo gates + leaf runners green; schema regeneration byte-clean; frozen-token grep-diff empty; deferred ledger complete (SyntaxError escape, classify-by-substring, liveness-swallow, quota-regex divergence, atomic-write divergence, monkey cap, github flat-429); index rows updated only where purposes changed.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of the seven dev-* skill folders (2026-07-01); rebuttal pending Codex's independent position.
