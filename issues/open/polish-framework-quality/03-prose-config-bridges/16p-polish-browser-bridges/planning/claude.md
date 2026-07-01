# Position

Independent planning position for `polish-browser-bridges`, written from `planning/plan.md` plus a live scan of the repo bridge trees and both global mirrors. The peer consultant file was not read.

Measured inventory: `.claude/browser-core/` scripts are six `.mjs` files totalling 4,068 lines — `cdp-core.mjs` at 2,172 is the leaf's monolith, `render.mjs` 1,137, `browser-core.mjs` 376 — plus unit tests (18 files / 1,395 lines), integration tests (4 / 393), and helpers; its `package.json` runs `node --test` with integration tests that `t.skip` without a live Chrome — a silent coverage gap to record as a baseline fact. `integrations/` holds `_internal` (7 TS / 775), lens + seo-spider (10 TS / 1,599, `seo-spider/shared.ts` 1,094), `verify.ts` 74, tests (6 TS / 1,982 + 7 fixtures), and 22 docs/config files. The global mirrors at `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` are 7 files / 1,963 lines each and **byte-identical to each other** — the mirror-parity contract currently holds; `browser-core.zip` (26,270 bytes, dated Jun 22) sits beside the folder (Apr 17) with unknown role.

The critical finding, answering the brief's Decision-Framing question (repo↔global relationship): **the global installs are stale builds of the repo scripts, not synchronized text.** Confirmed by direct comparison: global `cdp-core` is 1,072 lines vs repo 2,172; global `render` 463 vs 1,137; global `browser-core.mjs` 300 vs 376; the global `COMMAND_MAP` exposes 14 operations vs the repo's 26 (missing `set_geolocation` … `render_pdf`, 12 ops) — and **both claim version `0.4.0-phase-d`**, so version checks cannot detect the drift. The global SKILL.md still describes the engine as "(Playwright, internal)" although the repo switched to CDP in Phase C (`~/.claude/skills/browser-core/SKILL.md:58`). The propagation lane exists: `scripts/install.mjs` in repo browser-core is the sanctioned installer.

This forces the leaf's central fork, which I escalate rather than decide: **polish-then-reinstall vs document-drift.** Reinstalling the globals from the polished repo restores the intended relationship and fixes the phantom-version problem — but it *changes global behavior* (12 new operations appear, Playwright→CDP semantics), which collides with "identical CDP/rendering/integration behavior" if read as freezing the globals' current (stale) behavior, and with Decision 19's spirit read the other way. My recommendation to the operator: **reinstall**, because (a) the brief's mirror contract says mirrors end byte-identical and the sanctioned relationship is repo→install→global, (b) leaving knowingly stale builds under an identical version string is precisely the "incorrect documentation is worse than none" failure mode in executable form, and (c) the alternative (polishing the stale global copies as first-class text) would fork the codebase permanently. But it is a behavior change and needs the operator's explicit approval in plan synthesis; the position of record is: default document-drift, recommended reinstall.

The frozen map, confirmed live: the 26 `COMMAND_MAP` operation names — asserted as an exact set by `adapter.test.mjs:17–43`; engine values `'cdp' | 'render'`; per-kind `config.yaml` keys; `IntegrationKind` `http-runner|cli-shellout` and status `active|planned|disabled` (`integrations/_internal/config.ts:14`); the literal `cli.setup_doc === 'SETUP.md'` (`config.ts:107`); required http-runner commands `doctor/project/pull/resolve` (`integrations/verify.ts:49`); required cli-shellout files README/SETUP/config.yaml/secret-env.md (`:43`); env vars `BROWSER_CORE_QUIET`, `CDP_PORT_FILE`, `CDP_HOST`, `BROWSER_CORE_RUNTIME_DIR`, `CHROME_PATH`, `SEO_SPIDER_SSH_*`; NDJSON event names `render.start`/`render.ok` (`render.launch.test.mjs:34`); and the registry invariant `module.integration === dir slug` (`integrations/_internal/registry.ts:40`).

Code findings, dispositions:

- `cdp-core.mjs` carries 15 JSDoc `@type {any}` annotations (`:394–1966`) — typing them properly via JSDoc is Part I polish that `npm run typecheck` (tsc over jsconfig) verifies; no TS conversion (`.mjs` + jsconfig is this subsystem's established idiom; converting would be restructuring without need).
- Silent-catch cluster: `cdp-core.mjs:70`, `:566`, `:572`, `:1474`, `:1658`, `:1842`, `:1957`, a `.catch(() => ({}))` at `:564`, and the daemon probe with three swallowed catches in six lines surfacing only a generic error (`:1863–1876`); `render.mjs:389`, `:403`. All are error-path behavior (callers see specific fallback shapes); preserve semantics, add nothing louder — deferred-defect ledger with the daemon-probe error-detail loss flagged most prominently.
- `sleep` is duplicated between `cdp-core.mjs:290` and `render.mjs:64` even though render already imports from cdp-core (`:24`) — the leaf's cleanest one-line dedup, instrument: both test lanes.
- `waitForDevToolsActivePort` is a ~45-line triple-guard (`cdp-core.mjs:306`) — readability restructure candidate within the file; timing behavior frozen.
- Dead documented env var: `BROWSER_CORE_PROFILE_DIR` appears in SKILL.md (`:98`) but is read nowhere in the code — fact-preserving doc fix (remove from docs with the zero-reference evidence), applied to repo doc and both mirrors in the same pass.
- `render.mjs:341` hardcodes `ws://127.0.0.1` — correct (render owns its Chrome); add nothing, note in parity.
- Integrations: no `any`; `hyperframes/config.yaml:11` carries extra keys the validator silently accepts — document the validator's tolerance or record as deferred (changing the validator is behavior); `lens/config.yaml:11` ships placeholder `https://lens.example.com` in an active profile — flag to operator (config fact, not polish); `app-api-contract.md:14` embeds lens-specific endpoints inside the generic contract doc — Part II restructure (move to the lens folder's docs, pointer from the contract); `ssh.ts:181` calls `Bun.spawn` unguarded — intended (Bun-only), note-only.
- Repo SKILL.md's operation table lists 16 of 26 ops (`.claude/browser-core/SKILL.md:44`) — fact-preserving completion (doc catches up to code), the leaf's highest-value doc fix.

# Recommended Direction

1. Workstream A baselines all four lanes (`browser-core:test`, `browser-core:test-render`, `browser-core:install-verify`, `integrations:verify`), records environment-dependent results as baseline facts (including which integration tests skip without Chrome), diffs the two mirrors (expect identical), and produces the repo↔global staleness report (line counts, op-set diff, version-string collision) as the escalation artifact for the reinstall fork.
2. Workstream B polishes repo browser-core per Part I: JSDoc typing of the 15 `any`s with typecheck green; `sleep` dedup; `waitForDevToolsActivePort` restructure; op-table doc completion; dead-env-var doc fix; silent-catch semantics preserved and ledgered. Then integrations: Part I over `_internal` + verify.ts (frozen strings untouched), Part II over the 22 docs including the app-api-contract restructure.
3. Workstream C depends on the operator's fork verdict: if reinstall — polish repo first, run `install.mjs` into both mirrors, verify byte-identical mirrors and re-run install-verify; if document-drift — global copies get only the SKILL.md fact fixes that are true for the *installed* version (e.g., the Playwright label stays until reinstall since it describes the stale build's actual engine — verify before editing), applied identically to both mirrors with a final `diff -r`.
4. `browser-core.zip`: investigate role (compare contents against folder and against repo `install.mjs` packaging output); record disposition as a finding; no deletion without evidence.
5. All bridge code is warm (operator-invoked browsing sessions); the only perf item worth measuring is none found — state that no benchmark obligation triggered.

# Risks

- The reinstall fork is the leaf's governing risk either way: reinstalling changes global behavior mid-series; not reinstalling leaves the mirrors describing behavior their own code doesn't have, making the "docs match reality" goal literally unachievable for the stale copies. The fork must be settled at plan approval, not discovered during implementation.
- Global-mirror edits touch `~/.claude` and `~/.codex` — outside the repo, no git safety net. Every mirror edit pairs with an immediate cross-mirror diff, and the mirror-parity diff report is the acceptance instrument (Decision 14). Nothing under those roots gets git-initialized.
- The op-table doc completion must describe the **repo's** 26 ops in the repo SKILL.md but must NOT be copied to the global SKILL.md unless reinstall happens (the global build has 14) — the exact scenario where well-intentioned mirroring creates *worse* incorrectness. The plan needs a per-file truth-source rule: repo docs describe repo code; global docs describe installed code.
- The npm test lanes are environment-dependent (Chrome presence); a green run locally may mask integration coverage that CI never exercises. Baseline facts must name which tests actually ran.
- `adapter.test.mjs` asserts the exact op set — any accidental op-name touch during the cdp-core polish is caught, but only if the test lane runs after every edit batch; make it the inner loop.

# Simpler Alternative

Repo-only: polish `.claude/browser-core/` and `integrations/`, leave both global mirrors and the fork untouched. This avoids the home-directory risk entirely but ignores the operator's explicit scope expansion (the globals were *added* to the series deliberately) and leaves the staleness discovery — the leaf's most consequential finding — unreported and unresolved. Rejected; at minimum the staleness report and the fork escalation must ship even if the operator then chooses minimal global edits.

# Checklist

- [ ] Workstream A: four lanes baselined with environment facts; mirror diff (expect clean); staleness report (line counts, 14-vs-26 op diff, version collision, Playwright label) as escalation artifact; repo↔global relationship mapped.
- [ ] Workstream B: cdp-core JSDoc typing + sleep dedup + waitForDevToolsActivePort restructure with both test lanes green; op-table completion; dead env var doc fix; silent-catch ledger; integrations Part I/II incl. app-api-contract restructure; lens placeholder flagged; hyperframes validator tolerance documented.
- [ ] Workstream C: fork verdict executed (reinstall: polish → install.mjs → byte-identical mirrors → install-verify; or document-drift: installed-truth edits only, mirrored identically); final `diff -r` across mirrors empty; per-file truth-source rule observed.
- [ ] Workstream D: four lanes match-or-beat baseline; frozen-token grep-diff empty (op names, config keys, env vars, NDJSON events); zip disposition recorded; parity notes complete; deferred findings ledgered.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of repo browser-core, integrations, and both global mirrors (2026-07-01); rebuttal pending Codex's independent position.
