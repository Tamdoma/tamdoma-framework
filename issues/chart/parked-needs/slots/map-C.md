# Territory map, slot C: parked-needs

Audited against `framework` `main` `7277b65be1` (2026-12-03), Buffalo Exterminators (`12d61837f`, `stash@{0}`, `0c0770e0a`, `96fc42a5b`), and the five earlier chart records (`analytics-port`, `truthful-gates`, `walk-stop-truth`, `satellite-live-edge`, `satellite-state-truth`). No `.env` file was opened.

---

## 1. Per-report audit on `main` (`7277b65be1`)

### `#809` — Variant parity scope, timeouts, mobile viewport, and stale `_variant-code/`
- **State on `main`:** **Reproduced in full (items 1–8).**
  - `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`: `diffBoxes` (lines 118–132) still fails on `y`, `height`, and dist-only `[data-section]` elements; `runParity` (lines 235–247) uses one 1440×900 context, no `scrollbar-gutter: auto` reset, and fails `code-selectors` on every unmatched manifest selector without checking mockup-load presence; `runScenario` (lines 165–187) ignores per-scenario `viewport`, accepts unknown `args` keys silently, and runs actions with no timeout or error catch.
  - `verify-variant-parity.ts` is still **not** in `.claude/skills/dev-build-astro/verification-gates.json` (still prose in `subroutines/phases/post-build-gate.md:104`).
  - `.claude/skills/design-create-components/kit/contracts.md` (`_motion-record.json Schema`) still lacks `scenarios[].viewport` and allowed `args` rules.
- **Buffalo fix (`stash@{0}`):** Covers items 1–7 (107 lines in `verify-variant-parity.ts`, `contracts.md`, `component-construction.md`, `post-build-gate.md`, `fail-layout-box`, plus 6 new fixture dirs); does **not** cover item 8. **Drifted on `main`:** `verify-variant-parity.ts` gained shared-browser injection (`launchStats`, `ParityDeps`), monotonic `performance.now()` (`clock-step`), `os.tmpdir()` scratch root, `--check-mime`, and CLI failure output; `contracts.md` and `post-build-gate.md` also moved (`thin_form`, `build-entry.ts`, `metadata-boundary`). Hunks must be merged onto `main`, never copied raw.
- **Needs:** One leaf (`parity-mockup-scope`, closes `#809`).

### `#810` — Build-verify CSP compile drops font and embed sources and exits 0
- **State on `main`:** **Half-landed (font fixed; embed + `data:` + gate registration still open).**
  - **Already landed (`a0b0d4ef78`):** `.claude/skills/_shared/libraries/csp/discovery.ts` (`discoverFontDeliveryNotes`) discovers `<project>/font-delivery.json` and `<project>/src/offers/<slug>/font-delivery.json`; `write-policy.ts` (`REMOVED_FLAGS`) removed `--font-delivery`, `--out-headers`, `--out-policy` and owns fixed outputs (`public/_headers`, `csp-policy.json`, `src/emdash/csp-policy.json`).
  - **Still reproduces:** `write-policy.ts` (`parseArgs`, `collectContributions`) and `verify-csp-freshness.ts` (`parseArgs`, `run`) still take manual `--embed <path>` flags. **New drift since `truthful-gates`:** `.claude/skills/dev-build-astro/scripts/build-entry.ts` (added in `754625f4cb`) wraps `write-policy.ts` and also accepts/forwards `--embed` (lines 14, 74, 89, 216); `phases/setup.md:88`, `phases/build-verify.md:160,165`, `phases/post-build-gate.md:197,208` still pass `--embed`. `verify-csp-freshness.ts` is still **not** in `verification-gates.json` (still prose in `post-build-gate.md:205–209`).
  - **Also on `main`:** `write-policy.ts` `embedContributions` (line 311) calls `urlOrigin(filePath, 'source', doc.source)` unconditionally, rejecting `source: "data:"` (which `csp/compile.ts` `compileCsp`/`renderSource` already renders cleanly).
- **Buffalo fix:** `stash@{0}` adds `findEmbedNotes` (`/^csp-embed-.*\.json$/`) and removes `--embed`, but predates `headers-cache-region`, `csp/discovery.ts`, and `build-entry.ts`, so it cannot apply directly (`discovery.ts:7` explicitly reserved space for `csp-embed-notes`). Buffalo commit `96fc42a5b` (2026-12-01) adds `doc.source === 'data:'` in `embedContributions` for Elfsight font embeds.
- **Needs:** One leaf (`csp-embed-notes`, closes `#810`).

### `#811` — Tailwind v4 `@layer utilities` role classes fail with variants and `.prose` beats carried `.h2`
- **State on `main`:** **Reproduced in full (both defects).**
  - `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`: line 9 still mandates "custom utilities inside `@layer utilities`"; lines 73–88 ("Runtime Binding") define `.bg-surface-base` and `.text-role-*` inside `@layer utilities`, while line 123 uses `prose-headings:text-role-heading` and `prose-a:text-role-link` (do not compile in Tailwind v4 without `@utility`). `tailwind-integration-reference.md` duplicates the broken guidance.
  - `subroutines/phases/tailwind-setup.md:52` imports `./variant.css` into `layer(components)` with no rule protecting carried headings inside `.prose` wrappers from `@tailwindcss/typography`'s `.prose h2`.
  - Root `package.json` has no `tailwindcss` / `@tailwindcss/node` / `@tailwindcss/typography`; `dev-build-astro/kit/pattern-package.json` pins `tailwindcss: 4.3.3` and `@tailwindcss/vite: 4.3.3` but omits `@tailwindcss/typography`.
- **Buffalo fix (`0c0770e0a`):** Fixed on site (`website/src/styles/app.css` defines `@utility text-role-*`; `not-prose` on carried headings in `SectionAboutStory.astro` / `SectionPreventionPlans.astro`). Applies cleanly as the oracle for the framework guide and compile test.
- **Needs:** One leaf (`tailwind-v4-guide`, closes `#811`).

### `#856` — Satellite `network-research` worker read sibling client repos and passed all checks
- **State on `main`:** **Half-landed (file tools closed; Bash route still wide open).**
  - **Already landed (`satellite-state-truth`):** `.claude/hooks/pretool/pretool-read.ts` (`worker-file-read-scope`, wired to `Read|Grep|Glob` in `.claude/settings.json:129–136`) blocks bound forked workers (`agent_id` + `session_id` + running dispatch) from reading outside `repoRoot()`, `rootSpecDir()`, lexical `.claude`/`node_modules`, and their own session folders.
  - **Still reproduces:** `.claude/skills/arch-discover-providers/SKILL.md:12` grants unconstrained `Bash` (`allowed-tools: [Read, Write, Bash, WebSearch]`) while only needing its own scripts (`build-providers.ts`, `build-pools.ts`, `dilutor-fit`, `topic-facts`) and `blepsis` Maps reads (`search-providers`). `.claude/hooks/pretool/pretool-bash-lease.ts` only blocks `(select-mockup|approve-checkpoint)\.ts`; it enforces zero repo/path/command boundary for forked workers. `.claude/settings.json` ships verbatim to consumers (`admin-factory-update/scripts/release-build.ts` only drops `issues/`, release workflow, and test history) and has no sandbox; host `additionalDirectories` still contains `/home/ivan/Work` (N9 leaves host config unchanged).
- **Needs:** One leaf (`worker-bash-read-scope`, closes `#856`).

### `#848` & `#858` — Forked worker stops without log (`#848`) or with self-matching background shell (`#858`)
- **State on `main`:** **Half-landed (observational fixes landed; `SubagentStop` refusal and `run.md` wait contract still open).**
  - **Already landed (`walk-stop-truth`):** `skill-completion.ts:328–337` records `NO_LOG: returned without its log` instead of `killed run`; `subagentstop-skill.ts:152–154` calls `queueShellStallNotice` naming shell id and description on handed-back `shell-running` suspensions; `hook-state-tracking.ts` exposes `evaluateAgentStop` (line 2016) and records `shell-running` conditions (line 1990).
  - **Still reproduces:** `.claude/hooks/posttool/subagentstop-skill.ts:18, 209` still always exits 0 ("never blocks the worker shutdown"), so a forked worker skipping `outputs.log_path` (`#848`) or handing back with an open background shell (`#858`) shuts down instead of finishing its obligation. Additionally, `.claude/skills/dev-render-satellite/subroutines/phases/run.md:35–37` gives no foreground/wait instruction for `run-sites.ts`, leaving the free choice that produced the self-matching `pgrep -f` loop.
- **Needs:** One leaf (`subagentstop-refusal`, closes `#848` and `#858`).

### `#795` — Analytics API apply arm port and live readback
- **State on `main`:** **Code port ALREADY LANDED; only the locked `Done when:` live readback remains.**
  - **Already landed (`5fe7237ca2`..`dd4e367f0a`, plus `native-ads-tags`):** `_shared/libraries/google-api/index.ts`, `SK/scripts/{google-targets,check-google-access,apply-gtm-api}.ts`, `SK/test/apply-gtm-api.test.ts`, updated `gtm-import-rules.js`/`verify-gtm-import.js`/`verify-analytics-apply.js`/`goal-to-gtm.md` are all on `main`, and all 9 legacy files (`gtm-api.md`, `ga4-admin-api.md`, `resolve-target.md`, `workspace-resolver.md`, `execute-api-sequence.md`, legacy templates) are deleted.
  - **CRITICAL DRIFT since `analytics-port` (2026-11-22):** `native-ads-tags` (`ec8926a7d5`, `075b582e1b`, `51cec2ccdc`) changed `apply-gtm-api.ts`: `runApply(client, deliverableDir, now, googleAds: GoogleAds | null)` now requires a 4th argument, and CLI `parseArgs` (lines 618–624) **requires** `--integrations-path <google-analytics.yaml>` (optional `--blueprint`). The Nov 22 `buffalo-live-readback` draft (`bun apply-gtm-api.ts --deliverable-dir <temp copy>`) would fail usage on current `main`!
  - **Buffalo artifacts today:** The three saved deliverable files in Buffalo's `.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/` still match the Nov 22 sha256s byte for byte (`be935517...`, `3bb69ab3...`, `6a6a95e7...`), and Buffalo's `.spec/shared/business/integrations/google-analytics.yaml` holds `container_public_id: GTM-WM22RG2N`, `property_id: 423666683`, `measurement_id: G-XT58L4S378`, and `google_ads: { method: none }` (added 2026-11-30).
- **Needs:** One updated leaf (`buffalo-live-readback`, closes `#795`).

### `#855` — Satellite deploys end `live` with `http://` returning 200 and `www.` unresolved
- **State on `main`:** **Reproduced in full.**
  - `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:585` binds `customDomains: [run.domain]` (apex only); no `always_use_https` PATCH exists in `dev-cf-domain-purchase`, `dev-cf-pages-deploy`, or `_shared/libraries/cf-workers-deploy/index.ts`.
  - `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (`emittedPageUrls`, `checkUrlSmoke`) requests only emitted `https://<apex>` URLs; neither `http://<domain>/` nor `https://www.<domain>/` is ever checked or reported.
  - Under N7 declined and signpost `5a(2)` ("No Cloudflare change of any kind") + `4a` (Take proof rule), no live Cloudflare deploy or `always_use_https` PATCH can be proved during charting.
- **Needs:** Either one local-proof leaf reporting edge-redirect status on deploy (`edge-redirect-report`) with setters cut to Off route, or leaving `#855` fully Off route (see Fork 5.1).

---

## 2. Material forks per chart, trade-offs, and pitfalls

### Chart 1: `build-gates` (`#809`, `#810`, `#811`)

- **Fork 1.1 (`#809` item 8 & gate registration):**
  - *Option A (pick):* Merge Buffalo `stash@{0}` items 1–7 onto `main`'s shared-browser/monotonic `verify-variant-parity.ts`; register `variant-parity` in `verification-gates.json` (route `build-verify`, `timeout_ms: 600000`, CLI `--variant --library --dist --out`, auto-reading `_variant-code/manifest.json` and `_motion-record.json` beside `--library`, deleting `--code`/`--record` and the `post-build-gate.md:104` prose step, binding `chosen_variant_path` on `build-verify` blueprints); on missing carried selector, fail naming both causes (`dev-build-astro` dropped it, or the site changed after carry and `design-create-components` owns `_variant-code/`).
    - *Breaks/invites later:* Requires updating the 6 new + existing parity fixtures to `_variant-code/` layout and updating `gate-route-binding-live-list.test.ts` / `deferred` list; a manual post-review `build-verify` rerun after a footer redesign still requires updating `_variant-code/` (honest, not silently skipped).
  - *Option B:* Port `stash@{0}` as a standalone prose script without registering it in `verification-gates.json` or removing `--code`/`--record`.
    - *Breaks/invites later:* Leaves `verify-variant-parity.ts` as the only hand-run gate outside the runner, inviting skipped runs and argument mistakes.
  - *Option C:* Drop `code-selectors` completely or suppress parity after any review manifest.
    - *Breaks/invites later:* Renamed sections still fail `diffBoxes`/scenarios, and review suppression disables layout/motion checks permanently after the first review round.
  - *Pitfalls & removals:* Overwriting `main`'s `launchStats`/shared-browser/`clock-step` when merging `stash@{0}` → removed by keeping `selfTest` launch-budget/import-safety/clock-step assertions green; `GATE_ARTIFACT_NOT_FILE` if `--out` folder is listed in `artifacts` → removed by listing only `${project_path}/.variant-parity/parity-report.json` (or `[]`) and asserting in gate-binding tests; missing `_variant-code/` on non-variant sites → removed by clean exit-0 no-op when `_variant-code/` is absent.

- **Fork 1.2 (`#810` embed discovery, `build-entry.ts`, `data:` scheme, gate registration):**
  - *Option A (pick):* Add `discoverEmbedNotes(project)` (`/^csp-embed-.*\.json$/`, sorted) to `_shared/libraries/csp/discovery.ts` beside `discoverFontDeliveryNotes`; move `--embed` into `REMOVED_FLAGS` (exit 2) in `write-policy.ts`, `verify-csp-freshness.ts`, AND `dev-build-astro/scripts/build-entry.ts`; register `csp-freshness` in `verification-gates.json` on route `build-verify` (deleting the prose CSP pre-check in `post-build-gate.md:205–209` and `--embed` in `setup.md`/`build-verify.md`/`csp-security-guide.md`); accept `source: "data:"` in `embedContributions` (Buffalo `96fc42a5b`) **only for safe non-executable kinds (`font`, `img`, `style`)** — rejecting `data:` on `script`, `frame`, `fetch`, `form`!
    - *Breaks/invites later:* Any external script still passing `--embed` exits 2 immediately (clean cutover, signpost `6a`); scoping `data:` prevents an embed note from injecting `script-src data:` XSS.
  - *Option B:* Same discovery and `--embed` removal, accepting `data:` for any request kind (exact `96fc42a5b` one-liner).
    - *Breaks/invites later:* Allows `data:` in `script-src` or `frame-src`, weakening CSP security guarantees.
  - *Option C:* Leave `data:` out of `#810` and only do embed discovery + gate registration.
    - *Breaks/invites later:* Buffalo's `96fc42a5b` local edit remains uncovered, blocking `framework:update` on Buffalo (violating `walk-exits` `5a`).
  - *Pitfalls & removals:* Missing `build-entry.ts` when removing `--embed` (not in Nov 22 draft!) → removed by updating `build-entry.ts` and its tests in the same leaf; `verify-csp-freshness.ts` `hasInputs` ignoring discovered embed notes → removed by checking `discoverEmbedNotes(project).length > 0` in `hasInputs`.

- **Fork 1.3 (`#811` Tailwind v4 `@utility` + `.prose` collision + compile proof):**
  - *Option A (pick):* Replace the `@layer utilities` surface and role rules in `tailwind-integration.md` with per-class `@utility` rules (both `bg-surface-*` and `text-role-*`), delete the duplicate block in `tailwind-integration-reference.md` (point to `tailwind-integration.md`), document `not-prose` on carried mockup headings inside `.prose` wrappers (matching Buffalo `0c0770e0a`), pin `@tailwindcss/typography` `0.5.20` in `kit/pattern-package.json`, and add `tailwindcss` `4.3.3` + `@tailwindcss/node` `4.3.3` + `@tailwindcss/typography` `0.5.20` to framework `devDependencies` for a real compile test proving `prose-headings:text-role-heading` and `prose-a:text-role-link` emit CSS.
    - *Breaks/invites later:* Moving `bg-surface-*` as well as `text-role-*` to `@utility` prevents future variant failures (`hover:bg-surface-*`), while keeping `layer(components)` intact for Check 23; adds 3 devDependencies to framework `package.json`.
  - *Option B:* Move only `text-role-*` to `@utility` (matching Buffalo `0c0770e0a` literally) and keep `bg-surface-*` in `@layer utilities`, with a prose-only test (no devDependencies).
    - *Breaks/invites later:* No executable proof that the guide CSS compiles in Tailwind v4; `bg-surface-*` still fails with variants.
  - *Pitfalls & removals:* `not-prose` missed when carried CSS defines `.prose` itself → removed by stating in `tailwind-integration.md` and `tailwind-setup.md` that whenever `@tailwindcss/typography` is registered alongside carried mockup `.prose`/`.h2`, headings carry `not-prose` (and/or carried `.prose` does not collide with plugin defaults).

### Chart 2: `research-isolation` (`#856`)

- **Fork 2.1 (Closing the Bash cross-client read route while host `additionalDirectories` holds `/home/ivan/Work`):**
  - *Option A (pick):* Enforce Bash scope deterministically in `.claude/hooks/pretool/pretool-bash-lease.ts` for bound forked workers (reusing `pretool-read.ts`'s exact bound-caller check: `agent_id` + `session_id` + running dispatch + allowed-roots resolver):
    1. For `arch-discover-providers` (the research skill that leaked in `#856`), restrict Bash commands to an explicit script/tool allowlist — only `bun .claude/skills/arch-discover-providers/scripts/<script>.ts ...` (and `blepsis ...` if `search-providers` invokes it directly) with no shell chaining/subshells (`;`, `&&`, `||`, `|`, `` ` ``, `$(`) and no path arguments resolving outside `repoRoot()`/`rootSpecDir()`.
    2. For all other bound forked workers, refuse commands whose parsed path tokens resolve outside allowed roots (`repoRoot()`, `rootSpecDir()`, `.claude`/`node_modules`, session dirs, `/tmp`) or traverse above `repoRoot()` via `..`.
    Pair with one short non-reuse rule in `arch-discover-providers/subroutines/discovery/search-pools-citations.md`.
    - *Breaks/invites later:* Zero dependency on host `additionalDirectories` or consumer-only `settings.json` splits; cannot break framework worktrees or `blepsis`; stops 100% of real LLM sibling reads (`ls`, `cat`, `find`, `python`/`bun -e` reading sibling paths). Trade-off: lexical command gating is not an OS kernel sandbox against adversarial obfuscation, and any legitimate new script added to `arch-discover-providers` must live under its `scripts/` dir.
  - *Option B:* Build a consumer-only Claude Code `sandbox` settings pipeline in `admin-factory-update`/`release-build.ts` emitting `sandbox.enabled: true` + `sandbox.filesystem.denyRead` on parent client dirs.
    - *Breaks/invites later:* Splits `.claude/settings.json` between framework and release branches (adds release/update machinery); **unproven** whether `sandbox.filesystem.denyRead` overrides host `additionalDirectories: ["/home/ivan/Work"]` or breaks headed `blepsis` Chromium / `git` worktrees — requires a charting probe under N8/N9 first.
  - *Option C:* Prose-only ban in `arch-discover-providers/SKILL.md` and `search-pools-citations.md`.
    - *Breaks/invites later:* Violates signpost `3a`; already failed in `#856` r2 (reused 2 of 65 topics despite an explicit handoff ban).
  - *Pitfalls & removals:* Blocking legitimate `arch-discover-providers` commands (e.g., `blepsis` Maps read, `git rev-parse`, `bun .claude/skills/...`, `cd <repo> && bun ...`) → removed by inspecting every Bash command across all `arch-discover-providers` subroutines during charting and covering them in unit tests; blocking unbound main-session or issue-workflow agents → removed by gating only on `pretool-read.ts`'s shared bound-worker predicate (`agent_id` + `session_id` + running dispatch); client content leaking into fixtures (`5a(3)`) → removed by synthetic sibling-folder tmpdir fixtures only.

### Chart 3: `worker-stop-truth` (`#848`, `#858`)

- **Fork 3.1 (`SubagentStop` refusal contract for missing log and open background shell):**
  - *Option A (pick):* In `.claude/hooks/posttool/subagentstop-skill.ts`, before `recordAgentStop`, pre-judge with `evaluateAgentStop` (writing no stop event for a refused stop). Emit a Claude Code `SubagentStop` block decision (`decision: "block"`, `reason: ...`) naming every unmet obligation when:
    1. A bound dispatch's stop is `terminal` and its declared `outputs.log_path` is absent (or predates admission) (`#848`), AND/OR
    2. A bound dispatch's stop is `suspended` with `shell-running` conditions after handback (`#858`), telling the worker to stop or wait for the named shell ids before stopping.
    **Loop cap:** check `raw.stop_hook_active === true` (or a per-dispatch refusal counter capped at 1) so a worker that genuinely cannot satisfy the obligation falls through to normal completion/suspension on the second stop instead of looping forever. Also add a 1-line foreground/timeout rule to `dev-render-satellite/subroutines/phases/run.md` ("run `run-sites.ts` in the foreground with Bash timeout; never poll with a background `pgrep -f` loop") to remove `#858`'s free choice at the producer (signpost `3a`).
    - *Breaks/invites later:* Recovers both lost paid audits (`#848`) and stalled builds (`#858`) inside the same worker turn across all skills once. Trade-off: requires verifying via the N8 charting probe that a blocked subagent actually receives `reason`, retains permission to write the log and `TaskStop` its shell, and that `stop_hook_active` behaves as expected in the installed Claude Code CLI.
  - *Option B:* Refuse only missing logs (`#848`) at `SubagentStop`; keep `#858` as notice-only plus `run.md` foreground instruction (if the charting probe shows forked subagents lack `TaskStop` or cannot stop a background shell after block).
    - *Breaks/invites later:* A worker in another skill that backgrounds a self-matching loop still stalls phase close until the orchestrator runs `TaskStop` + recheck.
  - *Pitfalls & removals:* Infinite refusal loop burning tokens if worker cannot write log or stop shell → removed by `stop_hook_active` / max-1-refusal cap verified in the probe and unit tests; `recordAgentStop` polluting ledger before refusal → removed by pre-judging with `evaluateAgentStop` and returning block before `recordAgentStop`; false refusal on `NO_LOG`-exempt or failed/halted dispatches without `outputs.log_path` → removed by refusing only when the handoff declares `outputs.log_path` and no fresh log exists; false refusal on normal mid-run background wait before handback → removed by refusing `shell-running` only when `handback !== null`.

### Chart 4: `analytics-live-readback` (`#795`)

- **Fork 4.1 (Updating the Nov 22 `buffalo-live-readback` leaf for `native-ads-tags` drift and verifying R2 vs R1):**
  - *Option A (pick):* Update the Nov 22 `buffalo-live-readback` leaf for `main`'s current `apply-gtm-api.ts` signature: commit the 3 Buffalo deliverable files (exact sha256s verified above) **plus** a minimal `google-analytics.yaml` fixture (`google_ads: { method: none }`, matching Buffalo's live integrations file without secrets); run the write-refusing guard (`runApply(wrappingClient, tempCopy, now, null)` — forwards GETs, records them, throws on POST/DELETE) and the CLI (`bun SK/scripts/apply-gtm-api.ts --deliverable-dir <tempCopy> --integrations-path <fixture/google-analytics.yaml>`), verifying `run: readback-only`, `readback.matched: true`, empty diffs/missing key events, and `redact(text) === text`; commit the sanitized GET recording and add the offline replay test (plus deliberate-break mutation check) to `SK/test/apply-gtm-api.test.ts`.
    - *Breaks/invites later:* Satisfies seed `#795` `Done when:` under reading R2 with zero live writes (`5a(1)`), and adds real Tag Manager API readback regression coverage to `SK/test/`. Trade-off: if Buffalo's live container drifted from v10 since 2026-11-20 (e.g., manual edits or the 2026-11-30 landing-pages work touched `GTM-WM22RG2N`), the write-refusing guard will throw and stop for the operator as a needs row (`5a(1)`).
  - *Option B:* Require a fresh live publish from framework code (reading R1).
    - *Breaks/invites later:* Violates signpost `5a(1)` ("a run that would publish a new GTM version or change GA4 stops and becomes a needs row") and re-parks `#795` on a new live-write grant.
  - *Pitfalls & removals:* Old Nov 22 CLI command failing with missing `--integrations-path` → removed by including `--integrations-path` in the updated brief and passing `googleAds: null` to `runApply`; token leak in committed recording → removed by checking `redact(text) === text` via `_shared/libraries/secret-env` before writing; `.env` location uncertainty (`framework/.env` vs Buffalo `.env`) → checked by key-name presence only (`printenv`/script check, never opening `.env`) before handoff; unexpected write on live client container → removed by the write-throwing client wrapper on the guard run BEFORE the CLI run.

### Chart 5: `satellite-https-edge` (`#855`)

- **Fork 5.1 (What ships under N7 declined and signpost `5a(2)` "No Cloudflare change of any kind"):**
  - *Option A (pick):* Ship a deterministic, locally proven **non-blocking edge-redirect report** in `dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` (and `deploy_log.json`): after emitted URLs pass, issue two fast single-shot `redirect: "manual"` checks — `http://<domain>/` and `https://www.<domain>/` (using a short bounded timeout, **never** the 1800s `resolveLivenessAddresses` settle loop) — and record `edge_redirects: { http_to_https, www_to_apex }` (`ok` / `mismatch` / `unreachable`) in `deploy_log.json` and console output without halting the deploy. Cut both Cloudflare write setters (`always_use_https` PATCH and `www` `_redirects` Worker) to Off route under `4a` + `5a(2)` + N7, and **keep `#855` open** for the setters (or close `#855` only if A rules Expected behavior's "or the deploy reports that it does not" satisfies it — C recommends keeping `#855` open for the setters and recording the reporting leaf as landed).
    - *Breaks/invites later:* Stops deploys from silently claiming clean `live` when `http://` serves 200 or `www.` fails DNS, gives real live data on the very next production deploy without breaking it, and requires zero Cloudflare API calls. Trade-off: does not automatically fix `http://` or `www.` on new networks until a live deploy proof is granted.
  - *Option B:* Also ship the `www` `_redirects` static-assets Worker (proving `_redirects` locally with `wrangler dev` probes U1–U3, reusing existing `renderWorkersStaticAssetsConfig`/`wrangler deploy` machinery) while cutting only `always_use_https` PATCH to Off route.
    - *Breaks/invites later:* Hands off a custom-domain `www` deploy with no recorded custom-domain capture, contradicting `5a(2)`'s strict Take cut ("hands off nothing unproven").
  - *Option C:* Ship no leaf; keep `#855` whole in Off route (identical to `satellite-live-edge` 2026-11-24).
    - *Breaks/invites later:* Leaves `#855` untouched despite N7's "do your best", and deploys continue giving zero visibility into `http://` and `www.` failures.
  - *Pitfalls & removals:* 30-minute hang per site if `www.` has no DNS record → removed by using a single bounded request/DNS lookup (e.g., 5–10 s) instead of `resolveLivenessAddresses`'s 1800 s settle loop; breaking existing `url-smoke` tests or `dryRun` → removed by keeping `dryRun` skipped and testing against a local `http.createServer` mock for 301/308 pass, 200 mismatch, and connection-refused `www.`.

---

## 3. External operations & required charting proofs

| Chart / Leaf | External operation | Charting proof required | Status / Limit |
|---|---|---|---|
| **1. `build-gates`** (`#809`, `#810`, `#811`) | None (local Playwright Chromium for `#809`, pure Bun tests for `#810`, `@tailwindcss/node` compile for `#811`; note adding 3 npm devDeps for `#811` uses package registry at implement time) | Local `bun run test:variant-parity`, `bun test csp-*`, scratch `@tailwindcss/node` compile of guide CSS | Ready now; zero live/paid calls |
| **2. `research-isolation`** (`#856`) | None under Option A (`pretool-bash-lease.ts` hook tests on synthetic tmpdir sibling repos). *(Under Option B sandbox: needs a live nested `claude -p` sandbox `denyRead` probe under N8/N9)* | Local hook unit tests (+ `arch-discover-providers` command audit) | Ready now under Option A; zero client content in fixtures (`5a(3)`) |
| **3. `worker-stop-truth`** (`#848`, `#858`) | Nested `claude -p` paid launch (`--model claude-haiku-5-5`, explicit `--allowedTools`, **never** `--permission-mode bypassPermissions`) | **1 required charting probe** under standing grant (`3b`, 2026-11-23) + N8: scratch `context: fork` skill that (a) omits its log and (b) leaves a background `sleep` shell, with a `SubagentStop` hook returning `decision: "block"`, proving the worker resumes, writes the log, stops the shell (testing whether `TaskStop` works in a fork), and honors `stop_hook_active` | Ready under N8 (`Bash(claude -p *)`); watchpoint if wider `--allowedTools` triggers host classifier |
| **4. `analytics-live-readback`** (`#795`) | Live read-only Google Tag Manager + GA4 Admin GET calls on Buffalo (`GTM-WM22RG2N`, property `423666683`, stream `G-XT58L4S378`) under N5 `buffalo-live-readback` grant | **Pre-handoff readiness check:** verify `GOOGLE_OAUTH_*` key names are present (never print values, never open `.env`) and run `check-google-access.ts` (read-only) to confirm keys reach Buffalo's container and live version is v10 before handing off | N5 supplied; if live drifted and would write, stop as needs row (`5a(1)`) |
| **5. `satellite-https-edge`** (`#855`) | None under Option A (local mock HTTP server tests only). *(Cloudflare `always_use_https` PATCH and custom-domain `www` deploy are cut to Off route under `5a(2)` / N7)* | Local `http.createServer` unit proof for `checkUrlSmoke` edge-redirect report | Ready now under Option A; zero Cloudflare calls (`5a(2)`) |

---

## 4. Proposed split and order

Keep signpost `7a`'s five-chart split and order, with one refinement on Chart 4's scope (it is now a single readback leaf, not a full port):

1. **`build-gates` (`#809`, `#810`, `#811`)** — 3 independent leaves (`parity-mockup-scope`, `csp-embed-notes`, `tailwind-v4-guide`). Highest immediate payoff, zero external calls/probes, unblocks `build-verify` and `framework:update` on Buffalo.
2. **`research-isolation` (`#856`)** — 1 leaf (`worker-bash-read-scope`). Closes the remaining Bash cross-client data boundary under N9 without waiting on host config.
3. **`worker-stop-truth` (`#848`, `#858`)** — 1 leaf (`subagentstop-refusal`). Shares one N8 explicit-tools `claude -p` probe; stops silent lost audits and stalled builds.
4. **`analytics-live-readback` (`#795`)** — 1 leaf (`buffalo-live-readback`). Refined from "analytics API port": the port already landed on `main`, so only the updated `native-ads-tags`-compatible readback fixture/run remains under N5.
5. **`satellite-https-edge` (`#855`)** — 1 leaf (`edge-redirect-report`, non-blocking deploy visibility; Cloudflare write setters cut to Off route under N7/`5a(2)`). Lowest urgency and proof ceiling, runs last.

No report closes outright as "already fixed": `#809`, `#811`, `#855` reproduce whole; `#795`, `#810`, `#848`, `#856`, `#858` are half-landed with verified remaining work on `main` `7277b65be1`.
