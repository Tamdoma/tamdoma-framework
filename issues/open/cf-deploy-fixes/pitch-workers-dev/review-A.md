# Review A: pitch-workers-dev

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Reviewed head: `87f1237fdf94d59063b0d3baa38c174dc0081b71` (worktree clean).

Debate: no — direct synthesis, no positions/rebuttal artifacts expected or required.

## Verification evidence (rerun on reviewed head)

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` → 45 pass, 0 fail, 150 expects; the three new workers.dev tests pass.
- `bun run test:migrate-deploy-workers:typecheck` → fails with 3 errors, all in `scripts/shutdown-core.ts` (:74, :75, :115), zero in `deploy-core.ts`. `shutdown-core.ts` is untouched by this diff; report's claim that the failure is pre-existing at base is consistent with the diff's file list. Criterion 4's typecheck half is blocked by a pre-existing defect outside owned surfaces, not by this leaf.
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok`; warnings only in unrelated `test-audit-backlink-portfolio` docs, pre-existing.
- `selftest` (1880 pass) and `test`/`test_changed` (parity && contracts under AKROGON_BASE) rely on report evidence; no code-change concern since last run, not rerun.

## Findings vs decisions and criteria

- D1: `isWorkersDevHost` = lowercased `.workers.dev` suffix check (:79); `writeWorkersWranglerConfig` input gains `isWorkersDev` and forces `customDomains: []` + `workersDev: true` when true (:253-254). `renderWorkersStaticAssetsConfig` maps that to `routes: []`, `workers_dev: true`. ✓ criterion 1
- D2: satellite call passes `isWorkersDev: false` (:538). ✓ criterion 2
- D3: pitch classifies `run.domain` at :721; first-label halt sits in `preparePitchRun` after handoff parse and before `requiredWranglerVersion()`/`verifyPitchArtifact`/config write/deploy — before any Cloudflare call. ✓ criterion 2
- D4: `INVALID_HANDOFF` in phase `validation/pitch-preflight`, matching `verifyPitchArtifact` precedent; no schema/quickref list change needed. ✓
- D5: three tests read the written `wrangler.jsonc` and assert `workers_dev`/`routes`; mismatch test asserts rejection plus no config file written; fixture shape and PATH shim reused, no new helpers, no mocks of the unit under test. ✓ criterion 3
- D6: `test:cf-pages-deploy` added with `./` prefix next to `test:cf-workers-deploy`. ✓ criterion 4
- D7: exactly one qualifying line added to each of `cf-custom-domain.md`, `wrangler-deploy.md`, `per-pitch.md`; each claim verified true against the code.

## Doc-surface check (changed behavior)

- `SKILL.md` `routes:` (:108) is dispatch frontmatter, not Cloudflare routes; "verifies custom-domain liveness" describes satellite mode only. No wrong claim.
- `kit/quickref.md` "routes `target_host` through the generated Workers config" remains defensible: the config governs host serving for both classes.
- `pitch-preflight.md` `target_host` "domain or subdomain host" still covers workers.dev; its halt statement describes missing fields, does not claim exhaustiveness, so the new inconsistency halt needs no listing per D7.
- `per-site.md`, `liveness.md`, `shutdown.md` route/domain wording is satellite-scoped and unaffected.
- No `AREA.md` in the diff.

## Findings

None. No Fix, no Nits.

## Verdict

`ready` — all criteria verified on the reviewed head; the only failing check is a pre-existing typecheck defect in an untouched file.

## Merge pass (slot A)

- Rebase: `807730e90`..`87f1237fd` rebased onto `origin/main` = `a652010f4caec972c3a23e5c2a50380e2548e731`, no conflicts. Resolved head `f420877af62ef2e7655882cdd22a1396be65c746`.
- Checks on rebased head: `hooks:parity` 17/17 pass; `contracts:verify` ok (pre-existing unrelated warnings); `test_changed` (AKROGON_BASE=a652010f4) parity+contracts green; `hooks:selftest` 1880 pass / 0 fail; leaf file `deploy-core.test.ts` 45 pass / 0 fail via both `bun test` and `test:cf-pages-deploy`.
- No outstanding worktree changes; nothing to commit.

## Merge pass update

- First push rejected non-fast-forward (remote advanced to `f1ef9590b`). Fetched, rebased `f420877af` onto new `origin/main` = `f1ef9590b63ff95ff8c8cf308dac89ac99357769`, conflict-free. Resolved head `5f8149a9ce9a4e807968578fc211a46e3a8d5354`.
- Checks rerun on `5f8149a9c`: `hooks:parity` 17/17; `contracts:verify` ok; `deploy-core.test.ts` 45/45; `hooks:selftest` 1885 pass / 0 fail (new upstream test file included).
- Push confirmed: `f1ef9590b..5f8149a9c HEAD -> main` fast-forward.
