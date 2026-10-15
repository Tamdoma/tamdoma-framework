# Review B: nav-proof

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`
Reviewed head: `f8eb704dfcc899371675a1056c933068ca0c9b4d`
Phase: initial `check.review`, 2026-10-14
Verdict: **fix**

Read brief, design, plan, implementation report, reference index, renderer SKILL.md, affected test code, focused page-measure implementations, production capture conventions, rendered-review gate and akrogon test-file classifier. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No AREA.md changes. No documented behavior changed.

## Fixes

### F1: Required idle-host CPU proof is missing

Source: brief criterion 5, standing design's cost-proof rule, and plan D11 explicitly require one timed three-file invocation with host load below 4. The implementation report instead records load 9–24 and calls all criteria verified. The current review run independently passes at 70.661 CPU-s but starts at load 8.11, so it also cannot supply the required idle-host evidence.

Consequence today: the acceptance measurement has not been performed under its specified conditions. A busy-host result cannot replace the agreed proof merely because it is below budget.

Repair: run the exact planned `akrogon run-check --name nav-proof-cpu -- bash -c 'time bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts'` when the recorded load is below 4. Preserve command, load, log and user+sys total in the report. Do not add throttles or locks. Until then mark criterion 5 unverified.

### F2: Planned deliberate-break proof is absent for two rewritten suites

Source: standing design requires a deliberate break turning each rewritten test red. Plan W1 U2 explicitly requires chrome-copy's target-selection, peer-rewrite and rerender-byte breaks against its own rewritten suite. U3 requires contact-page's rerender-byte break against its own suite. All saved criterion-3 logs (`check-break-targets-1792005030248-119267.log`, `check-break-peer-rewrite-1792005164328-400959.log`, `check-break-rerender-hash-1792005173931-409493.log`) execute only site-nav-e2e.test.ts, and the report records no corresponding chrome-copy/contact-page break results.

Consequence today: both suites pass, but the required evidence that their changed rerender assertions detect the regressions is missing. Site-nav executing its assertions cannot prove the independent assertions in these rewritten suites.

Repair: perform the planned three chrome-copy breaks and contact-page nondeterminism break through `akrogon run-check`, preserve each command and failing assertion, revert each break, then record green runs of the restored suites. Existing tests and proof commands already exist. No new proof machinery is needed.

## Verification

- Existing `akrogon verify` cheap result is green on the reviewed head; inspected `implementation/check-cheap-1792005318955-508347.log`. No runner configuration, skipped tests or filters changed. No reason to repeat that check.
- Review setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0.
- Current live browser/render proof: `akrogon run-check --name nav-proof-review-B -- bash -c 'uptime; time bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts'`, exit 0. Run `729fe9fb-8244-4b6d-bdca-9e474f53b437`; log `implementation/check-nav-proof-review-B-1792005463513-662428.log`. Seven tests pass, 636 assertions, 28.714 seconds wall, 56.519 user + 14.142 sys = 70.661 CPU-s. Starting load 8.11.
- Current site-nav outer assertions require every cap.* and ix.* ID on all ten sites, including anchor, and variant/mix checks require all assigned values. Focused operations retain the actual browser measurement boundary. Gate still hash-binds generated manifests and exercises both named negatives.
- Saved nav-property deliberate-break logs support criterion 1. Saved site-nav target/peer/hash break logs support criterion 3 on that suite. F2 names the remaining planned suite-specific proof.
- Static render accounting: site-nav lines 479/529 = ALL_SITES then site-1; chrome-copy lines 455/503 = SITES then site-1; contact-page lines 275/295 = AFFECTED then site-1. No extra render call remains. Criterion 4 matches the plan.
- No code edits or commits during review. Worktree clean at review start and after the live run.

## Test-Change trailers

All five changed files match the `test` path-segment rule in akrogon `src/test-files.ts`. Every changed old test file has a trailer. Listed below with its source assessment:

- `19622878a`: `Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts nav-proof rewrite: focused five-fact capture + bounded rerender (brief criteria 1-4)` — supported by criteria 1–4 and design's focused-browser/bounded-rerender decisions.
- `19622878a`: `Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts nav-proof rewrite: expected check-id table updated for focused capture` — supported by plan D4/D8 and criterion 4. Site-1 still guards deterministic rerendering, while all per-site nav assertions remain.
- `278c1ea41`: `Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts nav-proof rewrite: bounded single-site rerender (brief criteria 3-4)` — supported by criteria 3–4 and plan D5.
- `278c1ea41`: `Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts nav-proof rewrite: expected check-id table updated for bounded rerender` — supported by plan D5/D8. Site-1 remains the deterministic-rerender check; peer and target assertions remain.
- `f8eb704df`: `Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts nav-proof rewrite: bounded single-site rerender + peer untouched assertion (brief criteria 3-4)` — supported by criteria 3–4 and plan D6.

The removed repeated rerender hash assertions are an approved batch reduction, with the retained site-1 hash assertion in each suite covering the same shared-renderer nondeterminism mechanism. No test of prose wording was added.

## Nits and operator actions

None. Both findings concern required proof using existing commands, not operator permissions or new machinery.

## check.repair B — 2026-10-14: F2 proof completion

Code head remains `f8eb704dfcc899371675a1056c933068ca0c9b4d`. No permanent code changes or commits were needed. Each temporary mutation was restored in a Python `finally` block, preserving the original file bytes. All commands below ran in the leaf worktree; no external live resources or grants were needed.

| Proof | Command | Temporary mutation | Observed result / saved log |
|---|---|---|---|
| chrome target selection | `akrogon run-check --name repair-B-chrome-targets -- bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` | In render-sites.ts, replace `siteIds ?? affectedSites(ledger, config)` with `config.sites.map((site) => site.site_id)` | exit 1, `ASSERT rerender.targets`, returned all five sites; `implementation/check-repair-B-chrome-targets-1792005541266-750836.log` |
| chrome peer rewrite | `akrogon run-check --name repair-B-chrome-peer-assert -- bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` | Before renderSites returns its summary, on a single-site request write marker.txt into site-5 dist | exit 1, `ASSERT peer.readonly: site-5 touched`; `implementation/check-repair-B-chrome-peer-assert-1792005572450-811321.log` |
| chrome nondeterminism | `akrogon run-check --name repair-B-chrome-hash -- bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` | Prefix frozen render.js page HTML with a `Date.now()` comment | exit 1, `ASSERT rerender.hash:site-1`; `implementation/check-repair-B-chrome-hash-1792005585618-818852.log` |
| contact nondeterminism | `akrogon run-check --name repair-B-contact-hash -- bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` | Same HTML timestamp mutation | exit 1 at contact-page-e2e.test.ts:300, site-1 rerender dist hash differs; `implementation/check-repair-B-contact-hash-1792005594404-822691.log` |

An earlier peer mutation at renderSites entry also went red, but at the network comparison's `site-5:dist_tree_hash` gate, before the intended assertion. It is preserved separately in `implementation/check-repair-B-chrome-peer-1792005555912-785265.log`; the later placement above proves the specific peer assertion.

F2 is resolved: after restoring every mutation, `akrogon run-check --name repair-B-restored -- bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` exited 0, six tests passed, 486 assertions, 33.45 seconds. Log: `implementation/check-repair-B-restored-1792005631985-836020.log`. No expectations, tests, helpers or product code were changed permanently.

F1 remains unverified pending the required idle-host measurement. This supersedes the original report's “Unverified criteria: None” claim. Load samples so far: 7.24 at 21:18:33, 16.48 at 21:19:15, 12.46 at 21:19:54, 26.76 at 21:21:15 (Europe/Zagreb). No throttling or other runs were changed.

## check.repair B disposition — 2026-10-14

F2 repaired by executing the four planned deliberate-break proofs and restored green run above. No commits: only evidence artifacts changed in the authoritative leaf directory. No product/test changes remain in the worktree. Existing green site-nav proof remains applicable because neither that suite nor its dependencies changed permanently. No akrogon verify or merge checks were rerun.

F1 remains open. Further host-load samples were 17.11 at 21:22:22 and 18.04 at 21:23:23 (Europe/Zagreb). The busy-host 70.661 CPU-s result remains evidence of that specific run, not acceptance of the required idle-host criterion. No CPU caps, locks, selectors, longer timeouts or reduced parallelism were introduced.

### Operator actions

**F1 / idle-host window** — Owner: operator coordinating concurrent host workloads. Identity used: local `ivan`, nav-proof slot B. Attempted operation: obtain the plan D11 precondition for `nav-proof-cpu` by sampling `uptime` while completing all other repair work. Observed blocker: one-minute load never below 4; samples range from 7.24 to 26.76 over this pass, with latest 18.04. This is a resource precondition failure, not a credential/permission error. No idle-host acceptance run was claimed or started under a false precondition. Other active workloads are outside this leaf's scope and were not stopped or modified.

Exact next action: allow the concurrent workloads to finish or arrange an idle host window, confirm `uptime` reports one-minute load below 4, then resume `check-issue nav-proof slot=B phase=check.repair leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/render-browser/nav-proof` to run the exact D11 command and record load plus user+sys <= 200. This action gates done-criterion 5 and merge. No doable code Fix or Handed to A item remains.

## check.repair B retry — 2026-10-14 21:29:50 Europe/Zagreb

Reviewed head remains `f8eb704dfcc899371675a1056c933068ca0c9b4d`; worktree is clean. `uptime` reports one-minute load 31.40 (five-minute 19.84, fifteen-minute 19.58), so the required below-4 precondition for F1 is still unavailable. No acceptance run was started and no completed proof was repeated. F2 remains resolved with its prior red/green evidence. The existing F1 operator action remains open: arrange an idle-host window, confirm one-minute load below 4, then resume this repair pass for the exact D11 CPU proof. No code or test changes, commits, or new operator actions.

## check.repair B completed — 2026-10-14

Head: `f8eb704dfcc899371675a1056c933068ca0c9b4d`. Re-read brief criterion 5, plan D11 and criterion-5 proof row, and design's updated cost-proof rule after the operator's 21:31 contract change. The idle-host precondition is removed; a complete green run under the cap passes at any recorded load.

F1 resolved under the updated contract. At 21:34:29 Europe/Zagreb, `uptime` recorded one-minute load **27.65** (five-minute 27.03, fifteen-minute 22.84). Ran exactly:

```sh
akrogon run-check --name nav-proof-cpu -- bash -c 'time bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts'
```

Run `0f32899b-f625-46e2-9915-005c778d2a31`, log `implementation/check-nav-proof-cpu-1792006500869-2338933.log`. Exit 0, **7 pass / 0 fail / 636 assertions**. Bash time: **31.561 seconds real, 61.856 user + 15.345 sys = 77.201 CPU-s**, below **200 CPU-s**. No over-cap retry is needed. This current result supersedes the earlier F1 pending/blocked disposition and the idle-window operator action is closed.

F2 remains resolved by the four deliberate-break reds and restored-suite green documented above. All five done-criteria now have the required evidence. No Fix, operator action, Handed to A item or reusable B Nit remains. No permanent code changes, new tests, commits or temporary helper files were needed. Worktree remains clean on the reviewed head. Existing cheap verification remains applicable; neither `akrogon verify` nor merge checks were rerun in check.repair. Ready to move to merge.

## Merge B — 2026-10-14

Attempt: `6d47b21b-57bc-413e-aa74-75d04886ec36`. Command-applied rebase target: `0823424ea96e6b55165a76c9be95a7f5020c87f8`. Prior reviewed head: `f8eb704dfcc899371675a1056c933068ca0c9b4d`. Rebased/tested top: `a00682df50740f691b52f4aa9c12c455a35d0df2`.

`git range-diff 3008d9008bf73b20cba2d208b96dd3b945db2534..f8eb704dfcc899371675a1056c933068ca0c9b4d 0823424ea96e6b55165a76c9be95a7f5020c87f8..a00682df50740f691b52f4aa9c12c455a35d0df2` shows all three commits unchanged (`=`), mapped to 548d922b7, db784065c and a00682df5. No conflicts or mechanical repairs. Worktree clean.

`akrogon verify --attempt 6d47b21b-57bc-413e-aa74-75d04886ec36` exited 0: `verify merge a00682df50740f691b52f4aa9c12c455a35d0df2: green`. Runs: outer `137a93e8-6278-41c3-9049-a4eb3f1335e5`, merge check `f7626be3-b415-47a1-962f-ff01c6429d30`. Setup log: `implementation/check-setup-1792007491943-3810582.log`. Full merge-check log: `implementation/check-verify-1792007866526-3810582.log`. Configured full framework verification passed; no configured advisory failures. Existing lint warnings/infos are non-failing and outside this leaf's changes.

`akrogon phase nav-proof merged --slot B --check --attempt 6d47b21b-57bc-413e-aa74-75d04886ec36` returned `ok`. Completion context gathered: test-cpu EPIC.md and all eleven leaf briefs under that epic. No open Fix or operator action remains.
