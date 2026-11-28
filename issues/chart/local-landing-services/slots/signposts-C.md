# Signposts missed angles — slot C

Reviewed `slots/signposts-draft.md`, locks `seed-936.md` and `seed-938.md`, all nine `INTAKE.md` files, and current `main` (`7197f08c06`).

## M1. `#914` is already fixed on `main`, and `#940` is mostly fixed on `main`
- **Claim**: `#914` (rendered-review batch log collision across networks) is already fixed on `main`. `#940`'s main mechanism (self-handoff to the release updater + 64 MiB git buffer) is also already on `main`; only a small error-reporting tail and a Transition doc line remain.
- **Evidence**:
  - `git show 2c8ca105bf` ("Scope rendered-review batch IDs to the network", 2026-11-25) and `212012f415` on `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`idPrefix = "${LEGACY_ID_PREFIX}-${networkId}"` passed to both `batch-lane.ts fit` and `create`, plus `nextRound`) and `subroutines/phases/rendered-review-prep.md` (**observed: git log + code on main**).
  - `git show e8364ffcdd` ("fix: factory update runs the release updater when its scripts differ") and `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`GIT_MAX_BUFFER = 64 * 1024 * 1024`, `RELEASE_RUNNER_ENV`, `runReleaseRunner`), while `gitTry` still drops `error.code`/`error.message` when `stderr` is empty and `.claude/skills/admin-factory-update/SKILL.md` `## Transition` lacks the manual extract-runner note for pre-`e8364ffcdd` installs (**observed: git log + code on main**).
- **Consequence**: Close `#914` as already fixed on `main` and drop it from `satellite-repair-loop`. Scope `#940` down to the 2-line `gitTry` fallback + `SKILL.md` `## Transition` note, folded with `#933` (see M8).

## M2. Duplicates and unaddressed overlap: `#915` = `#916`, `#931` = open half of `#789`, and `#905` is omitted from Q3
- **Claim**: `#916` is a strict subset/duplicate of `#915`. `#931` re-reports the exact uncovered half for which earlier chart `seo-audit-lane` left `#789` open. `#905` self-reports "Not a failure" yet is omitted from Q3.
- **Evidence**:
  - `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (`runPhotoGate`): unconditionally writes `<networkRoot>/photo-request.md` from scoped `plans` (`#915` + `#916`) and runs `prepareSiteDist` + `commitPackageFavicon` (`#915`) before `if (input.reply === undefined)` (**observed: code on main**).
  - `issues/chart/seo-audit-lane/CHART.md` `## Off route` and `issues/chart/seo-audit-lane/forks/pagespeed-samples.md` `## Taken`: "`#789` stays open, partial match" specifically because no before/after comparison accounts for run-to-run spread (**record: prior chart on main**).
  - `emdash-static-parity/INTAKE.md` `#905` `## Urgency`: "Page weight above the static site. Not a failure", while `## Suspected cause` notes cache-busting on media replacement is uninspected (**record: intake**).
- **Consequence**: Treat `#915`+`#916` as one leaf (close `#916` as duplicate of `#915`). Explicitly link `#931` to open `#789` (either fold `#789`'s remaining half into `technical-seo-loop` or close/record the relationship cleanly). Decide `#905` explicitly under Q3 (take the 1-line `q=75` parity fix in `adapters.ts`, skip unverified `max-age` change).

## M3. Disagreement with Q3(a)'s grouping: `#929`, `#931`, and `#923` ARE wrong results or repeated manual steps; `#934` needs a 1-call headless probe before closing
- **Claim**: Q3(a)'s rule ("chart only when it shows a wrong result or a repeated manual step the framework causes") is good, but the draft misapplies it by lumping `#929`, `#931`, `#923`, and `#934` with `#896` ("No defect").
- **Evidence**:
  - `#929` (`technical-seo-loop/INTAKE.md`): audit named `HeroImage.astro` (only rendered on `/`, which passed) instead of the actual failing hero components and missed head-loaded GTM (`unused-javascript` ~1,200 ms), forcing 3 extra deploy+PSI cycles — a concrete wrong result (**record: intake**).
  - `#931` (`technical-seo-loop/INTAKE.md`): follow-up audit put a false "top priority regression" blaming the fix commit for 64 poor mobile LCP pages when same-time A/B PSI showed median LCP improved (11.4 s → 4.1 s) — a concrete wrong result (**record: intake**).
  - `#923` (`satellite-sourced-names/INTAKE.md` + `.claude/skills/admin-satellite-republish/scripts/republish.ts`): `republishSite` hardcodes `ideas: []` even though `update-cycle.ts` (`appendCycleIdeas`) and `prepare-briefs.ts` (`resolveSiteIdeas`) already consume `refresh` ideas, forcing a one-off manual script across 6 live pages on 2 networks (**observed: code on main + intake**). Same class of targeted-update gap as locked seed `#938`.
  - `#934` (`.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` `## Procedure` step 5): the framework itself mandates `blepsis launch --headed`; the intake states headless Google Maps was never tested (**observed: code on main + intake**).
- **Consequence**: Close `#896` only ("No defect"). Keep `#929`, `#931`, `#923` in scope. For `#934`, run one read-only charting probe of headless blepsis on a Google Maps listing: if headless works, removing `--headed` in `search-providers.md` fixes `#934` by *deleting* code; only if Maps genuinely requires headed mode, close `#934` as external/desktop-owned.

## M4. Missed signposts question: paid `claude -p` re-recording gate on `test-audit-technical-seo` prose edits
- **Claim**: Draft Q5 and `Needs proposed: none` miss a standing constraint that directly steers `technical-seo-loop` (`#929`, `#931`, `#928`): changing `spider-findings-ingest.md` or `spider-findings-triage.md` triggers a paid `claude -p` re-recording gate that previously parked `#682` (N8) and cut `#679`.
- **Evidence**:
  - `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` (top comment) and `issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md` `## Findings` / `## Taken`: changing `spider-findings-ingest.md` requires a paid `claude -p` capture (`capture-page-inventory-ingest.ts`), which forced `#679` to cut carrying `lcp_diagnosis` into `findings.json` (**observed: code + prior fork on main**).
  - `issues/chart/site-output-signal/CHART.md` `## Destination` / `## Autopilot`: adding rows to `spider-findings-triage.md` Rule Table required a paid triage recording grant (N8) and parked `#682` (**record: prior chart on main**).
- **Consequence**: Add a signposts question: **Keep `#929`/`#931` purely deterministic in scripts (`rank-pagespeed.ts` / `collect.ts`, e.g., surfacing bimodal per-attempt spread, `unused-javascript` URLs, `lcp_diagnosis` elements, and cross-run environment-shift indicators without altering recorded ingest/triage prompt contracts), or grant a paid `claude -p` re-recording?** Script-only output is simpler, faster, needs zero paid recording grants, and won't stall like `#682`.

## M5. Wrong split across EmDash charts: 4–5 launch/verification reports sit in `emdash-static-parity`, and `emdash-launch-fleet` hides two skill destinations
- **Claim**: `#899`, `#908`, `#909`, and `#911` are launch / post-launch verification / doc-test issues, not static-parity conversion issues; `#900` bridges both (`launch-core.ts` preflight + standalone `build-seed.ts`). Meanwhile `emdash-launch-fleet` mixes two distinct skill surfaces (`dev-cf-workers-deploy` + `dev-build-emdash` launch vs `admin-emdash-fleet`).
- **Evidence**:
  - `#899` (`.claude/skills/dev-build-emdash/scripts/launch-core.ts` brand check), `#908` (`scripts/verify-first-boot.ts` `body_prose` fixture), `#909` (`scripts/content-update.ts`, `scripts/run-acceptance.ts`), and `#911` (`test/launch-sequence.test.ts` `go-live-ready doc`, confirmed **red on `main`** via `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"`, broken by commit `e52c06553`) all belong to launch/verification, not static parity (**observed: code + live test run on main**).
  - `#900` (`.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` `staticDistDir`) breaks `launch-core.ts` `collectConvertFitFindings` as well as standalone `build-seed.ts` (**observed: code on main**).
  - `emdash-launch-fleet` splits cleanly into (a) Cloudflare/launch (`dev-cf-workers-deploy`: `cf-rest.ts` `#891`, `access-gate.ts` `#901/#902/#903`; `dev-build-emdash` launch: `#899`, `#904`, `#908`, `#909`, `#911`) and (b) fleet ops (`admin-emdash-fleet`: `#892`, `#895`, `#906`, `#907`; `#896` closed) (**observed: code on main**).
- **Consequence**: Move `#899`, `#908`, `#909`, `#911` out of `emdash-static-parity` (leaving `emdash-static-parity` focused on kit/seed/compare parity: `#883-#888`, `#890`, `#893`, `#894`, `#897`, `#898`, `#900`, `#905`, `#910`). Note `#911` is an active red test on `main` right now — fixing it early unblocks clean EmDash test runs.

## M6. Shared root cause in `emdash-launch-fleet`: `#892` and `#906` are one `appRoot` vs `repo_root` bug
- **Claim**: `#892` (6 fleet scripts pass `repoRoot` instead of `site.appRoot` to Wrangler) and `#906` (`launch-core.ts` writes `EMDASH_TOKEN` to `<project>/.env`, while `run-health.ts`/`health-site.ts` load `repo_root/.env`) are the same subfolder-root split.
- **Evidence**:
  - `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` (`resolveSite`) already computes `appRoot = subdirectory === "/" ? site.repo_root : path.join(site.repo_root, subdirectory)`.
  - Six scripts (`health-site.ts`, `run-alert-test.ts`, `run-setup.ts`, `run-watch-install.ts`, `write-health-heartbeat.ts`, `write-heartbeat.ts`) pass `repoRoot` to `createFleetRunner`, whereas `backup-site.ts`, `run-register.ts`, and `run-restore-drill.ts` already pass `appRoot` (**observed: code on main**).
  - `.claude/skills/dev-build-emdash/scripts/launch-core.ts` writes `EMDASH_TOKEN` to `path.join(projectRoot, ".env")` (= `appRoot`), while `.claude/skills/admin-emdash-fleet/scripts/run-health.ts` spawns `health-site.ts` with `cwd = site.repo_root` so Bun loads `repo_root/.env` (**observed: code on main**).
- **Consequence**: Consolidate `#892` and `#906` into one leaf/fork enforcing a single root convention (`appRoot` for all Wrangler calls, and one documented `.env` home for `EMDASH_TOKEN` — either `repo_root/.env` beside `CF_API_TOKEN`, or `health-site.ts` reading `appRoot/.env`).

## M7. Existing single source of truth for `#928`: `schema-value-rules.yaml` already defines `Physician` → `LocalBusiness` → `required: [address, name]`
- **Claim**: `#928` does not need a new schema-property list or guide rewrite. `test-audit-technical-seo` already ships the exact Schema.org subtype map and Google required/recommended properties in one YAML file.
- **Evidence**:
  - `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml`: `business_types.local_business` already lists `Physician`, `IndividualPhysician`, and `PhysiciansOffice`; `incomplete_entity.LocalBusiness` already lists `required: [address, name]` and `recommended: [geo, openingHoursSpecification, priceRange, telephone, url]`, and `scripts/extract-schema-values.ts` already consumes it (**observed: code on main**).
- **Consequence**: In `technical-seo-loop`, validate added JSON-LD in `test-verify` remediation against the existing `schema-value-rules.yaml` rather than duplicating property tables in `schema-structured-data-guide.md` or writing a second rules list.

## M8. Consolidation & existing-helper wins in `framework-small-fixes` (`#912`, `#927`, `#933`+`#940`)
- **Claim**: Three `framework-small-fixes` reports have much simpler or cleaner boundaries on `main` than their intakes suggest:
  1. `#912`: `matcher.ts` already has `pairMatches` implemented; only `writer-extractor.ts` omits `sentence.pair`.
  2. `#933` + `#940`: Both are tiny edits in `admin-factory-update`; `#933` has only 3–4 actual `stdout + stderr` assertion sites (most grep hits are `throw new Error` diagnostics), and `#940` is a 2-line `gitTry` fallback + `SKILL.md` Transition note (see M1).
  3. `#927`: Inline `$ARGUMENTS` in positional+fork skills is a shared pattern across 8+ skills, not unique to `admin-activate-workspace`.
- **Evidence**:
  - `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` (`pairMatches`) vs `writer-extractor.ts` (`emitBlock` never sets `pair`) (**observed: code on main**).
  - `grep` over `.claude/skills/admin-factory-update/test/` shows non-diagnostic concatenation only in `root-lock.fixtures.ts`, `scale.fixtures.ts`, `run-fixtures-proof.test.ts` (and `replay-consumer.ts` detail line) (**observed: code on main**).
  - `grep` over `.claude/skills/*/SKILL.md` for `argument-kind: positional` + `context: fork` hits `admin-activate-workspace`, `admin-activate-partner`, `admin-mini-blueprint`, `admin-satellite-approve`, `admin-satellite-decommission`, `admin-satellite-decommission-abort`, `admin-satellite-discard`, etc. (**observed: code on main**).
- **Consequence**: Combine `#933` + `#940` into one tiny `admin-factory-update` leaf. Keep `#912` minimal by populating `sentence.pair` in `writer-extractor.ts` to reuse `pairMatches`. For `#927`, decide in charting whether to apply the same explicit `$ARGUMENTS` input block across positional+fork skills so bare arguments don't vanish into prose elsewhere.

## M9. Wrong chart for `#923` and `main` drift check for `satellite-sourced-names`
- **Claim**: `#923` (operator refresh ideas on live satellite networks) belongs with live-network rework in `satellite-repair-loop`, not `satellite-sourced-names` (`#921`, `#922`, `#925`), which is one tight sourced-facts/allowlist pipeline. Also `satellite-sourced-names` sits right on top of recent `#876` allowlist commits on `main`.
- **Evidence**:
  - `#921`, `#922`, `#925` all share `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` + `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildPageProperNounAllowlist`), and `#925` explicitly depends on `#922` for product names on comparison pages. `#923` touches `admin-satellite-republish/scripts/republish.ts` and `update-cycle.ts` — the same update-cycle surface as `#924` in `satellite-repair-loop` (**observed: code on main + intakes**).
  - `git log` on `content-weaver-contract.ts` and `topic-facts.ts` shows commits `c97d49f444` ("Share satellite allowlists and planned page inputs") and `71ea31b128` ("Refuse required facts unsupported by planned satellite pages") landed after the `a1fa171`/`c0a508e` snapshots cited in `#921`/`#922` (**observed: git log on main**).
- **Consequence**: Move `#923` to `satellite-repair-loop` (replacing closed `#914` there), keeping `satellite-sourced-names` as one cohesive 3-report facts/allowlist chart verified against post-`c97d49f444` `main`.

## M10. Build-readiness notes on locked seeds `#936` and `#938` (no argument with locks)
- **Claim**: Nothing on `main` blocks building either locked seed (`#936` or `#938`), with three factual notes for charting:
  1. All 9 target paths named in `#936` exist on `main`, and `#937` (`4fdad2ab50`) just removed `admin-design-mini-blueprint`, so `#936` item 4 (`batch-lane.ts` walk handoffs) targets the sole surviving `admin-mini-blueprint` skill.
  2. `#936` item 5 ("Trust guarantee wording": `"if pests return we come back to assess and re-treat as needed"`) is a client-specific Yale business-record choice (also referenced in `#938` `## Observation`), not a framework invariant; putting client wording in framework code would violate Q4(a).
  3. `#938`'s unlocked `korvat` addendum (`technical-seo-loop/INTAKE.md` `## Background from a second project`) proves `planning-ecommerce` fails handoff validation without `page_plan_path`/`wireframes_path` (`.claude/skills/test-audit-technical-seo/SKILL.md` `variants`).
- **Evidence**: Direct path check on `main`, `git log -1 4fdad2ab50`, `seed-936.md` `## Taken` item 5, and `test-audit-technical-seo/SKILL.md` frontmatter `variants` (**observed: code + git + seed records on main**).
- **Consequence**: Build `#936` items 1–4 in framework code and record item 5 as consumer business-record context only. Design `#938`'s targeted meta-row route so it requires only `meta_mapping_path` + named row edits (no `page_plan_path`/`wireframes_path`), keeping it usable on pre-IA projects like `korvat`.
