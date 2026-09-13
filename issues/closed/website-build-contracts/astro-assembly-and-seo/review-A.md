# Review A: astro-assembly-and-seo

Base: `cfd5029ca21fc0681076b438ac56f8f443f2d183` · Reviewed head: `71fe71aa9` (5 commits, 26 files, +521/−114)

## Verification evidence

- `AKROGON_BASE=cfd5029… bun run hooks:parity`: 36 pass, 0 fail (rerun by reviewer).
- `bun run contracts:verify`: ok; only pre-existing `test-audit-backlink-portfolio` `outputs_written` warnings (rerun by reviewer).
- `bun run test:cf-workers-deploy`: 140 pass, 0 fail, including the 4 new `_headers` tests (rerun by reviewer).
- No AREA.md files in the diff; the AREA.md named-path check does not apply.
- Live contracts verified:
  - `data-nav-panel-type`/`data-nav-panel-label` already present in `typed-header-template.astro` (L127, L167) and `typed-mobile-nav-template.astro` (L90, L117); `verify-archetype-intent.js:96` accepts bare `noindex` via `includes('noindex')`.
  - `readProjectDeployOwnedProjection` (deploy-core.ts:235) validates only `builds`/`go_live.config_sync_smoke`/`review`; `builds` is the sole required region and `builds: {}` is schema-valid (`additionalProperties: false`, no required keys) — the partial seed loads as documented.
  - `deploy-accounts.schema.json` required fields match the documented intake output (`label`, `cf_account_id_env`, `cf_api_token_env`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`).
  - `deployment-intake` blueprint entry matches manual-phase convention (`skill: manual`, `checkpoint: true`, `actor: user`); phase count/index updates consistent (37→38, checkpoint cadence list, advancement tests).
  - `outputs_written` frontmatter is a recognized key (`subroutine-registry.ts`, `validate-handoff-schema.ts`); new entries produced no malformed warnings under `contracts:verify`.
- Debate off (`debate: 'no'`): no positions/rebuttal files, as expected.

## Criteria check

- C1: `make-batch-handoffs.sh` exits non-zero naming unmatched `unit_ids` and warns naming unassigned manifest units; `dev-assemble-batch` SKILL.md documents join-on-slug + `Unrendered keys` log line; both behaviors tested. Met.
- C2: `component-build` Step 3 mandates the typed kit templates; `component-coverage` greps the markers in component source (foundation-verify runs before built HTML exists, so source-grep is the only possible surface; `nav-render-coverage` still greps built HTML downstream). Met.
- C3: `outputs_written` (404, robots.txt, `.indexability-intent.json`) and `outputs` (`robots_txt`, `indexability_intent`, `json_ld_routes`) declared; LBW prose removed; finalize gained robots.txt writer + JSON-LD presence step. Met.
- C4: `pattern-layout-template.astro` emits bare `noindex` and suppresses canonical + `og:url` under `noIndex`; finalize and `seo-structured-data.md` route all declarations through `noIndex={true}` and prohibit `slot="head"` robots meta. Met.
- C5: `security.headers.Content-Security-Policy` rendered once in `security-hints` (unsafe-inline posture decided, documented); `analyze-requirements` drops `spa_mode` input; `apply-config` derives it from astro.config/layouts and writes it to the sink; `emit-deploy-config`/`run-prep` copies the header set to `public/_headers`. Met.
- C6: `deployment-intake` phase inserted before build phases; blueprint documents both seed files; quickref documents the partial-seed contract; projection tolerance verified in code. Met.
- C7: blocking checks green (above); report claims of hooks:verify/selftest and fixture self-tests consistent with the rerun subset.

## Findings

### Fix

None.

### Nits

**N1 — `mergePublicHeaders` matches header names case-sensitively.** The doc contract says "never duplicate a header name", but an existing `_headers` line written as `content-security-policy:` (lowercase) is not matched against `Content-Security-Policy`, so a second, differently-cased line is appended. HTTP header names are case-insensitive; Cloudflare would serve both. Narrow edge (requires a pre-existing non-canonically-cased file), but a one-word fix (`toLowerCase()` on the name lookup).

**N2 — Missing `analytics_config_path` file surfaces as raw ENOENT.** `loadAnalyticsHeaders` wraps `YAMLException` in `INVALID_CONFIG` with `config_path` context but rethrows `readFile` errors untouched. A typo'd path produces a bare `ENOENT` with no pointer to which input failed. Consistent with the file's other raw-error propagation, but the halt-context pattern exists one branch up.

**N3 — `spa_mode` docs left stale in two places.** `arch-create-analytics-config/kit/contracts.md:162` still lists `spa_mode` under the `analytics_requirements` input shape (input no longer read), and `kit/quickref.md:60` still says `spa_mode: true` "Triggers astro:page-load listener" without noting the value is now derived by `apply-config`. Report acknowledges the contracts.md gap; quickref is the same class.

**N4 — `component-coverage` references "the navigation spec" without naming the file.** The Read list covers handoff + component map + output dir; the typed-nav trigger says "when the navigation spec or component map declares typed nav items" but never names `_navigation-spec.json` (which `nav-render-coverage` names explicitly). The component-map half of the trigger is sufficient, but an agent may not know which artifact "the navigation spec" is.

## Verdict

**nits** — all seven criteria met, blocking checks green, no broken contracts. N1–N4 are non-blocking polish.

---

## Merge evidence (slot A)

- Lesson committed on leaf branch (`878869f0`): input removal leaves stale kit contract docs.
- Rebase onto `origin/main` (`b0f134fd6`, `feat(portal-activation): flip portal integration to active after live doctor pass`) **conflicted** applying `c24207c29` (implement: batch join, typed nav, finalize outputs, noIndex, CSP, deployment-intake).
- Conflicting files:
  - `.claude/hooks/tests/phase-actor.test.ts` (UU)
  - `.claude/hooks/tests/phase-advancement.test.ts` (DU — deleted upstream, modified here)
  - `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (UU)
  - `.claude/skills/test-verify/subroutines/verify/component-coverage.md` (UU)
  - `.claude/workspaces/website/blueprints/local-business-website.md` (UU)
- Rebase context preserved in worktree for repair (rebase-merge in progress, 3 picks remaining: report, drop-artifacts, learnings).

### Conflict resolution (slot A, in-place)

Upstream `blueprint-phase-split` (8803fbefb/7ea1523ee) restructured LBW to 44 phases with prep/exec/finalize triples and folded `phase-advancement.test.ts` into `hook-state.test.ts`; `render-census-and-meta` (c9b5275f2) added a finalize step; `coverage-basis-verdict` (99ec6e93c) added `coverage_basis`. Resolution:

- `local-business-website.md`: `deployment-intake` re-inserted at index 24 (after `analytics-config`, before `development-data-extraction-prep`); phase table renumbered 24→44; complexity 45; Phase 4f section kept before "Phase 5: Development (7 sub-phases)"; no-blocking-contract row kept alongside upstream rows.
- `phase-actor.test.ts`: count 44→45.
- `phase-advancement.test.ts`: deleted (upstream fold); `hook-state.test.ts` url-indexing indices bumped 43→44, 44→45, 45→46, 46→47.
- `page-assembly-finalize.md`: upstream "Install Section Content Reader" kept as Step 10, Return as Step 11; Page files line merged (robots.txt + section-content.ts).
- `component-coverage.md`: typed-nav FAIL bullet kept, upstream `coverage_basis` line kept.

Post-rebase checks (`AKROGON_BASE=b0f134fd6eeee92c99145abf705c84e045d8ab47`, head `ec550587e`):

- `bun run hooks:parity`: 36 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing backlink-portfolio warnings only).
- `bun run hooks:selftest`: 1517 pass, 0 fail.
- `bun run test:cf-workers-deploy`: 140 pass, 0 fail.
