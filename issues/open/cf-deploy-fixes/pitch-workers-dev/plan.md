# Plan: pitch-workers-dev

Direct synthesis. Debate off, no positions or rebuttals. Brief plus design plus live surfaces only.

## Decisions

- **D1 — Host class is a boolean computed once per caller.** `isWorkersDevHost(host: string): boolean` returns `host.toLowerCase().endsWith(".workers.dev")`, defined in `deploy-core.ts` next to `writeWorkersWranglerConfig`. Callers classify, the writer receives the class. The writer input gains `isWorkersDev: boolean`. When true it forces `workersDev: true` and `customDomains: []`, so `renderWorkersStaticAssetsConfig` emits `workers_dev: true` with `routes: []`. When false it keeps today's `workersDev: false` plus the passed domains.
- **D2 — Satellite passes `isWorkersDev: false` unconditionally.** The `runSingleSiteDeploy` call (:520) does not classify `run.domain`. Satellite domains come from the purchase log and never name workers.dev. Forcing false locks today's behaviour even if a domain ever carried the suffix.
- **D3 — Pitch classifies and validates before any Cloudflare call.** `runPerPitchDeploy` passes `isWorkersDevHost(run.domain)` to the writer. The first-label check runs in `preparePitchRun` after handoff parsing: when the host is workers.dev, `run.domain.toLowerCase().split(".")[0]` must equal `run.projectName.toLowerCase()`, else halt. This runs before the wrangler config write, before `deployWorker`, and before liveness, so a mismatch never reaches Cloudflare.
- **D4 — Mismatch reuses `INVALID_HANDOFF` in phase `validation/pitch-preflight`.** The mismatch is inconsistent handoff inputs (`target_host` vs `target_project_name`), matching the existing `preparePitchRun` and `verifyPitchArtifact` precedent. No new halt code, so no `HALT_CODES`, `deploy-error.schema.json` enum, or quickref list change. The pinned test asserting schema enum equals `HALT_CODES` and quickref contains every code stays green untouched. Brief criterion 2 requires a named code, not a new one.
- **D5 — Tests read the written wrangler config, no vanity assertions.** Three new cases in `deploy-core.test.ts` follow the existing pitch fixture shape (index.html with noindex, `_headers`, `PATH` shim, fetch stub): workers.dev match reads `pitch_root/deploy/wrangler.jsonc` and asserts `workers_dev: true` plus `routes: []`; custom-domain pitch asserts `workers_dev: false` plus `routes: [{pattern: host, custom_domain: true}]`; mismatch asserts `runPerPitchDeploy` rejects with `INVALID_HANDOFF` and `wrangler.jsonc` was never written. Hosts use `<worker>.<account>.workers.dev` shape so the first label is the worker name.
- **D6 — One new npm script, existing typecheck.** `package.json` gains `test:cf-pages-deploy: bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` with the `./` prefix. Typecheck stays `bun run test:migrate-deploy-workers:typecheck`, which already covers `deploy-core.ts`.
- **D7 — Three agent docs gain a workers.dev qualification.** `subroutines/connectors/cf-custom-domain.md`, `subroutines/connectors/wrangler-deploy.md`, and `subroutines/phases/per-pitch.md` step 4 claim pitch uses custom-domain routes or `workers_dev:false` unconditionally. Each gets one qualifying sentence: pitch targets ending in `.workers.dev` deploy with `workers_dev:true` and no routes. `SKILL.md`, `kit/quickref.md`, and `validation/pitch-preflight.md` stay untouched: `target_host` as "domain or subdomain host" still covers workers.dev hosts, the halt-code list is unchanged per D4, and the preflight halt statement stays true.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `writeWorkersWranglerConfig` (:231-241), satellite call (:520-525), `runPerPitchDeploy` (:698-706), `preparePitchRun` (:209-229).
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — `renderWorkersStaticAssetsConfig` maps `customDomains: []` plus `workersDev: true` to `routes: []` and `workers_dev: true`.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` list, `INVALID_HANDOFF` precedent.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — pitch success shape (:108-145), schema/quickref pin (:341-343), skill contract strings (:347-360, do not disturb).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — `createFixture`, wrangler shim wiring, `chmod 0755` precedent.
- `package.json` — `test:cf-workers-deploy` precedent naming, `test:migrate-deploy-workers:typecheck` coverage.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix, no `as unknown` on fixtures against contract types, doc-gate must grep every claim on the changed surface.

## Interfaces

```ts
isWorkersDevHost(host: string): boolean // host.toLowerCase().endsWith(".workers.dev")
// writeWorkersWranglerConfig input gains: isWorkersDev: boolean
// true  -> renderWorkersStaticAssetsConfig({ ..., customDomains: [], workersDev: true })
// false -> renderWorkersStaticAssetsConfig({ ..., customDomains: input.customDomains, workersDev: false })
// pitch mismatch: halt("INVALID_HANDOFF", `...`, "validation/pitch-preflight", { target_host, target_project_name })
```

## Checklist (ordered)

1. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — add `isWorkersDevHost`; add `isWorkersDev` to the writer input and branch per D1; pass `false` at the satellite call per D2; classify plus first-label halt in the pitch path per D3 with `INVALID_HANDOFF` per D4. → criteria 1, 2
2. `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — add the three D5 cases reading the written `wrangler.jsonc`; reuse the pitch fixture shape and offline harness, no new helpers unless the file already has one. → criterion 3
3. `package.json` — add `test:cf-pages-deploy` per D6. → criterion 4
4. `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/cf-custom-domain.md` — qualify: pitch workers.dev targets use `workers_dev:true` with no custom-domain routes. → doc truth for criteria 1, 2
5. `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/wrangler-deploy.md` — qualify: satellite and pitch custom-domain targets set `workers_dev:false` with a route; pitch workers.dev sets `workers_dev:true` with no routes. → doc truth for criterion 1
6. `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md` — qualify step 4: the custom-domain route applies only when the target is not workers.dev. → doc truth for criterion 2
7. Run `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `bun run test:cf-pages-deploy`, `bun run test:migrate-deploy-workers:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`; record each command with its exit code. → criteria 4, 5

## Acceptance criteria (from brief)

1. `writeWorkersWranglerConfig` receives the target host class. A `*.workers.dev` host writes `workers_dev: true` and no custom domain or route. Any other host writes today's config.
2. The pitch call in `runPerPitchDeploy` passes the host class. The satellite `runSingleSiteDeploy` call keeps its custom-domain behaviour. A pitch workers.dev host whose first label differs from the worker name halts with a named code before any Cloudflare call.
3. Offline tests in `dev-cf-pages-deploy/test/deploy-core.test.ts`: a workers.dev target yields `workers_dev: true` and no routes, a custom domain yields today's config. Negative case: the mismatched first label halts.
4. `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, added to `package.json` as `test:cf-pages-deploy`, and `bun run test:migrate-deploy-workers:typecheck` pass. The report records both commands and exit codes.
5. The configured `checks` commands from `issues/config.yaml` pass.

## Verification

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (owned file, covers criterion 3)
- `bun run test:cf-pages-deploy` (new script, same file)
- `bun run test:migrate-deploy-workers:typecheck` (covers `deploy-core.ts`)
- `bun run hooks:parity && bun run contracts:verify` (blocking checks from `issues/config.yaml`)

Credentials: none. Brief and design name no variables, so no env presence check applies and all proof runs offline on fixtures.

## Notes / limitations

- The mismatch check compares the first DNS label to the worker name only. It does not verify the account subdomain segment, so a host on another account's subdomain with a matching first label passes preflight and fails at Cloudflare with `WRANGLER_DEPLOY_FAILED`. Full account-ownership validation is out of scope.
- Concrete scenario: `target_host: tamdoma-audit-pitch.acme.workers.dev` with `target_project_name: tamdoma-audit-pitch` writes `workers_dev: true`, `routes: []`, and deploys. `target_host: other.acme.workers.dev` with the same project halts `INVALID_HANDOFF` before the config write. `target_host: reports.example.test` writes `workers_dev: false` with one custom-domain route.
- No human doc under `docs/` or `README.md` mentions workers.dev; only the three agent docs in steps 4-6 are affected.
