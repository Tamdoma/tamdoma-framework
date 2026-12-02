# Small truths — blind notes (slot B)

Date: 2026-12-02

Summary picks: **Q1 b · Q2 a · Q3 a · Q4 a · Q5 a · Q6 a · Q7 a · Q8 a · Q9 b**.

---

## Q1 · How does `variants[].optional` stop escaping handoff validation (#993)?

- **Pick: b (flatten into top-level `inputs.optional`, refuse `variants[].optional` in `validateManifestStructure`, delete test cast).**
  - *Reason:* Removing the variant-level `optional` slot eliminates a second optional-input model across six independent readers (`validate-handoff-schema.ts`, `handoff-resolver.ts`, `subroutine-registry.ts`, `validate-producer-consumer-bindings.ts`, `contracts-verify.ts`, `scan-skill-shape.ts`), directly obeying the operator carry (remove the complexity causing the split-model bug). Live audit shows only 3 skills (plus 12 subroutines) use `variants[].optional`, and only 5 keys are non-duplicates (`dev-cf-pages-deploy`: `deploy_at_planned`; `dev-cf-workers-deploy` + 3 subroutines: `zone_id`; `test-audit-technical-seo`: `old_origin`, `url_lists_root`, `approved_redirect_map_path`). The other occurrences in `test-audit-technical-seo` (10 files: `target_url`, `business_schema_type`) are already duplicated in top-level `inputs.optional`. `dev-cf-workers-deploy/SKILL.md` already keeps 13 other variant-scoped optional keys in top-level `inputs.optional` with scope in `description`.
  - *Behavior check (variant-only optional vs top-level optional):* No behavior regresses when flattened:
    1. **Unknown-key refusal:** `validate-handoff-schema.ts` has no unknown-key refusal on `handoff.inputs`, so keys from another variant are already accepted.
    2. **Type and bound checks:** `manifestInputsToValidate` checks provided non-null top-level `optional` entries only when `type` is `integer`/`boolean` or `path_class`/`minimum`/`nonempty`/`max_items_from` is set; `validateInputBounds` scans all `manifest.optional` for `max_items_from`. None of the 5 live keys carry those types/bounds (`deploy_at_planned`, `zone_id`, `old_origin` are `string`; `url_lists_root`, `approved_redirect_map_path` are plain `path`). Flattening brings all 5 under `validateManifestEntry` shape checks and `handoff-resolver.ts` `allManifestEntries` (including `overlayPathError` path-security checks on the two `path` keys).
    3. **`one_of` and `when_mode`:** None of the 3 skills declare `one_of`; `validateManifestStructure` already expects `one_of` keys in `required`/`optional`/`variants.required`, and `when_mode` filters on `handoff.mode` (`blueprint`/`direct`), not variants.
  - *Cost:* Edit 15 frontmatter blocks (3 `SKILL.md` + 12 subroutines), add a 3-line refusal in `validateManifestStructure`, delete `variants.optional` handling from `scan-skill-shape.ts` (`checkSubroutineInputShape`) and `validate-handoff-schema.test.ts` (`collectInputEntries` JSON cast). Net code shrinks.
- **Rejected options:**
  - *a (add `optional?: ManifestEntry[]` to `ManifestVariant` and walk everywhere):* Propagates the split-model complexity into 6 files (`contracts.ts`, 5 walkers in `validate-handoff-schema.ts`, `handoff-resolver.ts`, `subroutine-registry.ts`, `validate-producer-consumer-bindings.ts`, `contracts-verify.ts`) for 5 keys that have zero semantic difference from top-level `optional`.
  - *c (close):* Leaves 5 live keys outside manifest shape checks, invisible to `handoff-resolver.ts` and `validate-producer-consumer-bindings.ts`, and keeps the `JSON.parse(JSON.stringify(variant))` cast in `validate-handoff-schema.test.ts`.
- **Evidence:**
  - `operator` — `INTAKE.md` `## Source: operator 2026-12-02 message 2` (2026-12-02): reduce complexity causing issues before adding code.
  - `better-than-training` — live YAML scan of all `.claude/skills/**/*.md` and code inspection of `.claude/hooks/types/contracts.ts`, `validate-handoff-schema.ts` (`buildInputTypeMap`, `validateManifestStructure`, `validateOneOfGroups`, `activeManifestEntries`, `manifestInputsToValidate`, `validateInputBounds`), `handoff-resolver.ts` (`allManifestEntries`), `subroutine-registry.ts`, `validate-producer-consumer-bindings.ts` (`manifestEntries`, `manifestEntryByKey`), `contracts-verify.ts`, `scan-skill-shape.ts` (`checkSubroutineInputShape`), and `validate-handoff-schema.test.ts` (`collectInputEntries`) (2026-12-02).
  - `practitioner` — `learnings/history/2026-09-13-manifest-variant-optional-undermodelled.md` `## Case` and `## Evidence` (2026-09-13).
- **Pitfalls:**
  - Removing `optional:` from `test-audit-technical-seo/SKILL.md` `scope: setup` and `scope: redirect-inventory` leaves variant entries with no `required:`; remove those now-empty variant objects too.
  - Verify `bun run test:wiring-checks` and `bun run skills:scan` pass after flattening (`populateInputs` skips `manifest.optional`, and flattening both `SKILL.md` and subroutines preserves skill-vs-subroutine parity).
- **Questions not asked:** Should `validate-handoff-schema.ts` also drop the dead `variants.optional` checks in `validate-handoff-schema.test.ts` (`requiredOptionalConflicts` and `build_env` assertions) in the same edit so no test keeps the concept alive? Yes — clean them up together.

---

## Q2 · What happens to `migrate-to-baseline.js`'s comment-blind scanners and marker-based classifiers (#966, #991)?

- **Pick: a (close both #966 and #991; record for the operator whether `migrate-to-baseline.js` should be deleted outright).**
  - *Reason:* Runtime check first: a consumer project runs `node .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js <output_path>` from consumer repo root (`version-migration.md` `## Process`), where root `package.json` is managed via `SHARED_ROOT_PATHS` (`admin-factory-update/scripts/root-files.ts`) and ships `@babel/parser` (`^7.26.0`) and `@babel/traverse` (`^7.26.0`) in `dependencies`. Six sibling `node` scripts in `dev-build-astro/scripts/` (`helper-loading-check.js`, `sitemap-finalizer-check.js`, `verify-href-gate.js`, `verify-consent-lifecycle.js`, `section-contract.js`, `script-references.js`) already `require('@babel/parser')`, and our probe confirmed `node` resolves it from `dev-build-astro/scripts/`. **However, option b fails Signpost 6a's net-code-reduction gate:** the three hand-written scanners (`balancedEnd`, `hasTopLevelComma`, `enclosingBrace`) total only 57 lines; `@babel/parser` cannot parse `.astro` SFCs directly (`classifyLayoutShape`/`transformLayout` edit Astro frontmatter, HTML directives, and inline `<script>` tags, so an AST rewrite still needs HTML/script extraction + span splicing); and for `astro.config.mjs` alone, the sibling `@babel/parser` + `@babel/traverse` checkers (`helper-loading-check.js` + `sitemap-finalizer-check.js`) take 313 lines just to *classify* two blocks without rewriting them. Replacing the scanners with `@babel/parser` therefore adds net code and maintenance surface on a legacy-only migrator whose temp-copy transaction already preserves byte-safety. Under Signpost 6a ("fix a live legacy surface only when the fix replaces hand-written scanning with less code, else close"), closing both and asking the operator about retiring the 1,283-line script is the right call.
  - *Cost:* Zero code added; commented-out `// experimental: { csp: true }` remains a byte-safe late halt (`MIGRATION_CANDIDATE_UNBUILDABLE`) if a pre-baseline site still triggers it.
- **Rejected options:**
  - *b (replace scanners with `@babel/parser`):* `@babel/parser` resolves in consumer repos, but replacing 57 lines of scanners plus ~140 lines of regex/span transforms across both `astro.config.mjs` and `.astro` layouts with AST parsing/traversal + `.astro` script extraction adds code rather than reducing it, failing Signpost 6a.
  - *c (keep scanners, parse `legacy` transform outputs in preflight):* Explicitly adds code on top of the scanners (violating Signpost 6a and the operator carry) and misclassifies `#991` commented config as `PREFLIGHT_UNRECOGNIZED_SHAPE` instead of ignoring dead comments.
- **Evidence:**
  - `operator` — `signposts.md` `## Taken` (Signpost 6a) and `INTAKE.md` `## Source: operator 2026-12-02 message 2` (2026-12-02).
  - `better-than-training` — scratch probe of `migrate-to-baseline.js` `classifyCspShape`/`stepCsp` on `// experimental: { csp: true },` (confirmed `{ state: 'legacy' }` and mangled `// security: {\n  csp: true,\n},`); `node -e "require('@babel/parser')"` probe from `.claude/skills/dev-build-astro/scripts` (exit 0); inspection of `version-migration.md` `## Process`, `admin-factory-update/scripts/root-files.ts` (`SHARED_ROOT_PATHS`), `package.json`, `migrate-to-baseline.js`, `helper-loading-check.js` (136 lines), and `sitemap-finalizer-check.js` (177 lines) (2026-12-02).
  - `practitioner` — `learnings/history/2026-09-18-preflight-classifier-transform-validity.md` and `2026-09-18-scanners-skip-strings-not-comments.md` `## Case` and `## Evidence` (2026-09-18).
- **Pitfalls:**
  - If active client migrations still hit commented `// experimental:` blocks and lose build time before halting, closing leaves that friction open. Removed by surfacing the retirement question to the operator: delete `migrate-to-baseline.js` if no pre-baseline sites remain, or re-open only a minimal comment-state patch in the 3 scanners if migrations are still active.
- **Questions not asked:** Do any live client Astro repos still predate the 7.3.3 baseline? If none do, deleting `migrate-to-baseline.js`, `subroutines/phases/version-migration.md`, and `test/version-migration/` removes >1,500 lines and drops `test:version-migration` from `framework:core-lane-c`.

---

## Q3 · What happens to the old `kit/thank-you.astro` seed that sniffs for `gtm.js` (#979)?

- **Pick: a (delete `kit/thank-you.astro`; point `open-event-items.test.ts`, `ga4-direct.md`, and `gtm.md` at `kit/status-lead.js`).**
  - *Reason:* Repo-wide grep across `.claude/`, `integrations/`, and `shared/` confirms zero prose, manifests, scripts, or kit docs hand `kit/thank-you.astro` to any worker (`dev-build-astro/kit/README.md` does not even list it). Live thank-you generation uses `scripts/generate-status-pages.mjs` with `kit/status-lead.js`, which stamps `transport` and already contains `gtag('event', 'generate_lead', lead)` matching `open-event-items.test.ts`'s assertion. Directly satisfies Signpost 6a and eliminates L2 split truth.
  - *Cost:* Delete 1 file (45 lines) and update 3 references. Verify with `bun run test:open-event-items`.
- **Rejected options:**
  - *b (keep and rewrite `kit/thank-you.astro`):* Violates Signpost 6a and keeps an unreferenced duplicate seed beside `kit/status-lead.js`.
  - *c (close):* Leaves a dead buggy file in `kit/` and leaves `open-event-items.test.ts` validating the dead file instead of the live `kit/status-lead.js`.
- **Evidence:**
  - `operator` — `signposts.md` `## Taken` (Signpost 6a, delete legacy surface with no live caller) (2026-12-02).
  - `better-than-training` — repo-wide grep of `.claude/`, `integrations/`, `shared/` for `thank-you.astro` / `kit/thank-you` / thank-you seed; inspection of `kit/thank-you.astro`, `kit/status-lead.js`, `kit/README.md`, `scripts/generate-status-pages.mjs`, `subroutines/analytics/ga4-direct.md`, `subroutines/analytics/gtm.md`, and `arch-create-analytics-config/test/open-event-items.test.ts` (2026-12-02).
  - `practitioner` — `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` `## Case` (2026-09-18).
- **Pitfalls:**
  - `open-event-items.test.ts` checks `text.includes("gtag('event', 'generate_lead'")`; `kit/status-lead.js` emits `gtag('event', 'generate_lead', lead);` verbatim, so swapping the path keeps the test green — confirm via `bun run test:open-event-items` and `bun run contracts:verify`.
- **Questions not asked:** Is `dev-build-astro/kit/form-error.astro` similarly orphaned now that `generate-status-pages.mjs` generates `src/pages/form-error.astro`? Worth checking in a quick follow-up grep if tidying `kit/`.

---

## Q4 · How do the batch skills and their authoring guidance stop teaching `allowed-tools: [Read, Write]` with a `!` bun startup line (#985)?

- **Pick: a (add `Bash` to the four batch skills' `allowed-tools` and fix `_template/SKILL.md` and `parallel.md`, with no paid launch).**
  - *Reason:* Live inspection answers both checks in the brief:
    1. **Direct invocation IS live:** three workflow proof/recording scripts invoke `design-variant-batch` directly via `Skill(skill="design-variant-batch", ...)` rather than through a pooled slot (`run-variant-count-proofs.ts` `dispatchSkill`, `record-mockup-bundle.ts` `dispatchStage`, `record-mockup-video.ts` `dispatchStage`).
    2. **`inject-context --render` (`buildSlotRender` in `context-build.ts`):** ignores the worker's `allowed-tools`, **but requires** the worker's 10 `!` inject-context lines (`--page 1..10` ascending), and `page-line-contract.test.ts` enforces those exact 10 `!` lines on every `argument-kind: handoff` skill.
    Meanwhile 7 of the 11 `*-batch` skills already include `Bash` in `allowed-tools`. Bringing the remaining 4 (`test-check-batch`, `design-variant-batch`, `test-schema-batch`, `test-meta-tag-batch`) and the two authoring docs in line closes L2 split truth with 6 one-line edits and zero new checks.
  - *Cost:* 6 one-line text edits; zero code added; zero paid launch cost.
- **Rejected options:**
  - *b (paid direct-fork launch first, then a):* Unneeded spend. The 2026-09-18 isolated probe already demonstrated the permission denial, and unifying the 4 stragglers + 2 stale doc lines with the other 7/11 live batch skills is strictly cleaner regardless of host version changes.
  - *c (remove `allowed-tools` and `!` lines as dead config):* Disproved by live code — `design-variant-batch` is invoked directly by 3 workflow scripts, and both `buildSlotRender` and `page-line-contract.test.ts` hard-require the 10 `!` lines on every worker `SKILL.md`. Removing them would force rewrites of `context-build.ts`, `page-line-contract.test.ts`, and 3 proof scripts (adding complexity, not reducing it).
- **Evidence:**
  - `better-than-training` — inspection of all 11 `.claude/skills/*-batch/SKILL.md` files, `_template/SKILL.md`, `.claude/workflow/orchestrator/parallel.md` (`## Adding Batch Support to an Existing Skill`), `.claude/skills/_shared/scripts/context-build.ts` (`buildSlotRender`), `.claude/hooks/tests/page-line-contract.test.ts`, and direct-dispatch calls in `run-variant-count-proofs.ts`, `record-mockup-bundle.ts`, and `record-mockup-video.ts` (2026-12-02).
  - `practitioner` — `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md` `## Case` and `## Evidence` (2026-09-18).
- **Pitfalls:**
  - Worker bodies like `test-check-batch/SKILL.md` instruct "Never use Bash"; state in `_template/SKILL.md` and `parallel.md` that `Bash` in `allowed-tools` is required for `!` context-injection startup expansion even when the worker body forbids Bash calls. Verify `bun run contracts:verify` and `bun run skills:scan`.
- **Questions not asked:** Should `run-variant-count-proofs.ts`, `record-mockup-bundle.ts`, and `record-mockup-video.ts` dispatch `design-variant-batch` through `meta-batch-slot-*` instead of directly, so production and proof harnesses share one batch path?

---

## Q5 · Where does the background-video controller tell autoplay denial from a self-inflicted abort (#980)?

- **Pick: a (gate `offerManual` on `NotAllowedError` in `design-create-mockup/kit/video-playback.md` and its rule text only; leave the three fixture pages untouched).**
  - *Reason:* `kit/video-playback.md` is the live single authority builders emit into every new mockup and site, so gating `offerManual` on `err && err.name === 'NotAllowedError'` (plus updating the matching rule sentence) fixes the live user-facing defect in 2 lines. Leaving the three fixture pages alone avoids pointless churn and hash breakage:
    - `variant-01-bg.html` (`playback-background-reduced-motion`) has its `sha256` pinned in `playback-probe-map-variant-01.json` (`test:variant-review`), and under reduced motion its script returns before calling `play()`.
    - `delivery/pages/variant-01-dock-ledger.html` and `variant-02-harbor-signal.html` are recorded session outputs (`record-mockup-video.ts`), `variant-01-dock-ledger.html` already has an always-visible toggle, and `playback-probe.mjs` already treats controls-set as a reason signal rather than an early exit.
  - *Cost:* 2 lines edited in 1 markdown file; zero fixture hashes disturbed.
- **Rejected options:**
  - *b (as a, plus edit the three fixture pages):* Mutating recorded delivery outputs (`delivery/pages/*`) decouples them from their session recordings, and mutating `variant-01-bg.html` breaks `playback-probe-map-variant-01.json`'s `sha256` without exercising the fixed path (reduced motion never calls `play()`).
  - *c (close):* Leaves the live reference controller (`kit/video-playback.md`) emitting a known bug (`AbortError` revealing native controls on playing background videos) into every future mockup.
- **Evidence:**
  - `better-than-training` — inspection of `.claude/skills/design-create-mockup/kit/video-playback.md` (`## Role: background`), `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`, `.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json`, and `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/playback-background-reduced-motion/{variant-01-bg.html,playback-probe-map-variant-01.json}` (2026-12-02).
  - `practitioner` — `learnings/history/2026-10-11-fixture-reveal-transient-aborterror.md` `## Case` and `## Evidence` (2026-10-11).
- **Pitfalls:**
  - Make sure `offerManual` guards `err && err.name === 'NotAllowedError'` (safe if a browser ever rejects with a non-Error value) and that the rule text names `NotAllowedError` specifically so restructured "functionally equivalent" controllers keep the same gate.
- **Questions not asked:** Does `dev-build-astro/subroutines/phases/media-asset-integration.md` (cited in the intake) repeat the ungated `play().catch` prose, or only point to `kit/video-playback.md`? Check during leaf implementation so no second copy drifts.

---

## Q6 · What does a `verify-fixtures` runner do when `--fixtures-root` names one fixture's own folder (#960)?

- **Pick: a (`fixtureDirectories` returns `[root]` when `root` itself holds the marker file, and a run collecting zero fixture cases throws naming `fixtureRoot`).**
  - *Reason:* Directly closes L5 ("absence reads as pass") while making the natural per-fixture CLI (`--fixtures-root <leaf-dir>`) work without temp parent copies. Scratch probes confirmed `render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root <leaf>` currently prints nothing and exits 0, while `image-slot-coverage/scripts/verify-fixtures.ts --fixtures-root <leaf>` runs zero fixture cases and crashes inside `runCanonicalHandoffFixture()` with a misleading `ENOENT` on `<leaf>/all-resolved-pass/fixture.json`.
  - *Cost:* ~4 lines per runner, plus handling `runCanonicalHandoffFixture()` cleanly when `fixtureRoot` is a leaf dir.
- **Rejected options:**
  - *b (zero-case failure only):* Stops the silent pass, but leaves the per-fixture CLI broken for 1 saved `if` line, forcing workers to build temp parent directories just to run one fixture.
  - *c (close):* Leaves a confirmed L5 silent-pass defect on a live verification runner.
- **Evidence:**
  - `better-than-training` — scratch probes running both `verify-fixtures.ts` scripts against copied single leaf fixture directories (render-paragraph-coverage: exit 0, empty stdout/stderr; image-slot-coverage: 0 fixture cases + `ENOENT` on `<leaf>/all-resolved-pass/fixture.json`), plus inspection of both runners and their `collect-all.test.ts` files (2026-12-02).
  - `practitioner` — `learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md` `## Case` and `## Evidence` (2026-11-20).
- **Pitfalls:**
  - **Crucial catch in `image-slot-coverage/scripts/verify-fixtures.ts`:** `runCanonicalHandoffFixtureBody` unconditionally reads `join(fixtureRoot, 'all-resolved-pass')`. If `--fixtures-root` points at a single leaf fixture dir, `fixtureDirectories(fixtureRoot)` will find that leaf, *then* `runCanonicalHandoffFixture()` will fail with `ENOENT`! Fix by either skipping `runCanonicalHandoffFixture()` when `fixtureRoot` is itself a leaf fixture (`existsSync(join(fixtureRoot, 'fixture.json'))`) or reading `all-resolved-pass` from the default fixtures root when targeting a leaf; also check `dirs.length === 0` *before* appending `runCanonicalHandoffFixture()` so an empty parent dir fails with the zero-cases error.
- **Questions not asked:** Do the other sibling fixture runners (`repo-paths/scripts/verify-fixtures.ts`, `motion-vocabulary/scripts/verify-fixtures.ts`) use the same `fixtureDirectories` pattern or a static fixture list? Worth a 1-minute grep if generalizing, though out of scope for #960 unless they share the bug.

---

## Q7 · How does a lint error stop hiding behind 29,500 warnings and infos (#968)?

- **Pick: a (add `--diagnostic-level=error` to `package.json` `scripts.lint`: `"biome lint --diagnostic-level=error .claude integrations shared"`).**
  - *Reason:* Scratch probe on Biome 2.5.13 over a copy of `.claude/hooks` + `integrations` + one planted `noUnsafeOptionalChaining` error in `integrations/tests/zzz-err.ts` proved both halves:
    - Default `biome lint .claude integrations` exited 1 with `Found 1 error. / Found 2707 warnings. / Found 8321 infos. / Diagnostics not shown: 11009.` and **omitted the error location completely** (Biome streams diagnostics in traversal order, not severity-first).
    - `biome lint --diagnostic-level=error .claude integrations` exited 1 with `Found 1 error.`, printed zero warnings/infos, and showed the exact file:line location and rule; clean runs exit 0 with one summary line.
    One CLI flag aligns what `bun run lint` prints with what fails its exit code, adding zero lines of code.
  - *Cost:* 1 CLI flag in `package.json`.
- **Rejected options:**
  - *b (raise `--max-diagnostics`):* Prints tens of thousands of non-blocking warnings/infos into `framework:verify:cheap` logs, blowing agent context and breaking again once count exceeds the cap.
  - *c (close):* Leaves every future `cheap` lint failure opaque, costing a manual diagnosis rerun each time.
- **Evidence:**
  - `better-than-training` — scratch probe with local Biome 2.5.13 (`node_modules/.bin/biome`) on a copy of `.claude/hooks` + `integrations` + planted error comparing default vs `--diagnostic-level=error`, plus inspection of `package.json` and `biome.json` (2026-12-02).
  - `practitioner` — `issues/closed/technical-seo-loop/pagespeed-cause/pagespeed-cause/implementation/report.md` `## Commands run and results` (2026-11-28).
- **Pitfalls:**
  - Default `--max-diagnostics=20` still applies if a run hits >20 *error-level* diagnostics at once (acceptable — 20 real errors already unblock diagnosis).
  - Developers wanting warnings/infos on a single file can still invoke `bunx biome lint <file>` directly.
- **Questions not asked:** None for this leaf (silencing the 29.5k unblocked warnings/infos in `biome.json` is a separate hygiene choice).

---

## Q8 · Which commit does the fixture release publisher build from (#971)?

- **Pick: a (change `publishRelease` in `release-publisher.ts` to pass `ref: "HEAD"`, and delete the `update-ref refs/heads/main` workaround in `wrangler-removed.fixtures.ts`).**
  - *Reason:* Code audit of all 15 callers of `publishRelease` / `publishFixtureRelease` under `.claude/skills/admin-factory-update/test/` confirms **zero** fixtures intentionally move `main` away from `HEAD` before publishing: every caller either has `HEAD === main`, or (`wrangler-removed.fixtures.ts`) detaches `HEAD` and dances `update-ref refs/heads/main` solely to work around `ref: "main"`. Scratch probe on a `--shared` clone detached at `PIN_COMMIT` (`9646c4ba8899e8a835f230d962b3fe9d0ac4b6dc`):
    - **Closed the intake's evidence gap:** with `ref: "main"`, `git rm -rq --cached --ignore-unmatch` fails with `error: the following files have staged content different from both the file and the HEAD: ... (use -f to force removal)` because `git rm --cached` without `-f` compares the temp index (`main^{tree}`) against both `HEAD` and the working tree (`PIN_COMMIT`).
    - **Proved `ref: "HEAD"` on detached HEAD:** `buildReleaseCommit({ repoDir, ref: "HEAD", previousRef: "refs/heads/release" })` succeeded, set the parent to `PIN_COMMIT`, and stripped `issues/`.
    Option a reduces code and aligns the helper with every caller's intent.
  - *Cost:* 1-word edit in `release-publisher.ts` (`"main"` → `"HEAD"`), delete 4 workaround lines in `wrangler-removed.fixtures.ts`. Verify with `bun run test:factory-update` and `bun run test:factory-update-proofs`.
- **Rejected options:**
  - *b (keep `main`, refuse when `HEAD !== refs/heads/main`):* Adds a guard while preserving the awkward `update-ref` workaround in `wrangler-removed.fixtures.ts` — opposite of the operator carry.
  - *c (close):* Leaves a misleading `git rm` failure trap for any fixture publishing a non-`main` checkout.
- **Evidence:**
  - `better-than-training` — audit of all 15 caller files under `.claude/skills/admin-factory-update/test/`, plus scratch probe of `buildReleaseCommit` (`release-build.ts`) on a `--shared` clone detached at `9646c4ba8899e8a835f230d962b3fe9d0ac4b6dc` testing both `ref: "main"` (reproduced exact `git rm --cached` error) and `ref: "HEAD"` (clean release commit) (2026-12-02).
  - `practitioner` — `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md` `## Case` (2026-11-18).
- **Pitfalls:**
  - Even with `publishRelease` using `HEAD`, any caller invoking `buildReleaseCommit` with a non-HEAD `ref` or dirty working tree over a dropped path (`issues/`) still trips `git rm --cached` without `-f`; adding `-f` (`["rm", "-rqf", "--cached", "--ignore-unmatch", "--"]`) in `release-build.ts` is 1 character and completely safe because `GIT_INDEX_FILE` is a private temp index and `--cached` never modifies the working tree.
  - Note `release-build.ts` commit message template `"release: main " + refSha + " without issues/"` embeds `refSha` (not branch name), so detached `HEAD` commits remain well-formed.
- **Questions not asked:** None beyond the 1-character `-f` fix in `release-build.ts` above.

---

## Q9 · What happens to the two permanent files with `.temp` paths named after closed leaves (#976)?

- **Pick: b (derive `CONSUMER` from `ROOT` and rename the two `.temp/` scratch paths in `capture-analysis-validation.ts` to neutral script-derived names under `.temp/capture-analysis-validation/`; delete `OLDEV` and the never-running `stale 38af4c4 evidence` test in `check-context-acceptance.test.ts`).**
  - *Reason:*
    1. `capture-analysis-validation.ts` already computes `ROOT` from `import.meta.dir` and already writes receipts to `path.join(ROOT, '.temp', 'capture-analysis-validation', 'receipt-...')`. Changing `CONSUMER` to `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')` and `RUN_REL` to `path.join('.temp', 'capture-analysis-validation', 'run')` is the exact same 2-line edit as option a, fixes portability off one machine, removes both closed-leaf names from `.temp/`, and leaves the committed recording folder `kit/fixtures/recordings/pass-two-review-notes/` untouched (which `verify-analysis-completion.ts` reads).
    2. In `check-context-acceptance.test.ts`, the `if (fs.existsSync(OLDEV))` test (`stale 38af4c4 evidence is rejected on the three repaired cases`) is an L5 vacuous pass because `.temp/context-acceptance/38af4c4` does not exist. The **five self-contained synthetic tests directly below it in the same file** already cover all three repaired cases (F1–F3):
       - `oversize-handoff rejects a token that lands on page 1` & `oversize-handoff accepts the token only on a later page`
       - `batch-slot requires recorded regroup evidence with clean re-fit`
       - `new-site requires fresh-site artifacts and all checks true`, `new-site rejects the recorded worker log while its phase is in progress`, & `new-site rejects the previous drivers ASCII font payload`
       Deleting `OLDEV` and the 10-line vacuous test removes dead code with zero coverage loss.
  - *Cost:* 2 lines changed in `capture-analysis-validation.ts`, 11 lines deleted in `check-context-acceptance.test.ts`. Net code shrinks.
- **Rejected options:**
  - *a (derive `CONSUMER` from `ROOT`, keep leaf-named `.temp` slugs):* Same edit count as b, yet leaves `proof-34b/consumer-pass-two-review` and `.temp/pass-two-review-notes/run` contradicting the script's own `.temp/capture-analysis-validation/` receipt path and the lesson itself.
  - *c (close):* Leaves a hardcoded `/home/ivan/...` path that fails on any other checkout path, plus an L5 vacuous test in `check-context-acceptance.test.ts`.
- **Evidence:**
  - `better-than-training` — inspection of `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, `verify-analysis-completion.ts`, `kit/fixtures/recordings/pass-two-review-notes/README.md`, and `.claude/workflow/scripts/check-context-acceptance.test.ts`; grep confirming zero other scripts depend on `consumer-pass-two-review` or `.temp/pass-two-review-notes` (2026-12-02).
  - `practitioner` — `learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md` `## Case` and `## Learning` (2026-09-23).
- **Pitfalls:**
  - Do **not** rename the committed recording folder `kit/fixtures/recordings/pass-two-review-notes/` — `verify-analysis-completion.ts` replays it and its `README.md` records historical provenance. Only update the two ephemeral `.temp/` constants (`CONSUMER`, `RUN_REL`) in `capture-analysis-validation.ts`.
  - `check-context-acceptance.test.ts` `recordedCase()` also carries a historical metadata string `cwd: '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer'`; leave that recorded-evidence fixture field alone (it is not accessed on disk).
- **Questions not asked:** Are there other permanent scripts under `.claude/workflow/scripts/` or `.claude/skills/` that still hardcode `/home/ivan/` (like `CONSUMER` here)? Worth a one-line grep during leaf implementation if keeping the sweep clean, or keep strictly scoped to #976's two files.
