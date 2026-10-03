# Review A: join-draft-stage

Base: `7be93fcc01e10d10577fb37c3fcd437803f92866`
Reviewed head: `6b960d812` (commits 7407daa8d tests, ff639cee4 docs, 6b960d812 impl)

## Verification evidence

- Lane run during implement: `deploy-core.test.ts` 247 pass / 0 fail (3m03s), `hooks:parity` + `contracts:verify` ok, `hooks:selftest` 2059/0 (1m29s). Diff inspected in full; no rerun triggered (no code change, evidence present).
- `runJoinBringUp` guards sit before `readJoinPrepEvidence`, both head checks, `pollJoinDeployment` and `fetchJoinRouteStatuses` — matches design ordering (hub check fetches are upstream by design: "before assertCandidateIsHead and pollJoinDeployment").
- Draft membership reuses the loaded `offers` + `offerEntryFor(...).routes`; optional/emitted policy untouched; `runJoinGoLive` untouched. `detail` cleared on a successful attempt so it reflects the final observation only.
- SKILL.md: `join_stage` row added under optional inputs; Join Mode paragraph gained the 404 sentence. No other doc lists bring_up inputs (`bring-up.md`, `quickref.md` carry none — verified), so no doc went stale.
- AREA.md: none in the diff.

## Findings

### Fix

F1 — `join_stage` silently ignored on the create path when `offer_slug` is bound but the project is not a join.

- Actual realistic source: a consumer (emdash-offer-join add-offer at its check.fix) or operator-authored bring_up handoff carries `join_stage: "draft"` plus `offer_slug` against a project whose config lacks `go_live.completed_at` (hub never completed go-live) or whose config file is missing. `joinContextFor` returns `null`, `deployModeFor` returns `"create"`, and the create branch runs a normal bring_up — the input is neither validated nor rejected.
- Consequence today: the handoff the contract says must halt is silently accepted and a create bring_up runs. Criterion 4 as written — `join_stage: "draft"` halts `INVALID_HANDOFF` "when (b) the project runtime is not `emdash`" — is not honored on this path: a non-hub static project reaches `readProjectConfig` and deploys instead of refusing. Invalid-input misuse is invisible to the caller, exactly what `INVALID_HANDOFF` exists to prevent.
- Fix shape (smallest): after the existing `offerSlug === undefined` guard in `runBringUp`, halt `INVALID_HANDOFF` when `join_stage !== undefined && join === null` (or equivalently when `deployModeFor` did not select join), before the create branch. One-line guard; the join path is already covered.
- Criterion/gap hit: brief rule "valid only on a join bring_up ... any other use halts INVALID_HANDOFF"; done-criterion 4(b) arm.

### Nits

N1 — Criterion 3's "(or 500)" parenthetical is proven only for 404 in the new draft tests. The 500-on-required-route path is already covered by the pre-existing `join phases fail when an optional route answers 500`/go-live 500 tests, and the draft 404 test exercises the same code path, so a new 500 draft test adds no discrimination. Deferred: promote only if someone weakens `joinRouteStatusFails` for required routes.

### Operator actions

None.

## Verdict

fix — F1 blocks; criterion-4 coverage is incomplete on the create path.

## Re-check — 2026-10-03

Re-check scope: repair diff `6b960d812..a35990698` (rebased; reviewed head `a3599069854e69443dff3b748269de74cba453e9`, base `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`).

Both Fixes repaired by one mechanism: `joinContextFor` takes optional `joinStage` and halts `INVALID_HANDOFF` when `joinStage === "draft" && (config === null || config.worker.runtime !== "emdash")`, before registry/account resolution and `runHubCheck`. Covers A's F1 (null join → create path silently accepting `join_stage`) and B's F1 (hub-check fetches preceding rejection). `runJoinBringUp`'s internal guards remain for its direct contract; `runPrep`/`runGoLive` cannot receive the flag (their handoff branches reject it). New tests prove `INVALID_HANDOFF` with an empty request log on static hub, unrecorded emdash/static hubs, and missing config.

No defect introduced by the repair diff. A's N1 stands as deferred.

Rerun evidence on `a35990698` (code changed since prior green runs): `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 251 pass / 0 fail (183s); `bun run hooks:parity` — 17/0; `bun run contracts:verify` — ok; `bun run hooks:selftest` — 2059/0 (88s). `framework:verify` green on this head in `implementation/checkfix-merge-verify.log` (check.fix pass).

Verdict: **ready**.
