# Split proposal: lean-tests (slot C)

Independent leaf tree and handoff evidence for `issues/chart/lean-tests/slots/split-brief.md`, computed on `main` HEAD `a68771f027cb807fdd90e9891556d4f9f59483f2` (2026-12-04). All taken forks (`kept-set`, `regrowth`, `flaky`, `cut-rule`, `fixtures`, `wiring`) and `shapes.md` (`## Handoff tree`, `## Leaf files`, `## Preflight and validation`) plus `standing-design.md` apply. Because `Tamdoma/akrogon#187` is not yet landed, every brief states proofs as records rather than new permanent tests (beyond the new technical-SEO spine and the named `cheap` brake checks), and no leaf touches any path under `issues/`.

Reproducible measurement scripts:
- `issues/chart/lean-tests/slots/split-C-scripts/class-audit.py` (`SEED = 20261204`)
- `issues/chart/lean-tests/slots/split-C-scripts/area-partition.py`

---

## 1. Handoff Tree

**Owner shape:** One epic (`issues/open/lean-tests/EPIC.md`) holding four grouped issues and **12 leaves**. An epic cleanly mirrors the four taken stages (`verify-foundations`, `script-class-cuts`, `area-test-audits`, `verify-wiring-collapse`) without ordering markers in slugs. Zero collisions against all 2,140 existing open/closed directory names (Probe 5).

```text
issues/open/lean-tests/
  EPIC.md
  verify-foundations/ISSUE.md
    unlock-aliases-and-gate-renderers/
    trim-seo-and-backlink-spines/
    trim-voice-and-site-spines/
    add-technical-seo-spine/
  script-class-cuts/ISSUE.md
    remove-script-decided-tests/
  area-test-audits/ISSUE.md
    audit-emdash-suite/
    audit-cloudflare-deploy-suite/
    audit-satellite-suite/
    audit-astro-design-suite/
    audit-shared-integrations-suite/
    audit-hooks-domain-suite/
  verify-wiring-collapse/ISSUE.md
    collapse-verify-to-roots/
```

### Issue 1: `verify-foundations` (4 parallel leaves, `max_active: 4`)

#### Leaf 1.1: `unlock-aliases-and-gate-renderers`
- **What:** Add a narrow path-gated allowlist in `verify-aliases.test.ts` so on-demand and duplicate-runner scripts can leave default verify while their production files stay on disk, and move the 52 frozen satellite renderer version checks out of default verify into a fail-closed path-triggered sweep (`flaky 3a`, `wiring 1a`). Keep the newest renderer version (`1.19.0`) inside the default satellite end-to-end check.
- **Owned folders & `package.json` lines:** `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts`, `.claude/skills/dev-render-satellite/test/record-expectations.ts`, new `.claude/skills/dev-render-satellite/scripts/run-renderer-sweep-if-changed.ts` (and committed Bun-version stamp), `package.json` lines for `test:renderer-expectations` / `verify:renderers` and `framework:verify:rest-d`.
- **`blocked-by`:** `[]` (prerequisite root).
- **Done-criteria:**
  1. Running the renderer sweep script against a clean diff touching no `renderers/` path and matching the committed Bun version skips the frozen renderer versions and exits zero while logging the skip reason.
  2. Running the renderer sweep script when a file under `.claude/skills/dev-render-satellite/renderers/` changes, when the Bun version differs from the stamp, or when `git` diff classification fails runs both frozen-version loops (`record-expectations` and frozen `site-address-binding`) and fails closed on any defect.
  3. The default satellite check still exercises the newest renderer (`1.19.0`) and catches a planted binding defect in `1.19.0` without running the frozen renderer versions.
  4. Removing a listed path-gated script from default verify passes the wiring check, while removing an unlisted script whose file stays on disk still fails loud.
- **Paid or live run:** No.

#### Leaf 1.2: `trim-seo-and-backlink-spines`
- **What:** Trim the SEO-planning (`ia-spine`) and backlink-audit (`backlink-audit-spine`) spines to their important outcomes, fix the `backlink-audit-spine` flake (`flaky 1a`), and deeply trim their 76.8 MB fixtures (29 files >512 KB) to compact stage envelopes, trimmed DataForSEO answers, and unified `meta.json` provenance with live prep-input validation (`kept-set 1a`, `fixtures 1a/2a`). Preserve all `capture-seo-planning.ts` `step-bench` input seeds untouched.
- **Owned folders & `package.json` lines:** `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/backlink-audit-spine.test.ts`, `.claude/hooks/tests/fixtures/ia-spine/`, `.claude/hooks/tests/fixtures/backlink-audit-spine/`. No `package.json` lines.
- **`blocked-by`:** `[]`.
- **Done-criteria:**
  1. Both trimmed spines pass headless with identical behavioral verdicts and consuming-script outputs before and after fixture trimming, with zero skipped cases and every dropped check recorded in the leaf report ledger.
  2. Every remaining file under `.claude/hooks/tests/fixtures/ia-spine/` and `backlink-audit-spine/` is 512 KB or smaller, duplicate `findings.json` copies are eliminated, and every kept recording carries unified `meta.json` provenance (`capture_command`, `source_revision`, `recorded_at`, `claude_version`, model, effort).
  3. Tampering with a committed capture input or breaking a stage contract causes each spine's startup prep validator to fail loud rather than pass stale outputs, and a planted stage defect turns each trimmed spine red (recorded in the report).
  4. `capture-seo-planning.ts` still resolves and validates every `step-bench` input seed cleanly against the trimmed fixture tree.
- **Paid or live run:** No (reuses committed recordings; re-record only if a prep contract drift requires one run under the standing `2026-11-23` grant).

#### Leaf 1.3: `trim-voice-and-site-spines`
- **What:** Trim the client-voice, composition, finished-site-review, media-intake, schema, CSP, and template-family spines to their important outcomes and deeply trim their ~90 MB fixtures (stripping wire/base64 bloat from kept transcripts, deduplicating `.mp4`/JSON copies, unifying `meta.json` provenance + live prep-input checks) (`kept-set 1a`, `fixtures 1a/2a`). Delete all 940 unread PNGs (45.2 MB) under `.claude/hooks/tests/fixtures/unit-outcome/` while keeping all walk-control JSONs, 5 walk-control `.jsonl` replays, and `capture-website.ts` `step-bench` seeds intact.
- **Owned folders & `package.json` lines:** `.claude/hooks/tests/{client-voice-spine,client-voice-spine-adaptations,composition-spine,finished-site-review,media-intake-spine,schema-spine,csp-spine,extract-template-family-spine,family-membership-spine}.test.ts` and their fixture folders plus `.claude/hooks/tests/fixtures/{mockup-video,mockup-bundle,unit-outcome}/` (PNGs only inside `unit-outcome/`). No `package.json` lines.
- **`blocked-by`:** `[]`.
- **Done-criteria:**
  1. Every trimmed spine and every walk-control replay under `unit-outcome` produces the identical behavioral outcomes before and after fixture trimming and PNG removal, with zero skipped cases.
  2. Every remaining file under the owned fixture folders outside the 5 listed `unit-outcome` walk-control `.jsonl` transcripts is 512 KB or smaller, zero unread `unit-outcome` PNGs remain, and kept recordings carry unified `meta.json` provenance.
  3. Each trimmed spine fails loud when a committed capture input breaks today's prep validator and goes red on a recorded planted stage defect.
  4. `capture-website.ts` still resolves and validates every `step-bench` input seed (including `website/inputs`, `research-after.md`, `ecommerce/records`, `composition-spine/live/design-system/tokens.yaml`).
- **Paid or live run:** No.

#### Leaf 1.4: `add-technical-seo-spine`
- **What:** Build one new headless `technical-seo-fix` end-to-end spine covering crawl ingestion, findings generation, and SEO-plan checks (`kept-set 1a`), proven to fail on a deliberately broken copy before passing. Deeply trim `test-audit-technical-seo/kit/fixtures/` and `.claude/hooks/tests/fixtures/technical-seo-crawl/` (17.7 MB, 11 files >512 KB) to representative crawl rows and compact outputs (`fixtures 1a/2a`).
- **Owned folders & `package.json` lines:** new `.claude/skills/test-audit-technical-seo/test/technical-seo-spine.test.ts` (wired via existing `test-audit-technical-seo` package script), `.claude/skills/test-audit-technical-seo/kit/fixtures/`, `.claude/hooks/tests/fixtures/technical-seo-crawl/`.
- **`blocked-by`:** `[]`.
- **Done-criteria:**
  1. The new headless technical-SEO spine runs the real crawl-ingest and plan-check scripts over recorded/trimmed inputs with no network or model call and passes end to end.
  2. A recorded deliberate break in crawl-finding extraction and a second deliberate break in plan validation each turn the new spine red before reverting to green.
  3. Every remaining file under `test-audit-technical-seo/kit/fixtures/` and `technical-seo-crawl/` is 512 KB or smaller while producing identical ingest/check classification outputs before and after trim, with unified `meta.json` provenance.
- **Paid or live run:** No (uses existing committed `modernmedicalfl-g2b-full` and `technical-page-inventory` inputs/outputs).

### Issue 2: `script-class-cuts` (1 leaf alone per `cut-rule 1a`)

#### Leaf 2.1: `remove-script-decided-tests`
- **What:** Delete all 61 operator-approved Step-1 files across the four script-decided file classes (18 one-off proof runners/importers including the Formspark proof runner and its 6 unwired checks under `kept-set 2a`, 2 deleted-part pins, 10 unwired dead tests, 31 wording/source-shape pins) together with their orphan fixture folders (`cut-rule 1a`, `fixtures 2a`). Deduplicate the 1 redundant `--self-test` (`test:script-execution-gate`) and the 2 Playwright `*.spec.ts` double runs (`emdash-kit/e2e.spec.ts`, `motion-probe.spec.ts`), removing now-empty `package.json` script lines and emitting scripted `Test-Change:` trailers.
- **Owned folders & `package.json` lines:** Exact 61 paths output by `class-audit.py` on HEAD plus their orphan fixtures (e.g., `fixtures/docs-identity-proof/`, `fixtures/log-facts-proof/`), plus the dead/deduplicated lines in `package.json` (`proof:internal-gate-function`, `test:script-execution-gate`, `--path-ignore-patterns` on `test:emdash-kit` and `test:audit-design-impeccable`, and scripts emptied by deletion).
- **`blocked-by`:** `[unlock-aliases-and-gate-renderers]` — consumes the narrow `verify-aliases` unlock so removing `test:script-execution-gate` (whose production file `verify-script-execution.js` stays on disk) passes `test:wiring-checks`.
- **Done-criteria:**
  1. None of the approved Step-1 files from the handoff approval list or their orphan fixture folders remain tracked on disk, and none of the risk-moved Step-2 files are deleted by this leaf.
  2. `test:script-execution-gate` no longer runs redundantly outside `scratch-root-inventory`, and neither Playwright browser spec (`emdash-kit` nor `motion-probe`) is loaded by a `bun test` directory script.
  3. The leaf's implementation report records a complete per-class cut ledger (removed paths, failure guarded, surviving catcher or accepted gap), and `bun run framework:verify:cheap` passes green.
- **Paid or live run:** No.

### Issue 3: `area-test-audits` (6 parallel leaves; Wave 1 = first 4 high-flake leaves, door/operator reviews Wave-1 yield report on main, Wave 2 = last 2 leaves)

Every Step-2 leaf applies the exact `cut-rule 1a/3a`, `flaky 1a`, `fixtures 1a/2a`, and `wiring 2a` procedure: script pre-sort (catchers/spines/replays protected, rescued first, often-changed never-red next), whole test cases judged with reason codes, second agent arguing against each delete, planted-defect proof in a scratch worktree for every redundancy claim and every risk-area delete, orphan/oversized fixtures in owned folders trimmed to `<= 512 KB`, custom runners judged with the same reason codes and survivors kept as written, dead `package.json` script lines removed, and scripted `Test-Change:` trailers.

#### Leaf 3.1: `audit-emdash-suite` (Wave 1)
- **What:** Audit all 97 surviving EmDash test files (29.4k LOC) and 1 custom runner (`test:e2e:emdash-kit`) test by test so redundant conversion/server matrices leave while non-redundant checks stay in default verify (`flaky 2`). Fix the cause of every surviving rescued test among the 24 rescued EmDash events (`flaky 1a`), tag surviving local-server/browser tests for the serial group, and replace the 20.0 MB static `gallery-1.jpg` with runtime temp-file generation (`fixtures 1a/2a`).
- **Owned folders & `package.json` lines:** `.claude/skills/dev-build-emdash/`, `.claude/skills/admin-emdash-fleet/`, `.claude/skills/dev-build-astro/test/emdash-kit/`, and their `package.json` script lines (`test:emdash-*`, `test:e2e:emdash-kit`).
- **`blocked-by`:** `[remove-script-decided-tests, trim-voice-and-site-spines]` — consumes the pruned baseline and trimmed website/CSP spines cited as surviving catchers.
- **Done-criteria:**
  1. Every EmDash test case and `test:e2e:emdash-kit` is audited with a reason-coded ledger and second-agent challenge recorded in the report, with every redundancy or risk-area deletion proven by a recorded planted defect turning its named catcher red.
  2. Each rescued EmDash failure source named in the ledger is either deleted under the cut rule or fixed at its root cause (no timing retries masking leaks), and every surviving browser/server check is marked for serial execution.
  3. Zero files under owned EmDash test-data folders exceed 512 KB (the 20.0 MB `gallery-1.jpg` is gone and `IMAGE_TOO_LARGE` refusal still triggers on a runtime-generated temp image).
  4. Surviving EmDash tests remain wired in default verify (`flaky 2`) and `bun run framework:verify:cheap` passes.
- **Paid or live run:** No.

#### Leaf 3.2: `audit-cloudflare-deploy-suite` (Wave 1)
- **What:** Audit all 27 surviving Cloudflare Workers/Pages/Domain-Purchase test files (28.6k LOC) and 2 custom runners, consolidating bloated `deploy-core` timing matrices while strictly protecting account-mismatch, spend, and destructive protection negatives (`cut-rule 1a`). Fix or remove the root causes of all 20 rescued Cloudflare deploy events (`deploy-core` SW-settle timing, `redeploy-reconcile`, `network-deploy`, `media-range`, `flaky 1a`).
- **Owned folders & `package.json` lines:** `.claude/skills/dev-cf-workers-deploy/`, `.claude/skills/dev-cf-pages-deploy/`, `.claude/skills/dev-cf-domain-purchase/`, and their `package.json` lines (`test:cf-*`, `test:sb-cf-domain-meta`).
- **`blocked-by`:** `[remove-script-decided-tests]` — consumes the pruned baseline so `package.json` and pure-class cuts do not collide.
- **Done-criteria:**
  1. Every test case and custom runner in the three Cloudflare skills is audited with a reason-coded ledger, second-agent challenge, and recorded planted-defect proof for every redundancy or risk-area delete.
  2. Every rescued Cloudflare deploy failure source named in the ledger (including `deploy-core` Playwright SW-settle waits and `redeploy-reconcile`) is either replaced by a deterministic state check, fixed at cause, or deleted with a proven catcher; surviving server/Miniflare checks are marked for serial execution.
  3. Account-mismatch, domain-purchase spend, and destructive-deploy protection negatives remain active and proven red on planted violations; `bun run framework:verify:cheap` passes.
- **Paid or live run:** No (N6: fixture-only proof by default).

#### Leaf 3.3: `audit-satellite-suite` (Wave 1)
- **What:** Audit all 159 surviving satellite test files (82.9k LOC) and 6 custom runners across the satellite network and content/render/audit skills, cutting duplicate unit matrices and brittle recorded-audit/evidence-replay bloat while keeping the current-renderer (`1.19.0`) spine and protection checks. Fix or delete all 23 rescued satellite events (`flaky 1a`) and trim 9.2 MB of satellite fixtures so every owned test-data file is `<= 512 KB` (`fixtures 1a/2a`).
- **Owned folders & `package.json` lines:** `.claude/workspaces/seo/satellite-network/`, `.claude/skills/{write-satellite-*,arch-plan-satellite-network,arch-differentiate-satellite-anatomy,design-satellite-homepage,dev-render-satellite,test-audit-satellite-network,cast-satellite-status-report,write-network-link-plan}/` (excluding frozen `renderers/`), and their `package.json` lines.
- **`blocked-by`:** `[remove-script-decided-tests, trim-seo-and-backlink-spines]` — consumes the pruned baseline, the frozen-renderer split (transitively via Step 1), and trimmed SEO spines.
- **Done-criteria:**
  1. Every satellite check and every owned custom runner is audited with a reason-coded ledger, second-agent challenge, and recorded planted-defect proof for every redundancy or risk-area delete.
  2. Every rescued satellite failure source named in the ledger (`chain-recorded-audit`, `chain-evidence`, `rework-content-review`, `chain-capture-private-browser`, `satellite-content`, etc.) is deleted with a proven catcher or fixed at cause, and surviving browser/build checks are marked for serial execution.
  3. Every remaining owned satellite test-data file is 512 KB or smaller (including `pilot-trials`/`pool-observations` duplicates), newest renderer `1.19.0` stays proven in the satellite spine, and `bun run framework:verify:cheap` passes.
- **Paid or live run:** No.

#### Leaf 3.4: `audit-astro-design-suite` (Wave 1)
- **What:** Audit all 93 surviving Astro/design/verify/wireframe/writing test files (15.8k LOC) and 55 custom runners (`--self-test` scripts, Playwright `node run.js` runners, Node fixture scripts), cutting redundant gate matrices covered by `thin-build` and trimmed website spines while keeping survivors as written (`wiring 2a`). Trim 18.0 MB of Astro/design fixtures (`fixtures 1a/2a`), replacing the 9.7 MB `social-oversize/dist/og-image.jpg` with runtime generation.
- **Owned folders & `package.json` lines:** `.claude/skills/{dev-build-astro,dev-build-redirects,design-*,test-verify,test-audit-design-impeccable,dev-lens-connector,arch-create-wireframe,arch-create-ia,write-content,write-review-copy,write-research-voc,write-client-voice}/` (excluding `dev-build-astro/test/emdash-kit/`), and their `package.json` lines.
- **`blocked-by`:** `[remove-script-decided-tests, trim-voice-and-site-spines]` — consumes the `verify-aliases` unlock (transitively), pruned baseline, and trimmed website/composition/review spines.
- **Done-criteria:**
  1. Every owned Astro/design check and custom runner is audited with a reason-coded ledger, second-agent challenge, and recorded planted-defect proof for every redundancy or risk-area delete; surviving custom runners stay as written without rewrites.
  2. Surviving browser and site-build checks (`thin-build`, Playwright `node run.js` runners) are marked for serial execution with no silent `underBun` or skipped runs.
  3. Every owned test-data file is 512 KB or smaller (the 9.7 MB `og-image.jpg` is gone and the oversize social-image gate still rejects a runtime-generated oversize file), and `bun run framework:verify:cheap` passes.
- **Paid or live run:** No.

#### Leaf 3.5: `audit-shared-integrations-suite` (Wave 2)
- **What:** Audit all 152 surviving tests (60.2k LOC — including the 22 Step-1 risk-moved files and the 3 remaining risk-moved `run-*-proof.ts` runners) and 21 custom runners across `integrations/`, `_shared/`, `admin-factory-update/`, `test-audit-backlink-portfolio/`, `test-audit-technical-seo/`, analytics, and `.claude/workflow/` (`wiring 2a`, `cut-rule 1a`). Fix the `disavow-build` flake (`flaky 1a`), decide wire-or-delete for the 8 unwired `_shared` library/script tests, and trim 31.1 MB of service-answer fixtures (`dataforseo` 14.8 MB, `pagespeed` 551 KB base64 screenshots, `workflow` snapshots) to `<= 512 KB` (`fixtures 1a/2a`).
- **Owned folders & `package.json` lines:** `integrations/`, `shared/`, `.claude/skills/{_shared,admin-*,test-audit-backlink-portfolio,test-audit-technical-seo,arch-create-analytics-config,cast-*,meta-*,test-audit-deliverable,test-check-batch}/` (excluding `admin-emdash-fleet/`, `cast-satellite-status-report/`, and `test-audit-technical-seo/kit/fixtures/`), `.claude/workflow/` (preserving `lib/session-trace.ts` and `session-trace-argv.test.ts` for `step-bench`), `.claude/scoreboard/`, and their `package.json` lines.
- **`blocked-by`:** `[remove-script-decided-tests, trim-seo-and-backlink-spines, add-technical-seo-spine]` — consumes the pruned baseline, trimmed backlink/IA spines, and the new technical-SEO spine as surviving catchers.
- **Done-criteria:**
  1. Every owned shared/integration check, custom runner, and Step-1 risk-moved file (including `cf-transport`, `hosting-ledger/offline`, `schema-plan`, `secret-env`, `sanctions-register`, `pool-smell`, `retirement-retry`) is audited with a reason-coded ledger, second-agent challenge, and planted-defect proof for every redundancy or risk-area delete.
  2. No `run-*-proof.ts` file remains anywhere in `.claude/workflow/scripts/` (removing the remaining risk-moved runners after verifying their guarded behavior), and the `disavow-build` flake is fixed or deleted with a proven catcher.
  3. Every owned test-data file under `integrations/tests/fixtures/`, `_shared/`, and `.claude/workflow/` is 512 KB or smaller (DataForSEO and PageSpeed answers trimmed to the rows and fields consuming scripts read, with identical script outputs), `session-trace.ts` stays intact for `step-bench`, and `bun run framework:verify:cheap` passes.
- **Paid or live run:** No (N6: fixture-only proof by default).

#### Leaf 3.6: `audit-hooks-domain-suite` (Wave 2)
- **What:** Audit all 238 surviving non-walk-control hook test files (63.6k LOC) and 1 custom runner (`test:satellite-network-paths`) while leaving all 147 walk-control hook tests/replays, 12 N1-pending blueprint tests, and `verify-aliases.test.ts` untouched (`cut-rule 2a`). Fix or delete all 11 rescued hook events (`unit-verdict-blocks` 8×, `fixture-weave-recorder-repair` 2×, `git-ops` 1×, `flaky 1a`) and trim 19.5 MB of remaining non-spine hook fixtures (11 files >512 KB) to `<= 512 KB` (`fixtures 1a/2a`).
- **Owned folders & `package.json` lines:** Non-walk-control files in `.claude/hooks/tests/` and their fixture subfolders under `.claude/hooks/tests/fixtures/` (explicitly excluding `verify-aliases.test.ts`, the 11 foundation spines, the 147 walk-control tests, `fixtures/unit-outcome/`, and the 12 N1-pending tests), plus `test:satellite-network-paths` in `package.json`.
- **`blocked-by`:** `[remove-script-decided-tests, trim-seo-and-backlink-spines, trim-voice-and-site-spines, add-technical-seo-spine]` — consumes the pruned baseline and all kept spines cited as surviving catchers.
- **Done-criteria:**
  1. Every non-walk-control hook check is audited with a reason-coded ledger, second-agent challenge, and recorded planted-defect proof for every redundancy or risk-area delete; no walk-control check, N1-pending check, or N3 protection negative is deleted.
  2. Every rescued hook failure source named in the ledger (`unit-verdict-blocks`, `fixture-weave-recorder-repair`, `git-ops`) is deleted with a proven catcher or fixed at cause.
  3. Every remaining fixture file under non-walk-control `.claude/hooks/tests/fixtures/` is 512 KB or smaller, with unified `meta.json` provenance on kept recordings, and `bun run framework:verify:cheap` passes.
- **Paid or live run:** No.

### Issue 4: `verify-wiring-collapse` (1 leaf last per `wiring 1a` and `fixtures 3a`)

#### Leaf 4.1: `collapse-verify-to-roots`
- **What:** Collapse all surviving `package.json` test scripts into a few `./`-prefixed folder roots (`--parallel`, `--path-ignore-patterns='**/*.spec.*'`), one serial group (`verify:serial` for browser/server/build survivors, `flaky 1a`), one surviving custom-runner list (`verify:runners`, `wiring 2a`), and the path-triggered `verify:renderers` sweep (`flaky 3a`), preserving kept script names (`framework:verify`, `:cheap`, `:core`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest`, `hooks:verify`, `test:stop-census`) and updating `release-build.ts` and `rerun-named-failures.ts` (`wiring 1a`). Replace the 1,260-line `verify-aliases.test.ts` with a short wiring check in `cheap` (keeping staged-runner behavior cases, `wiring 3a`), and add the `regrowth 2a` + `fixtures 3a` brakes in `cheap` (named kept-E2E list, no `run-*-proof.ts`, 512 KB single-file test-data check listing the 5 `unit-outcome` walk-control transcripts) plus a recorded post-cut merge-verify time target with no gate.
- **Owned folders & `package.json` lines:** `package.json` (verify/test script lines), `.claude/hooks/tests/verify-aliases.test.ts` (replaced by short `.claude/hooks/tests/verify-wiring.test.ts` + `cheap` hygiene checks), `.claude/workflow/scripts/contracts-verify.ts` (drop unused `collectFrameworkVerifyEvidence`), `.claude/hooks/scripts/rerun-named-failures.ts`, `.claude/skills/admin-factory-update/scripts/release-build.ts`, `.claude/hooks/tests/kept-e2e.json` (named kept-E2E list + recorded baseline/post-cut verify target).
- **`blocked-by`:** `[audit-emdash-suite, audit-cloudflare-deploy-suite, audit-satellite-suite, audit-astro-design-suite, audit-shared-integrations-suite, audit-hooks-domain-suite]` — consumes every area's surviving tests, custom runners, serial tags, zero remaining `run-*-proof.ts`, and `<= 512 KB` trimmed fixtures so the collapsed roots and `cheap` brakes land green.
- **Done-criteria:**
  1. `package.json` exposes the kept entrypoints (`framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest`, `hooks:verify`) with all `rest-a..d` and `core-lane-a..c` lanes gone, browser/server/build survivors in one sequential `verify:serial` group, surviving custom runners in one `verify:runners` list, and `test:stop-census` cleanly stripped by `release-build.ts`.
  2. The short wiring check proves every tracked check file sits in exactly one root, serial list, or explicit on-demand list, every `bun test` root uses `./` on dot-paths, `--isolate`/`--parallel`, and no `--pass-with-no-tests` (failing on zero matching files), staged-runner failure propagation still holds, and every named kept-E2E entry is covered — verified red on a planted unwired/duplicate entry and green on clean HEAD.
  3. The hygiene checks fail on a planted `run-*-proof.ts` file and fail on a planted >512 KB file under a test-data folder (while ignoring production `renderers/` and allowing only the listed `unit-outcome` walk-control `.jsonl` transcripts), and `rerun-named-failures.ts` maps a failing title from a collapsed folder root to its exact `-t` rerun.
  4. Same-host before/after full-verify wall time is recorded in `.claude/hooks/tests/kept-e2e.json` (or companion record) as an ungated target.
- **Paid or live run:** No.

---

## 2. Area Partition for Step-2 Audit Leaves

Measured on `main` HEAD `a68771f027cb807fdd90e9891556d4f9f59483f2` by `issues/chart/lean-tests/slots/split-C-scripts/area-partition.py` (100% disjoint coverage of all **997** real tracked test files / **406,385 LOC**, all **102** non-`bun test` verify leaf commands, all **80** rescued flaky events since `2026-11-12`, and all **328.8 MB / 17,569** tracked test-data fixture files).

| Owner leaf / bucket | Folders | Test files | Test LOC | Non-bun verify cmds (`wiring 2a`) | Rescued events (`flaky 1a`) | Test-data fixtures (`fixtures 2a`) | Files >512 KB |
|---|---|---:|---:|---:|---:|---:|---:|
| **Wave 1:** `audit-emdash-suite` (`flaky 2`) | `dev-build-emdash/`, `admin-emdash-fleet/`, `dev-build-astro/test/emdash-kit/` | 97 | 29,412 | 1 | **24** | 20.82 MB | 1 (`gallery-1.jpg` 20 MB) |
| **Wave 1:** `audit-cloudflare-deploy-suite` | `dev-cf-workers-deploy/`, `dev-cf-pages-deploy/`, `dev-cf-domain-purchase/` | 27 | 28,638 | 2 | **20** | 0.28 MB | 0 |
| **Wave 1:** `audit-satellite-suite` | `workspaces/seo/satellite-network/`, `write-satellite-*`, `arch-plan-satellite-network/`, `arch-differentiate-satellite-anatomy/`, `design-satellite-homepage/`, `dev-render-satellite/` (non-frozen), `test-audit-satellite-network/`, `cast-satellite-status-report/`, `write-network-link-plan/` | 159 | 82,905 | 6 | **23** | 9.18 MB | 1 |
| **Wave 1:** `audit-astro-design-suite` | `dev-build-astro/` (excl `emdash-kit/`), `dev-build-redirects/`, `design-*`, `test-verify/`, `test-audit-design-impeccable/`, `dev-lens-connector/`, `arch-create-{wireframe,ia}/`, `write-{content,review-copy,research-voc,client-voice}/` | 93 | 15,797 | 55 | 0 | 18.04 MB | 2 (incl `og-image.jpg` 9.7 MB) |
| **Wave 2:** `audit-shared-integrations-suite` | `integrations/`, `shared/`, `_shared/`, `admin-*` (excl emdash-fleet), `test-audit-backlink-portfolio/`, `test-audit-technical-seo/` (tests), `arch-create-analytics-config/`, `cast-*` (excl satellite-status), `meta-*`, `.claude/workflow/`, `.claude/scoreboard/` | 152 | 60,241 | 21 | **1** (`disavow-build`) | 31.06 MB | 5 (incl DataForSEO 14.8 MB, PSI 761 KB) |
| **Wave 2:** `audit-hooks-domain-suite` | `.claude/hooks/tests/` non-walk-control slice | 238 | 63,598 | 1 | **11** (`unit-verdict-blocks` 8×, `fixture-weave` 2×, `git-ops` 1×) | 19.49 MB | 11 |
| *Foundation leaves (4)* | Spines (`ia`, `backlink`, `client-voice`, `composition`, `finished-site-review`, `media-intake`, `schema`, `csp`, `family`), `tech-seo` fixtures, renderer gate | 12 | 22,142 | 1 | **1** (`backlink-audit-spine`) | 229.88 MB | 99 (incl 5 `unit-outcome` `.jsonl` allowed) |
| *Step 1:* `remove-script-decided-tests` | 51 test files + 9 `run-*-proof.ts` + 1 Formspark helper (61 total) | 51 | 4,419 | 1 | 0 | (orphans deleted with tests) | 0 |
| *Collapse:* `collapse-verify-to-roots` | `verify-aliases.test.ts` + kept objective `cheap` checks | 1 | 1,260 | 11 (kept `cheap`) | 0 | 0 MB | 0 |
| *Exclusions (`cut-rule 2a`, `lean-scoreboard`)* | Walk-control hook unit/replay tests (**147**f, 93.9k LOC); N1-pending blueprints (`dev-create-pitch/`, `test-audit-live-site/`, `test-audit-journey-strategy/`, `write-data-led-pr-campaign/`, `arch-design-landing-wireframe/` + matching hook tests: **12**f, 3.2k LOC, 3 pitch runners, 0.01 MB fixtures); manual/live smokes (**7**f, 831 LOC); `step-bench` protected (`session-trace-argv.test.ts`, **1**f, 109 LOC) | 167 | 97,973 | 3 | 0 | 0.01 MB | 0 |
| **Total (reconciles 100%)** | Entire tracked repo (excl `issues/` & `renderers/`) | **997** | **406,385** | **102** | **80** | **328.77 MB** | **119** |

**Explicit homes for required items:**
- **Rescued flaky tests (`flaky 1a`, 80 events since `2026-11-12`):** Wave 1 resolves **67 of 80 (84%)** (`audit-emdash-suite` 24, `audit-satellite-suite` 23, `audit-cloudflare-deploy-suite` 20); `trim-seo-and-backlink-spines` resolves 1; Wave 2 resolves the remaining 12 (`audit-hooks-domain-suite` 11, `audit-shared-integrations-suite` 1).
- **EmDash test-by-test check (`flaky 2`):** `audit-emdash-suite` (Wave 1); survivors stay in default verify.
- **Custom runners (`wiring 2a`):** All 86 non-`cheap`, non-excluded custom runners are owned inside the 6 Step-2 leaves (`audit-astro-design-suite` 55, `audit-shared-integrations-suite` 21, `audit-satellite-suite` 6, `audit-cloudflare-deploy-suite` 2, `audit-emdash-suite` 1, `audit-hooks-domain-suite` 1); survivors stay as written and move into `verify:runners`/`verify:serial` in `collapse-verify-to-roots`.
- **Fixture trims (`fixtures 2a`):** Every folder trimmed in its owning leaf — 229.9 MB in the 3 spine leaves (including 45.2 MB unread `unit-outcome` PNGs in `trim-voice-and-site-spines`), 20.0 MB `gallery-1.jpg` in `audit-emdash-suite`, 9.7 MB `og-image.jpg` in `audit-astro-design-suite`, 14.8 MB DataForSEO + 761 KB PageSpeed in `audit-shared-integrations-suite`, 19.5 MB hook fixtures in `audit-hooks-domain-suite`, 9.2 MB satellite fixtures in `audit-satellite-suite`, and orphans inside `remove-script-decided-tests`.
- **Formspark runner and checks (`kept-set 2a`):** `run-formspark-build-wiring-proof.ts` (3,201L), `lib/formspark-proof-cleanup.ts` (34L), and all **6** unwired `check-formspark-*.test.ts` files leave in `remove-script-decided-tests`; wired `integrations/tests/formspark-*.test.ts` (7 files) are audited in `audit-shared-integrations-suite`.
- **Walk-control and N1-pending exclusions (`cut-rule 2a`):** 147 walk-control hook tests/replays wait for `lean-walk-control` (except `unit-verdict-blocks.test.ts`, explicitly pulled into `audit-hooks-domain-suite` because of its 8 rescues under `flaky 1a`); 12 N1-pending blueprint tests + 3 pitch runners wait for N1 marks (0 files >512 KB).

---

## 3. Class-Leaf Approval Package (`cut-rule 1a`)

Computed on `main` HEAD **`a68771f027cb807fdd90e9891556d4f9f59483f2`** by `issues/chart/lean-tests/slots/split-C-scripts/class-audit.py` with **`SEED = 20261204`**.

- **Totals:** **61 files (11,941 LOC)** deleted in Step 1 (`remove-script-decided-tests`), **22 risk-flagged/coupled files (5,885 LOC)** moved out to Step 2, plus **3 script-line deduplications** (1 duplicate `--self-test`, 2 Playwright `*.spec.ts` double runs).
- **Risk-flag filter (moves candidates out to Step 2):** Regex match on path/content for `login-access-auth` (oauth, secret-env, credential, auth, sanctions-register, `dangerously-skip-permissions`), `money-spend` (purchase, billing, spend), `data-loss` (decommission, rollback, destroy, recovery, migration, discard), `outside-contract` (cloudflare, cf-transport, hosting-ledger, dataforseo, ahrefs, formspark, pagespeed, google-api, portal, release-build, factory-update), plus coupling (if a proof test moves, its imported runner moves too), live `_shared` sibling unit-test protection, and verified-test caller protection. Explicit `kept-set 2a` exemption keeps Formspark's unwired proof runner/checks and `removal-pins.test.ts` (which reads the deleted Formspark runner) in Step 1.

### Class 1: `one-off-proof-runners`
- **Predicate:** Tracked `run-*-proof.ts` files plus any test file directly importing them (and `lib/formspark-proof-cleanup.ts` + `check-formspark-cleanup.test.ts` under `kept-set 2a`).
- **Counts:** Matched 23 | **Step-1 delete: 18 files (8,388 LOC)** | **Moved to Step 2: 5 files (2,304 LOC)**.
- **Moved to Step 2 (`audit-shared-integrations-suite`):** `check-offer-reservation-proof.test.ts` (`outside-contract`), `check-unit-outcome-proof.test.ts` (`login-access-auth`), `run-analytics-preflight-inputs-proof.ts` (`login-access-auth`), `run-offer-reservation-proof.ts` (`outside-contract`), `run-unit-outcome-proof.ts` (`coupled-with-risk-flagged-importer`).
- **Seeded 10-file sample (10 of 18) — 10/10 RIGHT:**
  1. `.claude/hooks/tests/docs-identity-proof.test.ts` (22L) — **right**: sole purpose is importing and checking `run-docs-identity-proof.ts`.
  2. `.claude/hooks/tests/internal-gate-proof-resume.test.ts` (74L) — **right**: tests resume helper inside one-off `run-internal-gate-function-proof.ts`.
  3. `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` (350L) — **right**: unwired unit half of Formspark proof runner (`kept-set 2a`).
  4. `.claude/workflow/scripts/check-formspark-capture-cases.test.ts` (334L) — **right**: unwired Formspark proof capture helper (`kept-set 2a`).
  5. `.claude/workflow/scripts/lib/formspark-proof-cleanup.ts` (34L) — **right**: helper used only by unwired Formspark proof runner/tests (`kept-set 2a`).
  6. `.claude/workflow/scripts/run-analytics-docs-proof.ts` (667L) — **right**: one-off live proof driver with zero callers.
  7. `.claude/workflow/scripts/run-docs-identity-proof.ts` (618L) — **right**: one-off live proof driver for closed `docs-source-identity` leaf.
  8. `.claude/workflow/scripts/run-excluded-worker-proof.ts` (398L) — **right**: one-off live proof driver with zero code callers.
  9. `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (997L) — **right**: one-off live proof driver (`proof:internal-gate-function` outside verify).
  10. `.claude/workflow/scripts/run-log-facts-proof.ts` (260L) — **right**: one-off live proof driver with zero callers.

### Class 2: `deleted-part-tests`
- **Predicate:** Tracked test files whose contiguous top-level import block (after stripping template literals and resolving ESM `.js -> .ts`) references a non-existent path on HEAD, or explicit already-deleted-feature absence pins (`framing-route-removal.test.ts`, `removal-pins.test.ts`).
- **Counts:** Matched 2 | **Step-1 delete: 2 files (367 LOC)** | **Moved to Step 2: 0**. (Note: `effort-preflight`, `phase-precondition`, and `validate-handoff-fixtures` still have live modules on HEAD until `lean-removals`.)
- **Sample (all 2 of 2) — 2/2 RIGHT:**
  1. `.claude/hooks/tests/framing-route-removal.test.ts` (56L) — **right**: greps repo text for keys of an already-deleted framing route.
  2. `.claude/hooks/tests/removal-pins.test.ts` (311L) — **right**: asserts absence of deleted proofs/mirrors and directly reads `run-formspark-build-wiring-proof.ts` and `run-unit-outcome-proof.ts` (must leave with Class 1).

### Class 3: `unwired-tests`
- **Predicate:** Tracked `*.test.*`/`*.spec.*` files reached by NO script in `framework:verify` closure (accounting for `bun test`, `playwright test`, `node .../run.js`, and `node *.test.*`), excluding manual live smokes (`MANUAL_LIVE_EXCLUSIONS`), `step-bench`-protected tests (`session-trace-argv.test.ts`), and specs referenced by non-test production code (e.g., `dev-build-emdash/scripts/freeze-check.spec.ts` called by `run-upgrade.ts`).
- **Counts:** Matched 22 | **Step-1 delete: 10 files (725 LOC)** | **Moved to Step 2: 12 files (3,013 LOC)**.
- **Moved to Step 2:** `cf-transport.test.ts` (`outside-contract`), `hosting-ledger/offline.test.ts` (`outside-contract`), `sanctions-register/scripts/collect-all.test.ts` (`login-access-auth`), `schema-plan.test.ts` (`data-loss`), `secret-env/scripts/collect-all.test.ts` (`login-access-auth`), `check-site-design-content.test.ts` (`live-shared-module-unwired`), `pool-smell.test.ts` (`live-shared-module-unwired`), `retirement-retry.test.ts` (`live-shared-module-unwired`), `check-residue-acceptance.test.ts` (`outside-contract`), `dispatch-costs-route.test.ts` (`referenced-by-verified-test`), `run-satellite-cadence-capture.test.ts` (`money-spend`, `outside-contract`), `run-satellite-update-replay.test.ts` (`outside-contract`).
- **Sample (all 10 of 10) — 9/10 RIGHT, 1 BORDERLINE (`<= 2/10` passes):**
  1. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/collect-all.test.ts` (38L) — **right**: unwired runner meta-test; `validators:verify-image-slot-coverage-fixtures` runs the fixtures directly.
  2. `.claude/skills/_shared/libraries/motion-vocabulary/scripts/collect-all.test.ts` (49L) — **right**: unwired runner meta-test; `validators:verify-motion-vocabulary-fixtures` runs the fixtures directly.
  3. `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts` (68L) — **right**: unwired runner meta-test for fixture script.
  4. `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts` (46L) — **wrong (borderline)**: checks that an expected coverage halt rejects writing the skill log; unwired today, worth checking in Step 2 if operator prefers moving it (`1/10` wrong, well under the `>2/10` narrowing limit).
  5. `.claude/skills/_shared/libraries/repo-paths/scripts/collect-all.test.ts` (19L) — **right**: unwired runner meta-test; `validators:verify-repo-paths-fixtures` runs directly.
  6. `.claude/workflow/scripts/check-context-acceptance.test.ts` (241L) — **right**: unwired one-leaf acceptance proof checker.
  7. `.claude/workflow/scripts/context-acceptance-font.test.ts` (19L) — **right**: unwired helper test for `run-context-acceptance`.
  8. `.claude/workflow/scripts/missing-blepsis-replay.test.ts` (29L) — **right**: unwired one-off CLI hint check.
  9. `.claude/workflow/scripts/oversize-probe-handoff.test.ts` (14L) — **right**: unwired helper test for `run-context-acceptance`.
  10. `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` (202L) — **right**: unwired recorder helper test never reached by verify.

### Class 4: `wording-and-source-shape-pins`
- **Predicate:** Tracked test files reading repo files (`readFileSync`/`readFile`/`readdirSync`/`existsSync`/`statSync`/`Bun.file`), importing ONLY stdlib/test/yaml (`bun:test`, `node:*`, `fs`, `path`, `os`, `crypto`, `url`, `assert`, `util`, `js-yaml`, `yaml` — excludes `ajv`, `zod`, `playwright`, `@tailwindcss/node`), with zero relative/dynamic imports and zero subprocess spawns or `createRequire`, excluding core wiring/schema files (`verify-aliases`, `validate-handoff-schema`, `blueprint-resolution`).
- **Counts:** Matched 36 | **Step-1 delete: 31 files (2,461 LOC)** | **Moved to Step 2: 5 files (568 LOC)**.
- **Moved to Step 2:** `repair-rule-text.test.ts` (`money-spend`, `outside-contract`), `selftest-reruns.test.ts` (`outside-contract`), `skills-typecheck-switch.test.ts` (`outside-contract`), `no-test-respawn.test.ts` (`data-loss`), `integrations/tests/formspark-forms-provision-subroutine.test.ts` (`outside-contract`).
- **Seeded 10-file sample (10 of 31) — 9/10 RIGHT, 1 BORDERLINE (`<= 2/10` passes):**
  1. `.claude/hooks/tests/architecture-url-depth.test.ts` (57L) — **right**: pure markdown wording pin on `test-audit-deliverable` and `contracts.md`.
  2. `.claude/hooks/tests/blueprint-team-record.test.ts` (200L) — **right**: static markdown text grep checking blueprint info-gathering prose mentions `team`.
  3. `.claude/hooks/tests/heading-only-instructions.test.ts` (35L) — **right**: pure markdown wording pin for `@heading` ref instructions.
  4. `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` (154L) — **wrong (borderline)**: scans `.claude/hooks/tests` source for `repoRoot()`/`process.cwd()` writes; source-shape pin, though `scratch-root-inventory.test.ts` covers the real scratch invariant (`1/10` borderline, under `>2/10`).
  5. `.claude/hooks/tests/photo-intake-resolve.test.ts` (65L) — **right**: pure static text pin on consumer doc paths.
  6. `.claude/hooks/tests/playback-lane.test.ts` (58L) — **right**: source-shape pin on old `hooks:selftest` vs `framework:verify:core` lane layout (obsoleted by `collapse-verify-to-roots`).
  7. `.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` (49L) — **right**: SHA-256 byte-pin on vendored `SKILL.md` / `LICENSE.txt` prose.
  8. `.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts` (26L) — **right**: test-source regex scan asserting comment labels on stubbed `Bun.spawn` lines inside test files.
  9. `.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts` (50L) — **right**: pure markdown wording pin on `dilutor-choice.md`.
  10. `.claude/workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts` (37L) — **right**: pure markdown text grep on `SKILL.md` instructions.

### Class 5: `duplicate-selftests`
- **Predicate:** `--self-test` script inside `framework:verify` whose exact target script and `--self-test` flag are already spawned and asserted exit-0 by a verified `bun test` file.
- **Counts:** Matched 1 | **Step-1 deduplicate: 1 script line** (`package.json` only; production script stays) | **Moved to Step 2: 0**. (All other 30 `--self-test` scripts go to Step 2 area leaves per `wiring 2a`.)
- **Sample (1 of 1) — 1/1 RIGHT:**
  1. `package.json#scripts.test:script-execution-gate` (`verify-script-execution.js --self-test`) — **right**: `.claude/hooks/tests/scratch-root-inventory.test.ts` spawns the exact command and asserts `result.status === 0`.

### Class 6: `double-runs`
- **Predicate:** Tracked test file matched by 2 or more commands inside `framework:verify` closure.
- **Counts:** Matched 2 | **Step-1 deduplicate: 2 `bun test` ignore flags** (Playwright runs stay intact) | **Moved to Step 2: 0**.
- **Sample (2 of 2) — 2/2 RIGHT:**
  1. `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (677L) — **right**: run by Playwright `test:e2e:emdash-kit` AND loaded-then-skipped by `test:emdash-kit` (`bun test`).
  2. `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts` (344L) — **right**: run by `test:motion-probe` (`run.js`) AND discovered by `test:audit-design-impeccable` (`bun test`).

---

## 4. Pre-existing Key Parts and Recorded Free Observations

Every pre-existing component the done-criteria rest on was probed on `main` HEAD `a68771f027cb807fdd90e9891556d4f9f59483f2` (2026-12-04):

| Pre-existing key part | Command run | Observed result | Limits |
|---|---|---|---|
| **Bun 1.4.5 zero-test exit code** (`collapse-verify-to-roots` criterion 2) | `tmp=$(mktemp -d) && bun test "$tmp"; echo EXIT=$?; rm -rf "$tmp"` | `The following filters did not match any test files` + **`EXIT=1`** (`bun test v1.4.5`). | Does not prove behavior if `--pass-with-no-tests` is passed; wiring check must forbid that flag. |
| **Bun 1.4.5 `*.spec.*` discovery & `--path-ignore-patterns`** (`remove-script-decided-tests`, `collapse-verify-to-roots`) | Temp dir with `a.test.ts` + throwing `b.spec.ts`: `bun test "$tmp"` vs `bun test --path-ignore-patterns='**/*.spec.*' "$tmp"` | Without ignore: **`EXIT=1`** (`Ran 2 tests across 2 files`, loaded `b.spec.ts`). With ignore: **`EXIT=0`** (`Ran 1 test across 1 file`). | Proves collapsed `bun test` roots MUST pass `--path-ignore-patterns='**/*.spec.*'` so Playwright specs never collide. |
| **Bun 1.4.5 `./` requirement on dot-dirs** (`collapse-verify-to-roots` criterion 2) | `bun test .claude/hooks/tests/verify-aliases.test.ts -t "the verify lane namespace"` vs `./.claude/hooks/tests/verify-aliases.test.ts` | Bare `.claude/...`: **`EXIT=1`** (`did not match any test files`, notes `./` required). With `./.claude/...`: **`EXIT=0`** (`1 pass [96.00ms]`). | Proves every collapsed dot-directory root MUST start with `./.claude/...` and `verify-wiring.test.ts` must keep checking it. |
| **Git merge-base & `AKROGON_BASE` for renderer sweep** (`unlock-aliases-and-gate-renderers` criteria 1–2) | `git rev-parse --is-shallow-repository`, `git merge-base origin/main HEAD`, `git diff --name-only <mb>..HEAD -- .claude/skills/dev-render-satellite/renderers/ \| wc -l`, plus grep `AKROGON_BASE` in `akrogon/src/run-check.ts` and `verify-aliases.test.ts` | Shallow=`false`; merge-base=`a68771f0...` (`EXIT=0`), `0` changed renderer files; `akrogon/src/run-check.ts` exports `env.AKROGON_BASE`. | On a clean direct local run on `main` (`AKROGON_BASE` unset, `HEAD === origin/main`), diff is empty and skips; leaf commits under akrogon always have `AKROGON_BASE` set to pre-merge base, and any git error fails closed to run the sweep. |
| **Walk-control replay passing & unread PNGs** (`trim-voice-and-site-spines` criteria 1–2) | `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts -t "recording carries report"` + repo grep on `unit-outcome` PNG readers | **`EXIT=0`** (`1 pass, 9 expect() calls [0.53ms]`); zero tracked code files read `.png` bytes under `fixtures/unit-outcome/`. | Single case observed; full `unit-outcome-spine` and all walk-control replay files run inside the leaf after PNG deletion. |
| **`release-build.ts` `test:stop-census` stripping** (`collapse-verify-to-roots` criterion 1) | Read `.claude/skills/admin-factory-update/scripts/release-build.ts` (`dropScoreboardRefs`) + JSON check of `package.json` `scripts["framework:verify:cheap"]` | Confirmed `dropScoreboardRefs` parses `framework:verify:cheap` and strips token `test:stop-census`; token is present today (`True`). | Does not run `buildReleaseCommit` end to end; `collapse-verify-to-roots` runs `admin-factory-update` release tests to verify. |
| **`rerun-named-failures.ts` folder-root matching** (`collapse-verify-to-roots` criterion 3) | Read `.claude/hooks/scripts/rerun-named-failures.ts` (`bunTestScript`, `covers`, `scriptsForTitle`) | Prefix-matches `file === base \|\| file.startsWith(base + '/')` and honors `--path-ignore-patterns=`; works on folder roots. | Non-bun `(script)` runners still rerun whole; keeping `verify:runners` small bounds rerun time. |
| **`step-bench` & `technical-seo` inputs** (`trim-*-spines`, `add-technical-seo-spine`) | File existence check on `session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts`, `ingest-spider-findings.ts`, `check-seo-plan.ts`, `modernmedicalfl-g2b-full/raw/all_outlinks.csv` | All 6 paths exist on HEAD (`True`); `step-bench` input seeds total ~2.8 MB and read zero `.jsonl` or DataForSEO dumps. | Does not execute paid captures; leaves validate capture-input prep locally. |
| **Repo preflight & slug uniqueness** (`shapes.md` `## Preflight and validation`) | `akrogon preflight` + Python walk over `issues/open` and `issues/closed` | `akrogon preflight` **`EXIT=0`** (`origin/main a68771f0...`); **0** slug collisions across all 17 proposed epic/issue/leaf names. | Checked on `2026-12-04`; door re-runs `akrogon preflight` right before handoff write. |

---

## 5. Pitfalls Over the Work's Lifetime

| Pitfall | How it bites | What removes it |
|---|---|---|
| **Leaf writes a ledger or edits `issues/config.yaml` under `issues/`** | `akrogon phase` rejects any leaf git diff touching `issues/` (`shapes.md` `## Preflight and validation`). | Every leaf puts cut ledgers in its implementation report (outside the code diff) and keeps permanent config (`kept-e2e.json`) under `.claude/`. Removing unused `GOOGLE_OAUTH_*` from `issues/config.yaml` and checking the Wave-1 yield report are **door steps on main**, not leaf edits. |
| **Unlanded `Tamdoma/akrogon#187` causes old `plan-issue`/`check-issue` to add new tests or reject bulk deletions** | Planning seats try to write a new test per criterion, and `phase.ts` demands one `Test-Change:` trailer per deleted/edited test file. | Every leaf brief explicitly invokes `signposts 3a` (proofs are records, zero new permanent tests except `add-technical-seo-spine` and named `cheap` brakes) and instructs workers to generate one `Test-Change: <path> <ledger-ref>` trailer per touched test file by script. |
| **Deleting `run-*-proof.ts` breaks a verified importer or `removal-pins.test.ts`** | `removal-pins.test.ts` reads `run-formspark-build-wiring-proof.ts` & `run-unit-outcome-proof.ts`; `check-unit-outcome-proof.test.ts` imports `run-unit-outcome-proof.ts`; `docs-identity-proof.test.ts` and `internal-gate-proof-resume.test.ts` import their runners. | `class-audit.py` couples runners with importers and keeps `removal-pins.test.ts` in Step 1; `run-unit-outcome-proof.ts` moves with `check-unit-outcome-proof.test.ts` to `audit-shared-integrations-suite`, which deletes all 3 remaining `run-*-proof.ts` before `collapse-verify-to-roots` turns on the `no run-*-proof.ts` brake. |
| **Collapsed `bun test` folder roots crash on Playwright `*.spec.*` or bare `.claude/` args** | Probe 2 and Probe 4 proved Bun 1.4.5 loads `*.spec.ts` (crashing on `@playwright/test` without `underBun`) and exits 1 on `.claude/...` without `./`. | `collapse-verify-to-roots` prefixes every dot-dir root with `./`, passes `--path-ignore-patterns='**/*.spec.*'` on parallel roots, and encodes both invariants in `verify-wiring.test.ts`. |
| **Deleting production specs (`freeze-check.spec.ts`) as "unwired tests"** | `dev-build-emdash/scripts/run-upgrade.ts` invokes `freeze-check.spec.ts` in production. | `class-audit.py` automatically excludes any `.spec.`/`.test.` file referenced by non-test production code. |
| **Breaking `release-build.ts` or shipping stale deletions unexpectedly (N5)** | Renaming `framework:verify:cheap` or moving `test:stop-census` out of it breaks `dropScoreboardRefs`; deleting tests/fixtures ships to all consumers on the next release (`release-build.ts`). | `collapse-verify-to-roots` criterion 1 keeps `test:stop-census` strippable from `framework:verify:cheap` and proves `release-build` tests green; N5 (operator publishes release) gates consumer rollout in `lean-ship-deletions`. |
| **Trimming fixtures strands `step-bench` seeds or passes stale replays** | `learnings/LESSONS.md` (`2026-11-20`) hit stale replays passing while capture inputs rotted; deleting `ia-spine`/`client-voice` seeds breaks `lean-scoreboard`. | Spine leaves carry explicit criteria verifying `capture-seo-planning.ts` / `capture-website.ts` input prep and live startup validation of committed inputs (fail closed, never skip). |
| **Step-2 leaves touch `package.json` in parallel** | 4 Wave-1 leaves edit disjoint script keys in the same `package.json` file, causing merge-rebase conflicts. | Accepted (`shapes.md`: overlapping files may run in parallel); each leaf owns disjoint `package.json` keys and `collapse-verify-to-roots` replaces all surviving lines cleanly last. |

---

## 6. Operator-Only Questions Raised by the Split

Three small confirmations (none blocks charting; all three can ride the single Step-1 handoff approval):

1. **Formspark unwired file count (`kept-set 2a`):** `kept-set 2a` names *"the unwired Formspark proof runner and its five check-formspark tests"*, while `main` HEAD holds **six** unwired `check-formspark-*.test.ts` files (`build-wiring-proof`, `capture-cases`, `cleanup`, `command`, `fill`, `noform`) plus `lib/formspark-proof-cleanup.ts` (34L). Confirm all six unwired check files plus the 34-line cleanup helper leave together in `remove-script-decided-tests` (while the 7 wired `integrations/tests/formspark-*.test.ts` stay for `audit-shared-integrations-suite`).
2. **Two borderline sampled files in Step-1 classes (`cut-rule 1a`):** Both `unwired-tests` (`render-paragraph-coverage/scripts/halt-log.test.ts`) and `wording-and-source-shape-pins` (`hooks-selftest-hermeticity.test.ts`) passed at **9/10 right** (within the `<= 2/10` threshold). Confirm keeping both in Step 1 as sampled, or name either to move to Step 2.
3. **Door step on main for `issues/config.yaml` (`GOOGLE_OAUTH_*`):** Because leaves cannot edit `issues/`, confirm whether the door should drop the 3 unused `GOOGLE_OAUTH_*` lines from `issues/config.yaml` on `main` (after a single verify check of `apply-gtm-api.test.ts` without those env vars) or leave `issues/config.yaml` completely untouched.
