# Design: update-replay

## Binding decisions, verbatim

### Chart destination (satellite-update-loop)
"An operator can turn an approved maintenance suggestion for a live satellite site into a new or refreshed page, rebuild that site with its pinned renderer version, pass the final-byte audit and the operator gate, and redeploy, without touching the other sites or hand-editing the ledger."

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Accepted rebuttal points (slots/update-loop-merged.md "Rebuttal disposition")
D1-D7 as recorded there. This leaf proves D1 (peer preservation), D2 (old pin), D3 (two quarters, changed body with the same URL), D5 (failure after activation), D6 (discard) and D7 (zero, multiple pages, multiple ideas on one page) on one run.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- Subscription only. Every worker session runs on the logged-in subscription, with no API key.
- 2026-09-29, speed override (operator: "fix it and make it run faster", "only test what needs to be tested to pass and build upon the previous run"; watcher under the operator's replacement authority). Planning starts before live-replay merges. Implement merges main once live-replay has merged, to get `satellite-replay-consumer.ts`. Small defects the replay finds are fixed in this branch with a test and recorded in implementation/report.md. This amends "Any producer change" below. A gate check that the generator cannot satisfy at the fixture's scale, or whose verdict depends on an arbitrary measurement point, is calibrated to its intent in this branch with a test. After a failure the run resumes from the failed stage and never restarts from scratch. An offline check reports every failure in one pass before any rebuild. Only a defect needing a design change stops the run.
- 2026-09-29, operator approval: "let's skip this. I'll test this live and then report issues. Make it merged." The leaf merges with the replay code, tests and fixes landed (U1-U5, run fixes 1-2) and no completed replay run. The last run failed at first-build with "session-trace: missing posttool capture". The operator tests the update loop live and reports issues as new leaves.

### Excluded here
- Any producer change. A failure found by the replay is a defect in the owning leaf (cadence-apply, update-discard, or a leaf this chart amended: research-pools, plan-script, content-batch, satellite-build, satellite-review, blueprint-route, live-replay and phase-advance), fixed there.
- The first-build replay and the planted content fault: live-replay.
- The consumer, fixture seeding and fetch trap: live-replay's shared module. The offline Cloudflare seam and the transport: blueprint-route.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- The redeploy is a user-visible flow, so criterion 9 is a live end-to-end run with a Playwright trace artifact.
- Auth is never mocked in the live step. The offline run replaces every Cloudflare boundary (wrangler binary, REST, DNS, liveness) through blueprint-route's seam and proves no real call left the machine. Account values still resolve through `readSecret` (env-resolver.ts:5-8).
- Secrets are only in the consumer's gitignored `.env`, referenced by the hosting entry's variable names.
- Human gates are passed by the real admin scripts under the operator's launch authorization (brief criterion 2).
- Negative and edge cases are criteria 5, 7 and 8 and the rejected ideas in criterion 4.

## Leaf architecture
Evidence at HEAD e12399723.

**Owned:**
- `.claude/workflow/scripts/run-satellite-update-replay.ts` and its package script.
- The replay's canned ideation fixtures and the live kill shim under `.claude/workflow/scripts/fixtures/satellite-update-replay/`.
- `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs` and the package script `test:e2e:satellite-update-replay`, beside live-replay's spec and script (live-replay design.md, "Owned" and "E2E"). It uses the same browser policy (browser-policy.ts:84-85) and `@playwright/test` 1.63.0 (package.json:124).
- The runbook's update-loop section with the run command and evidence location.

**Reuse:**
- `createReplayConsumer`, `seedFixtureNetwork` and `readTrapHits` from `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (live-replay).
- `installOfflineCloudflare`, `setOfflineControls`, `readOfflineWorkers` and `readOfflineCalls` from `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (blueprint-route). Its preload joins the trap preload in `BUN_OPTIONS` (`--preload <trap> --preload <seam>`).
- Sessions launch through batch-lane-trace's shared launcher.
- Hashing uses `treeHash` (satellite-build criterion 1).
- Ledger entries and `affectedSites` are read through the ledger module and plan-script.
- The replay starts every step through the operator entry points: `/admin-satellite-publish-cadence`, `/admin-satellite-approve` and `/admin-satellite-reject`, and runs `enter-blueprint.ts` exactly as each receipt says. It never calls a producer script directly and never writes the ledger.

**Checkpoints.** Each is a JSON file under the evidence directory:

```ts
interface Checkpoint {
  label: string;                   // e.g. 'before-cycle-1-cadence'
  intended_sites: string[];        // the cadence's processed sites for a cadence; otherwise affectedSites read before the operation starts
  sites: {
    site_id: string;
    tree_hash: string;             // site root excluding 09-maintenance/
    maintenance: Record<string, string>;  // relative path -> sha256 under 09-maintenance/
    ledger_entry_sha256: string;
    cycle_entry: CycleSite | null;
  }[];
}
```

Written before and after the first build, each cadence, each v2 run, the reject and the re-entered run. A cadence check allows only the cadence fields and files of brief criterion 3 for its processed sites and one new `update_cycles` entry. Every other operation's check compares the before and after checkpoints for every site outside that operation's `intended_sites`. The intended set is read before the operation, so a site that closed during it is still judged as intended.

**Renderer stability.** The check of brief criterion 6 runs `renderers/<version>/render.js` (satellite-build) on a temp copy, never on the consumer's site roots. It changes current code only in the consumer checkout.

**Offline seam.** One `installOfflineCloudflare` call per run, with an `OfflineWorld` of a zone per fixture site and one Worker per site with no deployment, and `OfflineControls` with a 200 liveness page per hostname. Criterion 8 changes only the controls through `setOfflineControls`: `kill_parent_after: 'versions deploy'`, then a 503 liveness answer, then the normal controls for the rerun. The simulated versions and deployments persist in the seam's state file throughout.

**Live step.**
- The live network is a second network in the consumer, seeded by `seedFixtureNetwork` with one site, the copied hosting entry and domain mode `existing` for `--hostname`.
- It uses the real `wrangler` pinned by dev-cf-pages-deploy (data/wrangler-version.txt, 4.54.0) and no offline preload.
- The kill shim is an executable `wrangler` placed first on PATH for the one forced-failure run. It runs the real binary with the same arguments and, when the subcommand is `versions deploy` and it exits 0, kills its parent process. That is a real process failure after activation, and production code is unchanged.
- The Playwright spec takes the live URL and expected text as arguments, asserts them and writes the trace to the evidence directory.
- Cleanup runs `wrangler delete --name <worker>` (wrangler 4.54.0 cli.js:274150) and records the output. The zone is the operator's and is left as it was.

**Exclusions:**
- No domain purchase and no registrar call. Every domain is adopted.
- No run on a 0.3.0 network beyond checking that the cadence leaves it on its old path.

**Dependencies:** blocked by cadence-apply, update-discard and live-replay. blueprint-route, the amended satellite-network-simplify leaves, phase-advance and batch-lane-trace come in through them.
