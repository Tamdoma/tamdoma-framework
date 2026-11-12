# review-A — predeploy-replan-route (initial check.review)

Base reviewed: `46f03ccc3a`. Head reviewed: `1d3e01ab8b` (plus test commit `cdd2673241`).
Verdict: **fix** — 3 Fixes, 5 Nits.

Verification: `bun test .claude/skills/arch-plan-satellite-network/test/` 254/0, `.claude/skills/write-satellite-content/test/` 833/0, `akrogon verify` green on `1d3e01ab8b`; criterion proofs c1–c11 each exit 0 (`implementation/check-replan-c1..11-*.log`).

## Fixes

### F1 — `--preview` error path appends a `network-plan` failed ledger entry

`runPlan`'s `catch` calls `appendPlanEntries(ledgerPath, [entryFor('failed', ...)])` unconditionally, including when `cli.preview === true` and the error came from `planSites` or `planPreviewReport`. Source: a real user action — `network-plan.ts ... --preview` on a network whose fresh route halts inside the calculation (`PLAN_FIT_MISSING` on an unfitted network, a too-small pool's draw failure, `PLAN_PEER_INPUT_MISSING`, `PLAN_UPDATE_INPUT_REFUSED`). All are reachable content states, not handcrafted inputs. Consequence today: a read-only preview writes a `failed` phase-log entry the real run never made, contradicting the brief's preview contract ("prints what would change and writes nothing") and the c2 assertion "the preview leaves the ledger byte-identical", which only covers the success path. Fix: skip the failed-entry append under `cli.preview === true`.

### F2 — `choices-delete` runs on the live update route and destroys the open cycle's records

Commit boundary 3 (`rmSync(<site>/04-content/update-choices)`) runs for `affected` sites on every writing commit, including a live network's update run. Design and plan scope the delete to the fresh route ("the replan drops … update-choices"). Source: a real build — any `network-plan` update run on a live network with an open cycle whose sites hold `04-content/update-choices/<cycleId>/*.json` (the files seedEarlyRecords and real update cycles write). Consequence today: the update path deletes the outcome/choice files of the very cycle it applies — data loss of recorded update history the route keeps, and the files content-prep's `planRun` (`choiceDeletes`/`ledgerOps`) reads. c8 does not cover `update-choices`, so no test caught it. Fix: run the delete only on the fresh route (`!live.live`).

### F3 — `content redo:` forecast binds the recorded plan files, not the staged plan

`planPreviewReport` calls `forecastContent(networkId, { planRoot: stageDir, ledger: proposedLedger })`, but only personas exist under `stageDir` (the generator writes them); the five pass-2 `StagedFile`s (sitemap, schema, link-plan, dilutors, slot-plan) live only in memory. `planFile` therefore resolves recorded artifact versions of sitemap/link-plan/dilutors/persona inputs, so `planRun` inside `forecastContent` computes emit/delete lists against the *old* plan, not the proposed one. Source: a real user action — `--preview` after a pool or record change that moves drawn pages (the preview's primary use). Consequence today: the `content redo:` section reports prep work for the pre-replan plan while `pages:` shows the new one — an inconsistent report whose emit/delete lists are substantively wrong; the tests assert only the section's presence (`emit`/`delete` literals), never its correctness. Fix: write each staged file's bytes under `join(stageDir, relative(artifactRoot, file.absPath))` before the forecast call so `planRoot` overrides resolve.

## Nits

- **N1** — `planPreviewReport` wraps `siteAddress` in `try/catch -> '<invalid>'`; the pass-1 pre-scan halts `LEDGER_DOMAIN_NAME_INVALID` before the report can run, so the catch is unreachable dead code that also swallows the typed halt. Deferred: harmless today. Promotion: any path where the report runs without the pre-scan.
- **N2** — `links waiting:` prints only the stale axis name (`config`/`citations`/`pages`), not the link set. The section name overpromises vs the brief's "lists the links waiting for a fix". Deferred: the axis conveys the refusal class and `content redo` names the affected paths. Promotion: a user complaint or a criterion naming per-link detail.
- **N3** — a recorded corrupt `persona.json` makes the preview throw a raw `SyntaxError` while a writing run would simply overwrite it (fresh route never parses recorded persona bytes). Divergence in error quality only.
- **N4** — `--now --preview` parses `now='true'` (valueless-flag rule); old parser had the same malformed-arg class (`now='--preview'`). Pre-existing, unchanged severity.
- **N5** — init's new canonical `satellite-network-config.json` write runs only on the fresh-init path; a ledger-exists rerun does not republish it. Pre-existing shape, same class as ledger repair.

No AREA.md files in the diff. SKILL.md updated for the route, commit order, `--preview` and refusal; `runbook.md` does not mention `network-plan.ts`, so no documented behavior elsewhere changed. `learnings/LESSONS.md` untouched.
