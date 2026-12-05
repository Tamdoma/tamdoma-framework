# Sub-brief U3 — deploy-edge-report: wiring, carrier, reply, shutdown, docs

Leaf: deploy-edge-report. You implement unit U3 of the plan. Creation commit: 79e2d77990 (your worktree HEAD). Units U1 (contracts+schema) and U2 (the edge-check module) have already landed in your worktree: `EdgeCheck`/`SiteDeployOutcome`/`EdgeProbeRecord` exist in `scripts/libraries/contracts.ts`, the schema accepts `edge_check`, and `subroutines/validation/edge-check/index.ts` exports `checkEdge` and `edgeFailureSummary`.

## 1. Goal

Wire the edge check into the three satellite deploy paths, carry this run's edge result to the network reply, drop the field in shutdown, and update the named docs. Plan decisions D6, D7, D8, D10, D12.

## 2. Numbered acceptance criteria

The committed red-first tests are the exact contract — read each before touching its lane (all live in your checkout already):

1. **deploy-core.ts** — the edge check runs and is recorded exactly when liveness runs:
   - `finishLivenessFollowUp`: after `checkLiveness`/`checkUrlSmoke`, run `checkEdge({ domain: run.domain, apexAddresses: addresses, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun })` and spread the result as `edge_check` into the rebuilt log. Its return becomes `{ log, edge }` with edge non-null.
   - `finishActivatedDeploy`: inside the `!recorded` branch only, run the same `checkEdge` call beside the liveness/smoke calls and pass it into `makeDeployLog`. When `recorded` is true the edge is null. Its return becomes `{ log, edge }`.
   - The plain path at the bottom of `runSingleSiteDeploy` (the one ending in `makeDeployLog` after `checkLiveness`): same `checkEdge` call, passed into `makeDeployLog`.
   - `maybeHashIdenticalUpdate` runs nothing new.
   - `makeDeployLog` in `subroutines/validation/post-deploy/index.ts` gains a sixth parameter `edgeCheck: EdgeCheck` written into the log as `edge_check`.
   - `runSingleSiteDeploy`'s return type becomes `Promise<SiteDeployOutcome>` (`SiteDeployOutcome = { log: DeployLog; edge: EdgeCheck | null }` — already in contracts): `edge` is this run's check value or null when the check did not run (hash-identical return, `recorded` true finish). Every internal `return log` / `return await finish…` adapts. `runPerSiteDeploy` keeps returning `Promise<DeployLog>` by unwrapping `.log` — its callers (`run-per-site.ts`, the render fixture, tests) are unchanged.
   - `reconcilePendingSite`'s return type becomes `Promise<{ result: "finished" | "reset" | "cleaned"; edge: EdgeCheck | null }>`: non-null edge only when `finishActivatedDeploy` ran the check; null on reset/cleaned/recorded-true finish. Its only production caller is `run-network.ts`.
   - Every single-site success `writeLogFacts` body (in `finishLivenessFollowUp`, in `finishActivatedDeploy`, in the plain path — NOT the hash-identical early return, whose edge is null anyway) gains the conditional line: when this run's edge is non-null and `edgeFailureSummary(edge)` returns non-null, the body becomes `DONE\nLog: ${deployLogPath}\nEdge: ${run.domain} ${summary}\n`. Exact test: `deploy-core.test.ts` `single-site deploy reply names a failing edge and omits a passing one` — a default-fake deploy (200 everywhere) must write a line containing `Edge: site-1.example.test` and `http 200`; a deploy programmed passing writes no `Edge:` line.

2. **run-network.ts** — failing edges are named on this run's success lines only:
   - `SiteOutcome` gains `edge: EdgeCheck | null` (or the rendering reads it — your choice, keep it simple).
   - In the reconcile loop, capture the destructured edge: a `finished` result with non-null edge is stored in a `Map<string, EdgeCheck>` keyed by site id.
   - In the site loop, `runSingleSiteDeploy` now returns `{ log, edge }`; the pushed `deployed` outcome carries `outcome.edge`.
   - The `already_deployed` outcome line merges the reconcile map's edge for that site when present (the reconcile finish is what made the site already_deployed).
   - Line rendering at the bottom: after the existing line construction, when the outcome's edge is non-null and `edgeFailureSummary` returns non-null, append ` (edge: <summary>)` inside the parenthetical — the exact line shape the tests pin: `site-2: deployed (edge: http 200; www 200)` and `site-1: already_deployed (edge: http 200; www 200)`. Passing/skipped/null edges add nothing: the plain lines `site-1: deployed` and `site-1: already_deployed` stay byte-exact.
   - Exact tests: `network-deploy.test.ts` `reply lines name only failing edges this run checked` and `a hash-identical redeploy prints no edge line even when the stored log holds a failing edge`; `redeploy-reconcile.test.ts` `a reconcile finishing an unrecorded log names its failing edge, keeping already_deployed` and `a reconcile finishing a fully recorded log prints no edge line`.
   - IMPORTANT rendering detail: the existing construction is `${outcome.site_id}: ${outcome.status}${outcome.reason === null ? "" : " (" + outcome.reason + ")"}`. These outcomes have null reason, so the edge suffix must produce `(edge: ...)` as the parenthetical. Structure it so a non-null reason would still compose sensibly, but do not overbuild.

3. **shutdown-core.ts** — the rewritten log drops the field: destructure `edge_check` off the receipt spread in the `rewritten` construction (`const { edge_check: _dropped, ...receiptBase } = receipt` or equivalent at the object literal), so a receipt holding it rewrites without it. Nothing else changes. Exact test: `shutdown-core.test.ts` `shutdown over a receipt holding edge_check writes a log without it`.

4. **Docs** (plan D12 — one line each, matching existing style):
   - `.claude/skills/dev-cf-pages-deploy/SKILL.md`: add one row to the `## Subroutines` table for `validation/edge-check` mirroring the existing rows (read `subroutines/validation/edge-check.md` for the one-line description), and in `## Handoff Requirements` note the conditional `Edge:` line.
   - `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`: the success-path sentence in section around line 23 gains the edge record beside liveness and smoke (one clause — every satellite success path also records `edge_check`; reply lines name failing edges).
   - `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`: one clause in the pipeline paragraph naming the failing-edge reply suffix.

5. **Pitch deploys unchanged**: `runPerPitchDeploy` never calls `checkEdge` — verify the pitch test passes as-is.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — the three liveness call sites (lines ~397 `finishLivenessFollowUp`, ~489 `finishActivatedDeploy`, ~606 plain path), `maybeHashIdenticalUpdate`, `reconcilePendingSite` (~695), `writeLogFacts` calls
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — reconcile loop, site loop, line rendering at the bottom
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check/index.ts` — the `checkEdge`/`edgeFailureSummary` signatures you consume
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` — `makeDeployLog`
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` — the receipt spread (~line 226)
- The test files: `test/deploy-core.test.ts` (`a whole deploy with a failing edge still writes its log and ends live`, `single-site deploy reply names a failing edge and omits a passing one`, the extended dry-run/skip/follow-up/success/pitch cases), `test/network-deploy.test.ts` (two edge cases near `reply lines`), `test/redeploy-reconcile.test.ts` (two reconcile edge cases), `test/shutdown-core.test.ts` (the drop case). These pin exact strings — read before writing reply code.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns exactly: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts`, `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts`, `.claude/skills/dev-cf-pages-deploy/SKILL.md`, `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`, `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`.
- Chunks that must land first: U1 + U2 (already in your checkout).
- No shared test resource.
- Interfaces available: `checkEdge(input: { domain, apexAddresses, config, skipLiveness?, dryRun? }): Promise<EdgeCheck>`, `edgeFailureSummary(edge: EdgeCheck): string | null` from `../subroutines/validation/edge-check` (import path mirrors the liveness import in deploy-core); `SiteDeployOutcome`, `EdgeCheck` from `./libraries/contracts`.

## 5. Do-not, reasons and exceptions

- Do not edit ANY test file — not `deploy-core.test.ts`, `network-deploy.test.ts`, `redeploy-reconcile.test.ts`, `shutdown-core.test.ts`, `offline-cloudflare/index.ts`, none. The tests are committed and locked; a test that stays red once your implementation is correct is a mismatch returned to the plan author with evidence, never a test fix. Exception: none.
- Do not change the `recorded` guard, the smoke skip handling, or any existing control flow beyond the additions — the brief locks behavior preservation for every path. Exception: the return-shape changes the plan mandates.
- Do not print edge text for skipped edges, failing deploys, not_ready outcomes, hash-identical updates, or recorded-true finishes. Exception: none.
- Do not run `checkEdge` in `runPerPitchDeploy` or shutdown. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from the plan author authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 79e2d77990` and make the unit's returned commit once, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers a seat's command. No exception.

## 6. Ordered steps

1. Read the pinned test cases in all four test files; extract exact strings.
2. `post-deploy/index.ts`: `makeDeployLog` sixth parameter.
3. `deploy-core.ts`: the three call sites, return shapes, conditional `Edge:` lines.
4. `run-network.ts`: edge capture, outcome carrying, line rendering.
5. `shutdown-core.ts`: the drop.
6. Run the targeted commands below; iterate until green.
7. Docs (criterion 4).
8. Commit only the owned files.

Advisory size: 7 files, under 40 turns. The network/reconcile tests are slow (spawned runs, ~10-20s each file) — run the fast files while iterating and the slow ones when the fast ones are green.

## 7. Commands

Fast iteration:
```
akrogon run-check --name u3-fast -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts
```
Slow proof (run before returning, must be green):
```
akrogon run-check --name u3-slow -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
```
Install dependencies in your worktree first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Note: `deploy-core.test.ts` contains pre-existing red-now cases beyond this leaf (check: the whole file was green at baseline except the edge assertions — everything red must be an edge_check assertion; if a non-edge test fails, that is a mismatch — return it).

## 8. Done-when, evidence and report

Done when: both commands green, docs updated, one commit on top of 79e2d77990 in your worktree, clean worktree. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines; at most a short excerpt pasted in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
