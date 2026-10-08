# Sub-brief 4: Deploy shipping — emit-deploy-config ships built headers byte-equal, analytics gate removed

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/csp-contribution-compiler-u4

## 1. Goal

Plan D7: `emit-deploy-config` reads the compiled policy from the published build identity (`dist_root/_headers`) instead of `analytics_config_path`'s `security.headers`, and the analytics-free skip at `deploy-core.ts:1883` (the `!emdash && inputs.analytics_config_path` gate) is removed so any site with built headers ships them.

## 2. Acceptance criteria

1. `emit-deploy-config.md` input table: `analytics_config_path` replaced by `dist_root` (`type: path`, description: published build root whose `_headers` ships verbatim; optional — absent writes nothing). Step 2 rewritten to match.
2. `deploy-core.ts` `runPrep`: replace `loadAnalyticsHeaders(handoff.inputs.analytics_config_path)` + `writePublicHeaders(project_root, headers)` with `loadBuiltHeaders(distRoot)` reading `<distRoot>/_headers` and copying its `/*` block header set into `project_root/public/_headers` (reuse `mergePublicHeaders`). `distRoot` absent → `csp_headers_absent` structured log, no write; `dist_root` input absent → nothing (optional input). Byte-equality rule: the written `/*` block's CSP line equals the built file's CSP line exactly (mergePublicHeaders already replaces same-name lines — verify, don't reimplement).
3. The headers block runs for static AND non-emdash paths regardless of analytics config; under `runtime: emdash` prep still skips headers (emdash CSP path is `src/worker.ts`, brief-3's scope) — keep the `if (!emdash)` on the header write but drop `analytics_config_path` from the condition.
4. Anywhere `analytics_config_path` or `security.headers` is declared in deploy contracts — `data/deploy-handoff.schema.json`, `data/project-deploy.schema.json`, `SKILL.md` input table — updated to `dist_root` consistently; grep both repos' deploy docs after the change and leave no stale `analytics_config_path` in `.claude/`.
5. `loadAnalyticsHeaders`/`analyticsSecurityHeaders` deleted if nothing else uses them; `writePublicHeaders`/`mergePublicHeaders` kept.
6. Tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (extend existing file — trailer required): prep with `dist_root` containing `_headers` ships those headers into `public/_headers` byte-equal including a CSP line the analytics path would never have produced (e.g. a forms `form-action`); prep with no `dist_root` ships nothing and logs `csp_headers_absent`... (only when no `_headers` exists; absent input writes nothing silently — assert no `public/_headers` created); prep on a project with NO analytics config at all but a built `_headers` still writes `public/_headers` (the regression case for the :1883 skip). Fixtures under `test/fixtures/` extended minimally.
7. `test:migrate-deploy-workers:typecheck` still passes (`tsc` over deploy-core.ts); if you import the csp library from `_shared`, it does NOT need that — keep deploy-core self-contained (it only parses `_headers` text).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/plan.md` (D7)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` :1218-1300 (`loadAnalyticsHeaders`, `mergePublicHeaders`, `writePublicHeaders`), :1863-1900 (`runPrep`), wrangler functions :623-660
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (input table + step 2)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (existing prep tests, fixture builders — search `prepHandoffPath`, `analytics_config_path`)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/` (`artifact-authority-project`, `static-baseline`)
- `ponytail.md` (this skill folder)

## 4. Change list

Owns: `emit-deploy-config.md`, `deploy-core.ts`, `data/deploy-handoff.schema.json`, `data/project-deploy.schema.json` (if `analytics_config_path` declared there), `dev-cf-workers-deploy/SKILL.md` (input table line), `test/deploy-core.test.ts`, `test/fixtures/**` additions. Do NOT touch `dev-cf-pages-deploy` (no such skip exists there — verified).

Interface the lane relies on: `_headers` file format = `/*` block then `  Name: value` lines (already what `mergePublicHeaders` writes).

## 5. Do-not

- Do not recompile or re-render policy in prep — read `dist_root/_headers` bytes, write `public/_headers` merge only.
- Do not keep `analytics_config_path` as an alias (design forecloses aliases on renamed inputs).
- Do not change the review wrapper, wrangler emission, or `run_worker_first` (out of scope; stage-8 belongs to another leaf).
- Do not weaken `assertStaticReviewOffConfig`/`forbiddenRoutingKeys` or unrelated prep checks.
- Mismatch (e.g. handoff schema pins `analytics_config_path` as required somewhere you cannot change) → return to A with evidence; do not silently widen scope.

## 6. Ordered steps

1. Extend `deploy-core.test.ts` with the failing cases (dist_root headers byte-equal, absent input, no-analytics-config regression).
2. Edit `deploy-core.ts` (rename loader → `loadBuiltHeaders`, new input read, drop the analytics gate).
3. Edit `emit-deploy-config.md`, schemas, `SKILL.md` input table.
4. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` green; `bun run test:migrate-deploy-workers:typecheck`; `bun run test:changed` sanity.

Advisory size: ~6 files, ~30 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 && bun run hooks:parity && bun run contracts:verify` plus `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck`.

## 8. Done-when

All criteria green, commits in your worktree on top of HEAD 286235e6. Commits touching `deploy-core.test.ts` carry trailer `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts <what changed and why — cite leaf brief done-criterion 2/4: deploy ships built headers byte-equal, analytics-free site still ships its policy>`; existing assertions changed only where the old expectation contradicts that cited outcome (e.g. a test asserting headers come from `security.headers` in analytics config). Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
