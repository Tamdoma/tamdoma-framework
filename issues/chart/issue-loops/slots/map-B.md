# Opening map — slot B

Bound by `INTAKE.md`, `forks/signposts.md` (`1a 2a 3a 4a 5a 6a 7a`), and live repo inspection at HEAD.

---

## 1. System loops

### R1 · Guard sprawl & irrecoverable veto (reinforcing)
- **Evidence:** `#957`, `#995`, `#996`, `#1000`, `#975`; guard-only lesson filings `#958`, `#963`, `#965`, `#969`, `#972`, `#973`, `#977`, `#978`, `#981`, `#982`, `#983`, `#1001`; carried `#809`, `#848`.
- **Mechanism:** An incident produces a `LESSONS.md` entry -> `/learn-issues` converts it into a Checkable report -> a new strict veto or source-shape pin lands without removing the underlying split state -> legal edits and behavior-preserving refactors hit deadlocks (`#957` voided acceptances, `#995` DONE-log collision, `#996` regex hook pins) -> workarounds spawn fresh lessons.
- **Highest-leverage cut:** Apply `1a` + `2a` — close guard-only filings with no live defect (15 reports), delete redundant vetoes and source-shape pins (`#995`, `#996`), and ensure every remaining blocking gate has one working supersession/recovery path (`#957`, `#1000`). (Cutting the source—raising `/learn-issues`'s filing bar—lives in `akrogon` and is already recorded for the operator.)

### R2 · Split source-of-truth seams (reinforcing)
- **Evidence:** `#998` + `#999` (`dilutor-fit.ts` ignores `providers.json`; `content-weaver-contract.ts:680-683,1305-1308` does exact-host lookup while `search-providers.md` § Procedure matches subdomains), `#990` (Ajv schema default vs. raw JSON read at `satellite-ledger.ts:351,398-413`), `#993` (`ManifestVariant` at `contracts.ts:25-28` vs. 5 live `SKILL.md` `variants[].optional` blocks), `#985` (`_template/SKILL.md` + `parallel.md` vs. 4 live forked batch skills), `#979` (dead `kit/thank-you.astro` vs. live `kit/status-lead.js`), `#989` (`file-route/index.js:101-125` validates `site` but not `base`); carried `#795`, `#810`, `#811`, `#855`, `#856`.
- **Mechanism:** Producers, validators, templates, and docs each carry their own copy of a rule or schema. Updating one leaves siblings drifted, so invalid data passes upstream and fails late—or ships silently.
- **Highest-leverage cut:** Collapse each duplicated rule to one owner: `useDefaults: true` in `satelliteConfigValidator()` (`#990`), one shared host/subdomain matcher for provider exclusion and link validation (`#998`/`#999`), delete dead templates (`#979`), and eliminate or unify `variants[].optional` (`#993`).

### R3 · Unbounded blind repair oscillation (broken balancing loop)
- **Evidence:** `#1000` (`verify-rendered-review.ts:717-808,1212-1274` + `homepage-design.ts:16` `DESIGN_REPAIR_ALLOWANCE = 1`), `#975` (`satellite-network-v2.md:52-55` `checkpoint: false` + `photo-gate.ts:584-586,759-763` + `photos-file.ts:53-54`); carried `#858`.
- **Mechanism:** Automated review/repair loops that lack global state or a bounded exit oscillate forever (`#1000`: redesigning one site blindly shifts `same_design` pairs onto peers across ~260 pairs, accumulating `design-blocked` rows with no human-gate exit) or silently skip operator input (`#975`: `awaiting_reply` exits 0, auto-advances, and downstream reads absent `photos.json` as empty).
- **Highest-leverage cut:** Bound automated model-judged variety rounds and escalate residual pairs directly to `network-human-gate` (`#1000`); require `network-photo-gate` to hold for reply or write explicit `photos.json` before `network-build` (`#975`).

### B1 · Degraded test & lint feedback loop (weakened balancing loop)
- **Evidence:** `#997`, `#974`, `#988` (shared-process `bun test` file-order reds), `#968` (`package.json:18` `biome lint` buries 1 error under ~29.5k warnings/infos), `#964` (`browser-owner.test.ts:40-41` unguarded `process.kill(pid, 'SIGKILL')`), `#987` (`fixture-install/index.mjs:57-66` `process.on('exit')` never runs in `bun test`), `#984` (`step-commit.test.ts:344-365` fails when `TMPDIR` sits inside a git worktree), `#971` (`release-publisher.ts:14` hardcodes `ref: "main"`), `#976` (`capture-analysis-validation.ts:49-50` hardcoded `/home/ivan/...`, `check-context-acceptance.test.ts:102,181` skipped), `#992` (`verify-script-execution.js:874-875` pid-named `/tmp` files), `#960` (`verify-fixtures.ts` vacuous 0-case pass), `#994` (`checkTrap` missing `trap.log` passes), `#970` (substring font exemption).
- **Mechanism:** Verification is supposed to catch regressions cheaply, but noisy diagnostics, shared-process leaks, and vacuous passes create false reds (which `akrogon` retries identically) and false greens.
- **Highest-leverage cut:** Fix once at the runner/preload layer (`test-harness-isolation`: `--diagnostic-level=error` in `package.json:18`, isolated multi-file test runs + preload env/cwd/cache/ceiling-dir hygiene + shared `afterAll` cleanup) — removes ~10 reports together.

### R4 · Unowned host-shared resource contention (reinforcing)
- **Evidence:** `#959` (`blepsis` one-per-machine dedicated browser held after sessions exit with no owner/activity metadata in `browser_already_running`); carried `#856`.
- **Mechanism:** Parallel agent sessions share one host-wide browser without liveness or owner metadata. Abandoned tabs look identical to active work, halting `arch-discover-providers` (3+ hours, 85–90K tokens/halt) until the human quits it.
- **Highest-leverage cut:** Fix owner/idle lifecycle inside `Tamdoma/blepsis` (`blepsis-browser-owner`) with zero framework wrapper (`5a`).

---

## 2. Categories (ordered per Signpost 4a)

### 1. `hook-gate-recovery`
- **Destination repo:** `framework`
- **Reports:** `#957`, `#995`, `#996`, `#961`
- **Observable outcome:** Direct-mode checker acceptances and gate reruns always have a legal path to clear blocks; drifted batch handoffs re-dispatch cleanly; behavior-preserving hook refactors pass verify; Write/Edit refuses hard-link aliases of `from-client` files.
- **Simplest design:**
  - `#957`: Fix the three-part deadlock at its root: (a) in `hook-state-tracking.ts:2451-2457` and `residue-triage.ts:687-700`, retire orphan checker problems (`pending === undefined`) when a newer current gate run covers `(skill, gateId, phase, scopeUnits)` instead of passing `null` `recordedAt` into `runCoversFinding` (which always returns `false` when `run.entered_at != null`); (b) in `residue-triage.ts:243-281` (`applyAnswerToState`), re-recording `good enough` on a voided problem refreshes or refuses explicitly rather than silently writing a dead acceptance; (c) narrow `verification-gate-failure.ts:82-93` / `manifestCurrent` (`residue-triage.ts:576-585`) so a stale direct-mode manifest SHA does not globally wedge unrelated skills.
  - `#995`: Delete the duplicate DONE-log `log-collision` block at `pretool-skill.ts:401-465` (`isStaleLog` at `skill-completion.ts:290,1073-1090` and `unit-outcomes.ts` already enforce completion and unit-revision truth).
  - `#996`: Delete source-regex hook-shape tests in `hook-runtime-overhead.test.ts:78-97` and `verification-gates.test.ts:582-609,644-703,759-780`, keeping behavioral tests (`616-642`, `705-752`) and confirming behavioral coverage in `posttool-skill.test.ts` / `promotion-recheck.test.ts`.
  - `#961`: Add an inode (`nlink > 1` + `(dev, ino)` match against `from-client`) check in `resolveBusinessRealPath` at `business-write-gate.ts:202-231` (untouchable client-original write protection per `2a`).
- **Code delta:** **Reduces code** (net deletion: removing `log-collision` ~65 lines + source-regex tests ~180 lines far outweighs the ~15-line inode check and ~20-line retirement/rebind fix).

### 2. `satellite-walk-gates`
- **Destination repo:** `framework`
- **Reports:** `#1000`, `#975`
- **Observable outcome:** A 10-site `satellite-network-v2` walk converges to `network-human-gate` within bounded variety-repair rounds without dead-ending in `design-blocked`, and `network-photo-gate` never silently advances into a photo-less `network-build`.
- **Simplest design:**
  - `#1000`: In `verify-rendered-review.ts:717-808,1212-1274` and `homepage-design.ts:16-28`, bound automated variety repairs to `DESIGN_REPAIR_ALLOWANCE = 1` per site/walk and stop turning spent/residual `same_design` pairs into gate-blocking `design-blocked` rows that prevent `network-human-gate`; instead emit remaining `same_design` pairs as advisory review findings inside the envelope/STATUS for `network-human-gate` (where the operator already reviews all 10 sites side by side and can approve or request redesigns).
  - `#975`: Make `network-photo-gate` `checkpoint: true` in `satellite-network-v2.md:52-55` (or halt non-zero when `photo-gate.ts:584-586` returns `awaiting_reply`), and make `loadPhotosFile` at `photos-file.ts:53-54` refuse a missing `06-images/photos.json` once `network-photo-gate` is required (since `reply: "skip"` already writes an empty-entries `photos.json` at `photo-gate.ts:671-674`).
- **Code delta:** **Reduces code** (retires the `homepage-design-blocked.json` dead-end state machine and `design-blocked` merge/envelope branch; `#975` is a ~5-line config/guard change).

### 3. `blepsis-browser-owner`
- **Destination repo:** `blepsis` (`Tamdoma/blepsis`)
- **Reports:** `#959`
- **Observable outcome:** Parallel agent sessions can tell an active `blepsis` browser from an abandoned one (or isolate/reclaim idle sessions), so `arch-discover-providers` does not stall indefinitely on `browser_already_running` with no owner info.
- **Simplest design:** Inside `Tamdoma/blepsis` (`scripts/cdp-core.mjs`), record owner PID/session + last-activity timestamp on launch (reusing the existing `browser-core-*.owner.json` pattern already referenced by `scripts/migrate.mjs`), surface owner/idle age in `browser_already_running`, and auto-reap/replace when the owning PID is dead or all tabs are idle past a threshold (or support per-session profiles). Zero framework wrapper (`5a`).
- **Code delta:** **Must add code** (small owner/liveness metadata in `blepsis`; complexity is not the cause—missing owner/liveness state in the shared daemon is).

### 4. `test-harness-isolation`
- **Destination repo:** `framework`
- **Reports:** `#997`, `#968`, `#964`, `#971`, `#976`, `#984`, `#987`, `#992` *(closes `#974` and `#988` as duplicates of `#997`)*
- **Observable outcome:** `bun run lint` immediately prints error locations without 29.5k warning/info noise; multi-file `bun test` runs are order-independent and leak-free across env, cwd, caches, temp dirs, git ceilings, and subprocess kills.
- **Simplest design:**
  - `#968`: Add `--diagnostic-level=error` to `package.json:18` `"lint"` (verified live: 1.2s, zero noise).
  - `#997` (covering `#974`, `#988`): Live probe proved Bun 1.4.5 ignores `[test] isolate = true` in `bunfig.toml` and `--parallel=N` already implies `--isolate` (so `test:render-satellite` at `package.json:231` is already isolated, though adding `--isolate` explicitly documents intent). Fix ad-hoc multi-file runs at the runner/preload layer: add a `package.json` `test` script (`bun test --isolate`) AND upgrade `.claude/hooks/tests/harness/spec-sandbox-preload.ts:10-37` to snapshot `initialEnv` + `initialCwd` before test-module evaluation, restore `cwd`/`CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` and reset both `resetWorkspaceCache()` and `resetRepoRootCache()` around cases/files (or fail fast on multi-file invocation without `--isolate`/`--parallel` — see Fork 4.1).
  - `#984`: Set `GIT_CEILING_DIRECTORIES` to `os.tmpdir()` in `spec-sandbox-preload.ts` (1 line; removes worktree-TMPDIR escapes across all git-negative tests, including `step-commit.test.ts:344-365`).
  - `#987`: Replace `process.on('exit', dispose)` in `fixture-install/index.mjs:57-66` with the same `afterAll`-with-`exit`-fallback pattern already proven in `spec-sandbox-preload.ts:21-33`.
  - `#964`: Guard `if (Number.isInteger(pid) && pid > 0)` in `browser-owner.test.ts:40-41`.
  - `#971`: Default `publishRelease` (`release-publisher.ts:14`) to `opts?.ref ?? "HEAD"` instead of hardcoding `"main"`, letting callers drop their `checkout --detach` + `update-ref` dance.
  - `#976`: Delete dead `if (fs.existsSync(OLDEV))` block at `check-context-acceptance.test.ts:102,180-189`; replace hardcoded `/home/ivan/...` paths at `capture-analysis-validation.ts:49-50` with `mkdtempSync(os.tmpdir())`.
  - `#992`: Move `SCRIPT_EXECUTION_STUB_STATE` and `SCRIPT_EXECUTION_STUB_OPS` (`verify-script-execution.js:874-875`) inside the `fixtureTmp` `mkdtempSync` directory already created at `:865` (leave `browser-owner/index.mjs:69` single-user shared registry as-is unless reaper takes an env path).
- **Code delta:** **Reduces code** (deletes dead test block, hardcoded `/tmp` paths, and `update-ref` fixture workarounds; runner/preload changes are ~25 lines total).

### 5. `satellite-truth`
- **Destination repo:** `framework`
- **Reports:** `#998`, `#999`, `#990`, `#994`
- **Observable outcome:** Satellite planning and assembly share one provider-domain exclusion rule (covering subdomains) so competitor links never enter eligibility or ship; valid configs omitting optional TTL fields enforce the 30-day stale-audit gate; live-replay fetch-trap checks fail when the trap never armed.
- **Simplest design:**
  - `#998` + `#999`: Extract one ~10-line shared host/subdomain matcher (`matchesDomainOrSubdomain`, matching `search-providers.md` § Procedure's existing rule) and call it in both `dilutor-fit.ts:106-142` / `dilutor-contract.ts` (filtering out all `providers.json` + client domains before preview/freeze) and `content-weaver-contract.ts:680-683,1305-1308` (`PROVIDER_WEBSITE_LINKED`).
  - `#990`: Enable `useDefaults: true` in `satelliteConfigValidator()` at `satellite-ledger.ts:351` (cloning before validation if callers pass shared objects), so `readSatelliteConfig` fills `strategy.audit_evidence_ttl_days` and every other schema default automatically, allowing `resolve-gate.ts:195-196` to work with zero per-caller default plumbing and retiring redundant `satelliteConfigSchemaDefault` lookups.
  - `#994`: Have `satellite-replay-fetch-trap.ts` touch/write an `armed` marker line to `SATELLITE_REPLAY_TRAP_LOG` on preload load, and make `checkTrap` at `check-satellite-live-replay.ts:443-451` fail when `trap.log` is missing (and ignore the armed marker when counting hits).
- **Code delta:** **Must add code** (small, ~35–50 lines net across 4 live defects; missing domain filtering and trap-armed evidence are genuine functional omissions, not excess complexity; `#990` is net-neutral or slightly negative if `satelliteConfigSchemaDefault` callers simplify).

### 6. `small-cleanups`
- **Destination repo:** `framework`
- **Reports:** `#960`, `#962`, `#966`, `#970`, `#979`, `#980`, `#985`, `#986`, `#989`, `#991`, `#993`
- **Observable outcome:** Dead legacy `kit/thank-you.astro` is deleted; `migrate-to-baseline.js` config scanning stops breaking on comments without adding hand-written scanner code; CLI/fixture/kit/manifest/integration edge defects fail cleanly with exact errors.
- **Simplest design:**
  - `#979` (6a): Delete dead `.claude/skills/dev-build-astro/kit/thank-you.astro`; repoint `open-event-items.test.ts:163` to `kit/status-lead.js` and update `ga4-direct.md` / `gtm.md`.
  - `#991` + `#966` (6a): Replace `migrate-to-baseline.js`'s hand-written JS brace/quote scanners (`balancedEnd:154-174`, `hasTopLevelComma:178-195`, `enclosingBrace:528-545`, `classifyCspShape:277-317`) with already-installed `@babel/parser` (`package.json:245`) for `astro.config.mjs` (ignores comments + syntax-checks transformed JS output in preflight), deleting more lines than added; if `node` resolution in consumers blocks `@babel/parser`, close `#966` and fix only `#991` or close both per `6a`.
  - `#993`: Either flatten the 5 live `variants[].optional` entries (`dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `test-audit-technical-seo`) into top-level `inputs.optional` and delete the `JSON.parse(JSON.stringify(variant))` test hack (net-negative LOC), OR add `optional?: ManifestEntry[]` to `ManifestVariant` (`contracts.ts:25-28`) and walk it in `validate-handoff-schema.ts:507-528,703-745`.
  - `#960`: In `render-paragraph-coverage/scripts/verify-fixtures.ts:38-45,170-173` and `image-slot-coverage/scripts/verify-fixtures.ts:53-60,352-355`, include `root` itself when it holds `expected.json`/`fixture.json` and fail non-zero when 0 fixtures match.
  - `#962`: Replace `existsSync(dir)` with `statSync(dir, { throwIfNoEntry: false })?.isDirectory()` at `check-font-delivery.ts:465,475`.
  - `#970`: Split `family` on `,`, strip quotes/whitespace, and compare exact entries at `test-audit-design-impeccable/test/run-fixtures.ts:142-143`.
  - `#980`: Gate `offerManual` on `e && e.name === 'NotAllowedError'` in `design-create-mockup/kit/video-playback.md:57,94` and its 3 copied fixtures.
  - `#985`: Add `Bash` to `allowed-tools` in `test-check-batch`, `design-variant-batch`, `test-schema-batch`, `test-meta-tag-batch` `SKILL.md` frontmatter, and update `_template/SKILL.md:134-136` + `parallel.md:340`.
  - `#986`: Wrap interpolated path IDs with `encodeURIComponent(...)` in `integrations/portal/commands/pull-request-responses.ts:12`, `pull-client-credentials.ts:41`, `integrations/formspark/update-run.ts:299,380-381`, and `provision-run.ts:151,165,257`.
  - `#989`: Validate `base` starts with `/` and has no whitespace/`?`/`#` in `file-route/index.js:103-104`.
- **Code delta:** **Reduces code** (deleting `kit/thank-you.astro`, replacing ~100 lines of hand-written `migrate-to-baseline.js` scanners with `@babel/parser`, and flattening `variants[].optional` outweigh ~25 lines of inline 1–3 line fixes).

---

## 3. Per-report disposition (#957–#1001)

| # | Action | Chart / GitHub close reason |
|---|---|---|
| `#957` | **keep** | `hook-gate-recovery`: retire orphan checker problems on current reruns (`hook-state-tracking.ts:2457`), stop silently writing void acceptances (`residue-triage.ts:267-280`), and stop stale direct-mode manifest SHAs from wedging unrelated skills (`verification-gate-failure.ts:82-93`). |
| `#958` | **close** | No live site: concrete case already fixed at `offer-hub-publish.ts:138-148` and `startProductionEmDash`; no other unstripped production-compare `astro build` test spawn found; only ask is a preventive guard (`1a`). |
| `#959` | **keep** | `blepsis-browser-owner` (`blepsis`): record owner PID/activity on launch, report owner/idle state on `browser_already_running`, and reclaim dead/idle browsers in `Tamdoma/blepsis`. |
| `#960` | **keep** | `small-cleanups`: accept a leaf fixture dir in `fixtureDirectories` and fail on zero cases in both `verify-fixtures.ts` runners (`render-paragraph-coverage`, `image-slot-coverage`). |
| `#961` | **keep** | `hook-gate-recovery`: reject hard-link aliases (`nlink > 1` matching a `from-client` inode) in `resolveBusinessRealPath` (`business-write-gate.ts:202-231`, untouchable client-original protection under `2a`). |
| `#962` | **keep** | `small-cleanups`: check `statSync(...).isDirectory()` instead of `existsSync` for `--dir` and `--publish-dir` in `check-font-delivery.ts:465,475`. |
| `#963` | **close** | No live site: zero `${ARGUMENTS` lines exist in any `.claude/skills/*/SKILL.md`; only fix is a preventive guard for code nobody wrote (`1a`). |
| `#964` | **keep** | `test-harness-isolation`: guard `process.kill(pid, 'SIGKILL')` with `Number.isInteger(pid) && pid > 0` in `browser-owner.test.ts:40-41`. |
| `#965` | **close** | No live site: zero `.dispatchFetch(` calls exist under `.claude/`; only fix is a preventive guard for code nobody wrote (`1a`). |
| `#966` | **keep** | `small-cleanups`: paired with `#991`, replace `migrate-to-baseline.js` JS config scanners with `@babel/parser` and syntax-check transformed JS in preflight (close under `6a` if consumer `node` resolution blocks `@babel/parser`). |
| `#967` | **close** | Fix belongs to another repo: leaf `plan.md`/`report.md` proof commands are authored and checked by `akrogon` seats (`5a`). |
| `#968` | **keep** | `test-harness-isolation`: add `--diagnostic-level=error` to `package.json:18` `"lint"` so errors print instead of being buried under ~29.5k warnings/infos. |
| `#969` | **close** | No live site: `deployed_commit_source` is already optional in `backup-manifest.schema.json`; only ask is a new schema-evolution guard against hypothetical edits (`1a`, `6a`). |
| `#970` | **keep** | `small-cleanups`: compare comma-split unquoted font family entries for exact equality instead of substring `includes` in `test-audit-design-impeccable/test/run-fixtures.ts:142-143`. |
| `#971` | **keep** | `test-harness-isolation`: default `publishRelease` (`release-publisher.ts:14`) to `opts?.ref ?? "HEAD"` instead of hardcoding `"main"`. |
| `#972` | **close** | No live site: no drifted test fixture identified across 269 `as unknown as` occurrences; banning casts adds friction without a live failure (`1a`, `2a`). |
| `#973` | **close** | No live site: zero dead `variants[].when` keys exist today; only fix is a preventive guard for a future field removal (`1a`). |
| `#974` | **close** | Duplicate of `#997`: shared-process `CLAUDE_PROJECT_DIR` file-order leak is covered by the runner-level isolation fix in `test-harness-isolation` (`3a`). |
| `#975` | **keep** | `satellite-walk-gates`: prevent `network-photo-gate` from auto-advancing on `awaiting_reply` (`satellite-network-v2.md:52-55`, `photo-gate.ts:584-586`) and halt on missing `photos.json` (`photos-file.ts:53-54`). |
| `#976` | **keep** | `test-harness-isolation`: delete dead `OLDEV` skip test (`check-context-acceptance.test.ts:102,180-189`) and replace hardcoded `/home/ivan/...` paths in `capture-analysis-validation.ts:49-50` with `mkdtempSync`. |
| `#977` | **close** | No live site: zero `afterAll`/`afterEach` registrations inside `beforeAll`/`beforeEach` exist in the repo; only fix is a preventive guard (`1a`, `2a`). |
| `#978` | **close** | No live site: original case fixed in `6c36f405d2`; inspected candidates pass CLI args rather than reading mutated env; wrapping every `Bun.spawnSync` for a Bun 1.4.5 quirk violates `1a`/`3a`. |
| `#979` | **keep** | `small-cleanups`: delete dead legacy `.claude/skills/dev-build-astro/kit/thank-you.astro` (`6a`), repoint `open-event-items.test.ts:163` to `kit/status-lead.js`, and update `ga4-direct.md`/`gtm.md`. |
| `#980` | **keep** | `small-cleanups`: gate `offerManual` on `NotAllowedError` in `design-create-mockup/kit/video-playback.md:57,94` and its 3 copied fixtures. |
| `#981` | **close** | Contradicted by inspection: both committed generators already have freshness checks in `contracts-verify.ts:949-990,1079-1084` and both `deploy-core.test.ts` suites (`1a`). |
| `#982` | **close** | No live site: zero tests parse `(pass)`/`(fail)` console lines from child `bun test` runs (`late-case.test.ts` uses `--reporter=junit`); only fix is a preventive guard (`1a`). |
| `#983` | **close** | No live site: pooled `styles.ts` emitter was retired in `e3cef45a3f` and zero non-test same-bound pairs exist; only fix is a preventive check/capture expansion (`1a`). |
| `#984` | **keep** | `test-harness-isolation`: set `GIT_CEILING_DIRECTORIES` to `os.tmpdir()` in `spec-sandbox-preload.ts` so git-negative fixtures (`step-commit.test.ts:344-365`) stay isolated when `TMPDIR` is inside a git worktree. |
| `#985` | **keep** | `small-cleanups`: add `Bash` to `allowed-tools` on the 4 live forked batch skills (`test-check-batch`, `design-variant-batch`, `test-schema-batch`, `test-meta-tag-batch`) and fix `_template/SKILL.md:134-136` + `parallel.md:340`. |
| `#986` | **keep** | `small-cleanups`: `encodeURIComponent`-encode interpolated IDs in `integrations/portal` (`pull-request-responses.ts:12`, `pull-client-credentials.ts:41`) and `integrations/formspark` (`update-run.ts:299,380-381`, `provision-run.ts:151,165,257`). |
| `#987` | **keep** | `test-harness-isolation`: switch `createFixtureRoot` (`fixture-install/index.mjs:57-66`) from `process.on('exit')` to `afterAll` with `process.on('exit')` fallback. |
| `#988` | **close** | Duplicate of `#997`: `test:render-satellite` (`package.json:231`) already runs with `--parallel=4`, which Bun 1.4.5 implies `--isolate` for; ad-hoc multi-file runs are covered by `#997` (`3a`). |
| `#989` | **keep** | `small-cleanups`: reject malformed `.build-origin.json` `base` values (missing leading `/`, whitespace, `?`, `#`) in `file-route/index.js:103-104`. |
| `#990` | **keep** | `satellite-truth`: enable `useDefaults: true` in `satelliteConfigValidator()` (`satellite-ledger.ts:351`) so `readSatelliteConfig` populates `strategy.audit_evidence_ttl_days` and `resolve-gate.ts:195-196` enforces stale-audit refusal. |
| `#991` | **keep** | `small-cleanups`: paired with `#966`, replace comment-blind `astro.config.mjs` scanners in `migrate-to-baseline.js` with `@babel/parser`. |
| `#992` | **keep** | `test-harness-isolation`: place `verify-script-execution.js:874-875` stub state/ops files inside its existing `fixtureTmp` `mkdtempSync` directory. |
| `#993` | **keep** | `small-cleanups`: flatten the 5 live `variants[].optional` entries into top-level `inputs.optional` (or add `optional` to `ManifestVariant` in `contracts.ts:25-28` and validate it in `validate-handoff-schema.ts`). |
| `#994` | **keep** | `satellite-truth`: write an armed marker on preload in `satellite-replay-fetch-trap.ts` and fail `checkTrap` (`check-satellite-live-replay.ts:443-451`) when `trap.log` is absent. |
| `#995` | **keep** | `hook-gate-recovery`: remove DONE-log `log-collision` block at `pretool-skill.ts:401-465` so drifted batch handoffs can re-dispatch. |
| `#996` | **keep** | `hook-gate-recovery`: delete source-regex hook-shape pins in `hook-runtime-overhead.test.ts:78-97` and `verification-gates.test.ts:582-609,644-703,759-780`. |
| `#997` | **keep** | `test-harness-isolation`: enforce isolated multi-file `bun test` runs at the runner/preload layer (`spec-sandbox-preload.ts:10-37`, `package.json` `test` entry + explicit `--isolate` on `test:render-satellite`). |
| `#998` | **keep** | `satellite-truth`: exclude ranked provider and client domains (including subdomains) in `dilutor-fit.ts:106-142` / `dilutor-contract.ts` using a shared host matcher. |
| `#999` | **keep** | `satellite-truth`: use the same shared subdomain-aware host matcher in `content-weaver-contract.ts:680-683,1305-1308` (`PROVIDER_WEBSITE_LINKED`). |
| `#1000` | **keep** | `satellite-walk-gates`: cap automated variety-repair rounds at `DESIGN_REPAIR_ALLOWANCE = 1` and route residual `same_design` pairs to `network-human-gate` instead of dead-ending in `design-blocked` (`verify-rendered-review.ts:717-808,1212-1274`). |
| `#1001` | **close** | Not reproduced: theoretical Vite scan window during `fill-local` boot has never been witnessed on a valid seed (`1a`). |

*(Totals: 45 reports — 30 kept across 6 charts, 15 closed.)*

---

## 4. Material forks per chart

### `hook-gate-recovery`
1. **Direct-mode manifest-edit invalidation (`#957`):**
   - *A (Recommended):* In `direct-mode`, do not bind checker acceptances to `website/manifest.yaml` SHA at all (or automatically retire prior `direct-mode` checker problems on any newer passing/consumed gate run of that skill, and let `record-residue-acceptance.ts` re-bind current live bindings when the operator re-accepts). *Risk:* a manifest rename does not force re-accepting an older `dev-build-astro` complaint until the next `dev-build-astro` run; *benefit:* eliminates the whole class of direct-mode lockouts.
   - *B:* Keep manifest SHA binding in direct mode and add a `--rebind` flag or `--clear-stale` operator CLI command. *Risk:* adds another CLI flag and still blocks every unrelated skill whenever content changes.
2. **DONE-log `log-collision` removal vs. narrowing (`#995`):**
   - *A (Recommended):* Delete `pretool-skill.ts:401-465` completely. *Risk:* a careless orchestrator re-dispatching a finished handoff overwrites its log instead of rechecking; *mitigation:* `isStaleLog` (`skill-completion.ts:1073-1090`), `unit-outcomes.ts`, and blueprint phase progression already prevent stale passes.
   - *B:* Narrow `log-collision` to query `unit-outcomes.ts` and exempt handoffs with any non-`revisions_current` unit. *Risk:* couples PreToolUse to a second store and leaves the collision guard alive to deadlock future resume shapes.
3. **Hard-link check scope (`#961`):**
   - *A (Recommended):* Only scan `from-client` inodes when `statSync(abs).nlink > 1` (`business-write-gate.ts:202-231`). *Risk:* zero overhead on normal `nlink === 1` files; tiny directory walk of `from-client` only on hard-linked targets.
   - *B:* Reject any `nlink > 1` file under the business directory unconditionally. *Risk:* could false-block legitimate backup/copy-on-write hard links created by user tooling outside `from-client`.

### `satellite-walk-gates`
1. **How `#1000` terminates variety pairs:**
   - *A (Recommended):* After a site spends its `DESIGN_REPAIR_ALLOWANCE = 1`, residual `same_design` pairs never write `design-blocked` or block `network-review-verify`; they pass through as advisory findings in `08-review/repairs.json` / STATUS for `network-human-gate`, where the operator inspects all sites and either approves or names sites in `homepage-design-request.json`. *Risk:* a network with two somewhat similar secondary pages reaches `network-human-gate` automatically; *benefit:* human gate IS the intended visual judge, and removes the infinite loop + `homepage-design-blocked.json` complexity.
   - *B:* Keep `design-blocked` blocking and add a new operator-waiver file (`variety-acceptances.json`) + feed all 10 sites' CSS/screenshots into `design-satellite-homepage`. *Risk:* adds new schema/waiver state and blows up design-worker context windows.
2. **How `#975` prevents photo-gate auto-advance:**
   - *A (Recommended):* Set `checkpoint: true` on `network-photo-gate` (`satellite-network-v2.md:52-55`) AND have `loadPhotosFile` (`photos-file.ts:53-54`) throw `PHOTOS_MISSING` when `06-images/photos.json` is absent (since `--reply skip` already writes a valid empty `photos.json`). *Risk:* any fixture calling `network-build` without running `photo-gate` needs an explicit empty `photos.json` (which matches real walks); *benefit:* makes silent photo-less builds structurally impossible.
   - *B:* Keep `checkpoint: false` and make `photo-gate.ts` exit non-zero on `awaiting_reply`. *Risk:* treats normal operator wait as a failed script / `SKILL_FAILURE` triage problem.

### `blepsis-browser-owner` (`blepsis`)
1. **Concurrency model for shared `blepsis` (`#959`):**
   - *A (Recommended):* Keep one dedicated profile (preserving Maps cookies/consent that `search-providers.md` § Procedure requires) + add an owner lock/heartbeat file (`pid`, `session`, `last_activity_at`) in `scripts/cdp-core.mjs`: report it in `browser_already_running`, and auto-reap/relaunch when owner PID is dead or idle past threshold. *Risk:* two simultaneous live Maps sessions still serialize (waiting briefly), which is safe; preserves persistent login/cookie state.
   - *B:* Launch a separate ephemeral browser profile per session. *Risk:* loses Google Maps consent cookies (`search-providers.md` § Procedure explicitly depends on the operator's cookie choice saved in blepsis's dedicated profile).

### `test-harness-isolation`
1. **Enforcing isolation on ad-hoc multi-file `bun test` (`#997`):**
   - *A (Recommended):* Harden `spec-sandbox-preload.ts:10-37` to snapshot `initialEnv`/`initialCwd` before module load and restore env/cwd/caches + set `GIT_CEILING_DIRECTORIES`, add `bun run test` (`bun test --isolate`) + explicit `--isolate` on `test:render-satellite`, AND have `spec-sandbox-preload.ts` fail fast with a 1-line hint if `process.argv` passes >1 test target without `--isolate`/`--parallel` (pending charting proof that `process.argv` exposes flags in preload). *Risk:* breaks raw `bun test a.ts b.ts` muscle memory until `--isolate` is passed; *benefit:* guarantees zero silent cross-file contamination ever again.
   - *B:* Only harden `spec-sandbox-preload.ts` restore hooks (no fail-fast refusal) + add `bun run test`. *Risk:* module-level singleton caches outside `paths.ts` can still leak across files if a seat runs raw `bun test a.ts b.ts`.

### `satellite-truth`
1. **Where provider websites are excluded (`#998` + `#999`):**
   - *A (Recommended):* Filter in `dilutor-fit.ts` / `dilutor-contract.ts` (preview + freeze validation) AND enforce subdomain matching in `content-weaver-contract.ts` (`PROVIDER_WEBSITE_LINKED`) via one shared matcher — keep `citations.json` raw (citations can legitimately source facts about a provider on review pages!). *Risk:* none to review-page citations; cleanly blocks competitor links from dilutor eligibility and assembly.
   - *B:* Strip provider domains upstream in `build-pools.ts` / `citations.json`. *Risk:* breaks factual sourcing of provider attributes on `review_or_comparison` pages.
2. **How `readSatelliteConfig` fills defaults (`#990`):**
   - *A (Recommended):* Enable `useDefaults: true` on a structured clone inside `satelliteConfigValidator()` (`satellite-ledger.ts:351`). *Risk:* callers that check raw key presence (`'audit_evidence_ttl_days' in config`) will now see the default value—must check `test:satellite-network` for any raw-absence assertion; *benefit:* fixes every optional-with-default config field in one line.
   - *B:* Call `satelliteConfigSchemaDefault` in `resolve-gate.ts:195`. *Risk:* leaves every future config reader exposed to the exact same `NaN`/undefined trap.

### `small-cleanups`
1. **Handling `variants[].optional` (`#993`):**
   - *A (Recommended):* Flatten the 5 live `variants[].optional` declarations (`dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `test-audit-technical-seo`) into top-level `inputs.optional` and delete the `JSON.parse(JSON.stringify(variant))` test hack — removes an under-modelled manifest feature entirely. *Risk:* optional input docs lose per-variant grouping (can note applicability in `description`); *benefit:* net code deletion, zero validator expansion.
   - *B:* Add `optional?: ManifestEntry[]` to `ManifestVariant` (`contracts.ts:25-28`) and walk it in all 5 sites of `validate-handoff-schema.ts`. *Risk:* adds code to maintain a rarely-used feature (only 5 blocks across the entire repo).
2. **`migrate-to-baseline.js` parser dependency (`#966` + `#991`):**
   - *A (Recommended):* Replace `astro.config.mjs` hand-written scanners with `@babel/parser` (`package.json:245`) **only if** `migrate-to-baseline.js` always runs against the framework's `node_modules` (reducing LOC and closing both `#991` and JS-config `#966`); do NOT add an Astro template parser for `classifyLayoutShape` (close that half of `#966` under `6a`). *Risk:* fails if a consumer invokes `node .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` without `@babel/parser` installed in the consumer's `node_modules`.
   - *B:* Close both `#966` and `#991` under `6a` if consumer portability forbids importing `@babel/parser` (adding comment states to 3 hand-written scanners adds code to a legacy migration script).

---

## 5. Pitfalls over the work's lifetime

1. **Silently breaking `test:version-migration` or consumer migrations via `@babel/parser` (`#966`/`#991`):** `package.json:222` runs `migrate-to-baseline.js` with `node`, and consumer repos may not have `@babel/parser` installed. *Removal:* probe consumer-root `node` resolution during charting before committing to the `@babel/parser` design; if unavailable, close under `6a`.
2. **Assuming `bunfig.toml` `[test] isolate = true` works (`#997`):** Already disproved by live probe on Bun 1.4.5 (`bunfig.toml` silently ignores it). *Removal:* enforce isolation via `package.json` scripts / preload argv check + preload state restoration, never via `bunfig.toml`.
3. **Breaking `hooks:selftest` or `framework:verify` timing budgets under `--isolate` (`#997`, Signpost `3a`):** Already-configured scripts mostly pass `--isolate`, so timing impact is mainly on ad-hoc runs and `test:render-satellite` (which already uses `--parallel=4`). *Removal:* measure wall clock before/after on `test:render-satellite` and `hooks:selftest` per `3a`.
4. **Deleting a source-regex test in `#996` whose invariant lacks a runtime test:** `verification-gates.test.ts:582-609` checks `skipVerificationGates` absence, `execSync` absence, and `process.execPath` usage. *Removal:* audit `posttool-skill.test.ts` and `promotion-recheck.test.ts` during charting; keep or convert to a runtime test only any invariant not already proven at runtime.
5. **Breaking frozen renderer / fixture tests when `loadPhotosFile` halts on missing `photos.json` (`#975`):** Existing unit tests in `dev-render-satellite/test/` or `test-audit-satellite-network/test/` may omit `photos.json` on synthetic sites. *Removal:* grep all `loadPhotosFile` / `06-images/photos.json` test fixtures during charting; distinguish `network-build` gate enforcement from low-level helper tolerance if needed.
6. **`Ajv2020({ useDefaults: true })` mutating caller-owned config objects (`#990`):** Ajv mutates in place when `useDefaults: true`, which can surprise tests asserting immutability or reusing fixture objects across cases. *Removal:* clone parsed JSON inside `readSatelliteConfig` / `assertValidSatelliteConfig` (or note `readJson` already returns a fresh object per call).
7. **Deleting `kit/thank-you.astro` (`#979`) while an unlisted prompt or test reads it:** `open-event-items.test.ts:163` reads it directly, and `ga4-direct.md`/`gtm.md` name it. *Removal:* grep the whole repo for `thank-you.astro` before deletion and verify `test:open-event-items` + `contracts:verify` pass after repointing to `kit/status-lead.js`.
8. **Adding `Bash` to the 4 batch skills (`#985`) tripping a skill-shape or least-privilege test:** `scan-skill-shape.ts` or hook tests may assert `allowed-tools` lists on those 4 skills. *Removal:* grep for `test-check-batch`, `design-variant-batch`, `test-schema-batch`, `test-meta-tag-batch` across `.claude/hooks/tests/` before handoff.
9. **Breaking `blepsis` Maps cookie persistence while fixing `#959`:** Switching to ephemeral per-session profiles breaks Google Maps consent cookies relied on by `search-providers.md` § Procedure. *Removal:* preserve the dedicated profile and solve ownership via owner-PID/idle reaping instead of fresh profiles.

---

## 6. External operations needing a charting proof before handoff

1. **`bunx biome lint --diagnostic-level=error .claude integrations shared` (`#968`):** Already proved exit 0 / 0 noise on clean tree; during charting, plant one deliberate error-severity rule hit and confirm exit 1 + exact file:line printed despite the ~29.5k warnings/infos.
2. **`bun test` preload `process.argv` & `afterAll` behavior on Bun 1.4.5 (`#997`, `#987`, `#984`):** Prove what `process.argv` exposes inside `spec-sandbox-preload.ts` under `bun test f1 f2`, `bun test --isolate f1 f2`, and `bun test --parallel=4 dir/`; prove `afterAll` fires on `createFixtureRoot` when a later `beforeAll` or sibling `createFixtureRoot` throws; prove `GIT_CEILING_DIRECTORIES` isolates `step-commit.test.ts` when `TMPDIR` is inside a git worktree; record before/after timings (`3a`).
3. **`blepsis` CLI (`launch --headed`, `list_tabs`, `quit`) & `scripts/cdp-core.mjs` (`#959`):** Inspect the real `Tamdoma/blepsis` checkout (not present at `/home/ivan/Work/infra/tamdoma/blepsis` or `/home/rudi/src/blepsis` from this workspace) and prove `browser_already_running` output shape + live dead-PID/idle reclaim without losing Maps profile cookies.
4. **`node` module resolution for `@babel/parser` in `migrate-to-baseline.js` (`#966`, `#991`):** Prove whether `node .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` resolves `@babel/parser` when executed against an external consumer project directory (and run `test:version-migration`).
5. **`git` detached-HEAD / non-`main` release build (`#971`):** Prove `buildReleaseCommit({ repoDir, ref: "HEAD", ... })` in `admin-factory-update/scripts/release-build.ts` succeeds on a detached HEAD commit differing from `refs/heads/main`.
6. **`Ajv2020({ useDefaults: true })` against `satellite-network-config.schema.json` (`#990`):** Prove nested `strategy.audit_evidence_ttl_days` populates to `30` on both shipped example configs without failing `test:satellite-network`, `test:audit-satellite-network`, or `test:satellite-network-paths`.
7. **Direct `claude` Skill invocation of a forked batch skill with `Bash` in `allowed-tools` (`#985`) — if live-verified:** Or confirm via `skills:scan` + `contracts:verify` + `hooks:selftest` that adding `Bash` to the 4 batch skills passes every static/runtime contract.
8. **`bun run integration portal|formspark` mocked-fetch test runner (`#986`):** Prove `test:integrations` and `integrations:verify` pass with `encodeURIComponent` on IDs containing `/`, `?`, `#`.
