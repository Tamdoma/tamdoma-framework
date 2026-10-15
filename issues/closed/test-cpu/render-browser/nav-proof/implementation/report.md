# Implementation report: nav-proof

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534` (origin/main at refresh; rebase was a no-op).
Head: `f8eb704dfcc899371675a1056c933068ca0c9b4d`.

## Changed files and reasons

| File | Commit | Change |
|---|---|---|
| `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` | `19622878a` | Stage 6: `captureSite` replaced by five focused `page-measure.mjs` ops per site (`captureMenuOpen` 390, `measureHeaderFit` 1440 + folded `overflow_x_px` eval, `measureHeaderFit` 1024, `captureScrolled`, `captureAnchor`), one `launchIsolatedBrowser`, one `openCaseBrowser` per site, lean manifest + measured_json written locally, no PNGs. Stage 5: bounded `renderSites(["site-1"])` with targets/hash/peer asserts. Stage 8 evidence `capture_path` points at measured_json. |
| `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` | `19622878a` | Expected-id table updated (`rerender.targets` asserted; `rerender.hash` narrowed to site-1). |
| `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts` | `278c1ea41` | Second `renderSites` call bound to `["site-1"]` with targets/hash asserts; four-site hash loop removed. |
| `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` | `278c1ea41` | Expected ids updated (`rerender.targets` added; only `rerender.hash:site-1`). |
| `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` | `f8eb704df` | Second `renderSites` bound to `["site-1"]`; site-5 untouched tree assertion added. |

No product files changed. Doc checklist: no agent or human doc is affected — the three suites are self-describing and no doc names per-test facts.

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` (leaf worktree) — ok.
- `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` (worker u1) — pass, child `checks 404 all_pass=true`, 21.5 s wall.
- `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` (worker u2) — pass, child 161 checks, 15.2 s.
- `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` (worker u3) — 5 pass 0 fail, 23.7 s.
- Lane green run after cherry-picks: all three files, 7 pass / 0 fail / 636 expects, 41.6 s wall.
- `akrogon verify` on `f8eb704df` — `verify leaf: green` (cheap lane receipt `implementation/check-cheap-1792005318955-508347.log`).

## Deliberate-break evidence (criterion 1 and 3)

Each: patch → `akrogon run-check --name break-<n> -- bun test <file>` → red → `git restore`. Runs on commits `f8eb704df`.

| Property | Patch (reverted) | Result |
|---|---|---|
| menu open 390 | `render.js`: `site-menu`→`site-xenu` | red — `blepsis click … Element not found: details.site-menu > summary`, run aborts |
| menu open 390 (2nd break, JS swallow) | `render.js`: `onclick="event.preventDefault()"` on summary | red — `ASSERT cap.menu_open:site-*` |
| header fit 1440 | `render.js`: nav ul `flex-direction: column` | red — `ASSERT cap.header_1440:site-*` (first variant `flex-wrap: wrap` was green — recorded; column layout is the effective break) |
| header fit 1024 | `render.js`: breakpoints `70rem`→`60rem` | red — `ASSERT cap.header_1024:site-*` |
| pinned after scroll | `render.js`: `position: sticky`→`static` | red — `ASSERT cap.scrolled:site-*` |
| anchor clearance | `render.js`: `scroll-margin-top`→`0` | red — `ASSERT cap.anchor:site-*` |
| home overflow 1440 | `render.js`: `.container` → `width: 3000px` | red — `ASSERT cap.overflow_x:site-*` |
| JS interaction (Escape) | `render.js`: Escape handler → `if (true) return;` | red — `ASSERT ix.escape:site-*` |
| no-JS interaction | `render.js`: `<noscript><style>details.site-menu{display:none}</style></noscript>` before menu | red — JS-off Playwright click times out, run aborts (menu unreachable without JS) |
| target selection | `render-sites.ts`: `targets` ignores `siteIds` | red — `ASSERT rerender.targets` (rerendered all 10 sites) |
| untouched peer | `render-sites.ts`: writes marker.txt into site-7 dist on single-site rerender | red — `ASSERT peer.readonly` |
| rerender bytes | `render.js`: emits `<!-- Date.now() -->` | red — `ASSERT rerender.hash:site-1` |

## Criterion map

1. All nine nav properties red on a dedicated break (table above), each reverted after. ✓
2. Every assigned `header_nav`/`header_behaviour`/`mobile_menu` value measured in a real browser: `cap.*` checks exist for all 10 sites covering all three header_nav modules, all three behaviours, all three menus; green run `checks 404 all_pass=true`. ✓
3. `rerender.targets`, `peer.readonly`, `rerender.hash:site-1` all proven red on their breaks. ✓
4. `grep -n 'renderSites('` on the three files: site-nav `ALL_SITES` ×1 + `["site-1"]` ×1; chrome-copy `SITES` ×1 + `["site-1"]` ×1; contact-page `[...AFFECTED]` ×1 + `["site-1"]` ×1. Each fixture site renders once plus the criterion-3 rerenders. ✓
5. Exact D11 three-file invocation on the final head: **7 pass / 0 fail**, `real 31.561s user 61.856s sys 15.345s` → **77.201 CPU-s ≤ 200** (baseline 567). Starting one-minute host load **27.65**, recorded at 21:34:29 Europe/Zagreb. Current contract permits any recorded load. Log: `implementation/check-nav-proof-cpu-1792006500869-2338933.log`. ✓

## Limitations

- `cap.anchor` is skipped per site only when the longest page has no `h2[id]`; all 10 fixture sites produced one (worker u1 limitation, matches product semantics).
- The `ix.jsoff` break shows the property red via click timeout rather than a named check line: without JS the menu has no click target, so Playwright's click cannot complete — the regression is caught either way.
- Criterion 5 measured at recorded load 27.65, permitted by the current contract.

## Unverified criteria

None.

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
