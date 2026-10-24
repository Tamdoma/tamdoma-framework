# Review A: go-live-preflight

- Base: `fe67110ec` (post-refresh `AKROGON_BASE`)
- Reviewed head: `81632898a`
- Reviewed: whole diff `fe67110ec..81632898a` — `deploy-core.ts` (product), `deploy-core.test.ts` (planned tests + harness), `SKILL.md`, `kit/quickref.md`, `subroutines/phases/go-live.md` (docs)

## Verification evidence

- `check preflight-gates-head: 0` — 24/24 `go-live preflight gates` cases green on `81632898a` → `implementation/check-preflight-gates-head-1792604111756-3886384.log`
- `check deploy-core-full: 0` — 409/409 whole-file green on `073144f47` → `implementation/check-deploy-core-full-1792604020680-3864177.log`
- `akrogon verify` green on `81632898a` → `implementation/check-cheap-1792604140926-3887328.log`; the earlier red run (`check-cheap-1792604054875-3872240.log`) was caused by this leaf (TS2322) and repaired by `81632898a`.
- `Test-Change:` trailer present on `547d6ee86` for the one test file changed.
- Report (`implementation/report.md`) matches commits and receipts.

## Judgment against plan, brief and design

- D1–D3 implemented as planned: preflight order is zone/domain → smoke → expected CSP → emdash declared ids → static wrangler version → registry/client → DNS preview, all before `createCfRestClient`; `assertConfigSyncSmokeSettled` lost its dry-run/confirmed guards; EmDash expected policy reads `git show HEAD:./src/emdash/csp-policy.json` (spawnSync, `mediaGit` precedent) and re-reads at HEAD after attach — answering the design's open question correctly since the attach commit is HEAD in production and the fixture commit in tests. `readPublishedCspHeader` phase moved to `validation/preflight` per criterion 3.
- D4–D6 implemented: `attachEmdashGoLiveConfig` returns `{ siteUrl, commitSha, buildUuid }`; `persistLiveCommit` runs right after `assertReadyCustomDomain`; final write sets only `completed_at`; `deployedContext` + catch-site `??=` fill covers every post-attach `DeployHalt` including `ReadinessHalt`; `readBackEmdashSiteUrl` carries both fields at the halt site so `EMDASH_SITE_URL_MISMATCH` records them without relying on caller state.
- Exclusions respected: `shouldRestoreAfter`, `verifyServedCsp`, `GoLiveEvidence` shape, `writeFailure`, join path, and `api_preserved` all unchanged; no new halt codes; no fallback for a missing EmDash policy.
- Docs: three updated claims match behavior exactly; remaining smoke/dry-run claims (`SKILL.md:273` bring_up producer-side, `quickref.md:57` zone/domain gate, `dns-cutover-preview.md` mutation gating) are consistent — dry-run still performs zero external mutation; local reads are not mutations. No `AREA.md` files in the diff. No other documented behavior changed.
- Tests compare to criteria: every done-criterion has a catching test at the real `runGoLive` boundary; the moved checks are proven via the client-factory-call counter, phase field and code — the smallest honest boundary. No test mocks the unit under test. The red run showed 23/24 new cases failing for the right reason at base.

## Nits

- N1 — `deployedContext` for EmDash is also set right after `turnReviewModeOff` returns (value `reviewOff.commitSha ?? config.live_commit_sha`). On a repeat go-live with a prior `live_commit_sha`, a `DeployHalt` raised inside `attachEmdashGoLiveConfig` before `commitExactFiles` succeeds (e.g. remote resolution or commit failure) records `context.commit_sha` = the prior site's sha, not the commit going live. Deferred: `context` is diagnostic-only, no consumer reads it, the brief's named coverage (post-attach and post-verify halts) is met, and for a first go-live or a review-off run the value is accurate. Promote to Fix if a consumer starts reading `context.commit_sha` as "the deployed commit" or a criterion requires pre-attach records to name only the new commit.

## Verdict

`nits` — implementation meets all six done-criteria with green proofs; one diagnostic-only nit, no Fixes.
