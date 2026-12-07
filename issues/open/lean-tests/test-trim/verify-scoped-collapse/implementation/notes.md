# verify-scoped-collapse — implementation notes (2026-12-07)

Mode: `implement: inline`, serial-solo. plan.synthesis and check.review skipped per cut-order.md:41
("remaining leaves skip plan.synthesis and check.review; work from brief.md and design.md, the land
verify is the proof"). There is no plan.md; decisions the design left open are recorded here.

## Design decisions (open-for-plan answers)

- **Area list and script names** (design open): one area per skill folder holding tracked `*.test.*`
  files, plus `.claude/hooks/tests/` (lane `hooks:selftest`), `.claude/workflow/` (`test:lane-workflow`),
  `.claude/scoreboard/` (`test:stop-census`, cheap, release-stripped), and `integrations/` (`test:lane-integrations`).
  Lane scripts are `test:lane-<skill-name>` (skill folder minus prefix family), one `bun test` invocation
  each: `bun test --timeout=10000 --isolate --path-ignore-patterns='**/*.spec.*' <./ roots>`. Roots are the
  folder's `test/` and `tests/` dirs plus extra dirs (`kit/` for dev-build-astro and test-audit-design-impeccable,
  `scripts/test/` for journey-strategy and backlink-portfolio, `scripts/` dirs for _shared and
  mockup-paragraph-coverage) — stated as `./` prefixes so a new file outside them fails the wiring check,
  which is the K3 enforcement surface for wiring. Rejected alternative: grouping by family prefix — arbitrary,
  worse for the scope gate that follows; bun lane process overhead is ~50 ms.
- **Cheap membership**: only objective checks — static scanners, typechecks, lint, contract/schema checks,
  the five new `check:*` scripts, `test:schema-version-bumps`, `test:stop-census` (release strips it),
  `test:sb-forms-declaration`, `test:sb-offer-forms`, `test:analytics-config` (fast fixture lanes already in cheap).
  Everything else (lanes, custom runners, `hooks:selftest`) is a direct member of `framework:verify:core`.
- **Custom runner naming**: kept existing names (nearly all already name their area, e.g.
  `test:sb-offer-forms` = dev-build-astro, `test:backlink-*` = backlink-portfolio). A bulk rename of ~60
  script names is churn with no functional change; the design's "named for its area" reads as the name
  identifying the area, which these do. Recorded for review.
- **Custom-runner timeout mechanism**: implemented as a `timeout <n> sh -c '<body>'` prefix inside each
  custom runner's script body (n=60, 120 for test:factory-update). Locked result kept: every custom runner
  runs under `timeout`. The design's named means (wrap inside run-verify-stages.ts only) does not give the
  stated result for any direct `bun run` invocation, and a body-local wrap covers every invocation path;
  per the locked-decisions rule the means is replaced, the stated result kept. run-verify-stages.ts is
  still edited for the K1 PATH/flag. Timeout values from cut-heavy-hooks-shared's measured chain walls
  (max measured custom runner 3.61 s; 60 s floor, 120 s for factory-update).
- **K3 reason files** (design open): `.claude/test-growth/<slug>.md`, one per leaf, non-empty, must be
  added in the same diff as the rise. The census compares each area's tracked `*.test.*` file count and
  summed line count at HEAD vs `AKROGON_BASE` using `git ls-tree` + `git cat-file`; `*.spec.*` excluded
  (wired surface is `*.test.*` only). When `AKROGON_BASE` is unset/empty or the merge-base computation
  fails, the rise check prints a skip line and exits 0. A fall needs nothing.
- **K1 stubs location** (design open): tracked folder `.claude/hooks/k1-stubs/` holding executable shims
  (`astro`, `wrangler`, `workerd`, `playwright`, `chromium`, `vite`, `lighthouse`), each exiting 1 with a
  refusal line on stderr. The preload and run-verify-stages prepend it to PATH and set
  `TAMDOMA_REFUSE_BUILD_BOOT_BROWSER=1`. Rejected: temp dir made by the preload — two implementations,
  lifetime bugs; a tracked folder is one implementation, no cleanup.
- **K1 flag**: `TAMDOMA_REFUSE_BUILD_BOOT_BROWSER`. Checked first inside `launchTestBrowser`
  (browser-owner index.mjs), `startLocalEmDash`/`startProductionEmDash` (kit/emdash/local-dev.ts +
  the test kit copy), and `build-entry.ts` step 4 (the astro build wrapper). Throw happens before any
  mkdir/write/spawn, proven with a spawn spy (criterion 10).
- **Kept-spine list**: `.claude/hooks/tests/kept-spines.txt`, one lane-exec path per line with comments;
  the wiring check resolves each entry to exactly one executing lane. Initial contents: the spine files
  that survive Q1 with fast stages (`backlink-audit-spine`, `schema-spine`, `csp-spine`, `composition-spine`,
  `media-intake-spine`, `ia-spine`, `satellite-review-spine`, `client-voice-spine*` etc.) — every file
  matching `*-spine*.test.ts` in the tree plus the four door-returned spines.
- **hooks:selftest coverage**: all of `.claude/hooks/tests/` with `--timeout=10000` (K2), dropping the
  ignore entries whose files are now wired nowhere else (verify-aliases stays in selftest; test:wiring-checks
  is deleted). The on-demand files under `.claude/hooks/tests/` that returned (build-routes, page-map-bindings,
  wireframe-readers-move + the 4 door spines) lose both their on-demand lines and the selftest ignores.
- **On-demand list pruning**: entries returning to lanes: the 4 door spines, build-routes, page-map-bindings,
  wireframe-readers-move, `_shared/scripts/check-site-design*.test.ts` (55 cases green in 24 s, max case
  under K2 measured live), dev-build-emdash add-offer-publish/end-offer/launch-sequence (measured fast:
  210 ms/1.9 s/847 ms), test-verify link-style-findings/site-capture-reuse/text-contrast-reuse (355 ms/538 ms/6.9 s),
  write-satellite-content/verify-network.test.ts (4.2 s). Staying on-demand: real-cloudflare.test.ts (env smoke),
  record-expectations.ts (renderer sweep runner), the runner files driven inside other tests (verify-fixtures.ts,
  run-fixtures.ts cast-draft-changelog, test-satellite-network-blueprint.ts), review-variants.mjs (product script),
  verify-variant-parity.ts and the 6 delete-verdict runners kept because recordings name them
  (verify-invariant-adherence-fixtures.ts, canonical-section-coherence, ecommerce-coverage, local-business-coverage,
  stem-sampling, markdown-field-coverage, verify-variant-plan.ts).
- **rerun resolution**: lanes keep the single-`bun test`-invocation shape rerun-named-failures requires.
  #1015 fix: a title ending in ` > (unnamed)` matches the file naming its suite (the title minus that
  segment) and reruns the owning lane with no `-t` filter (beforeAll failures cannot be filtered).
- **issues/ exclusion**: wiring ownership universe is tracked `*.test.*` files outside `issues/`
  (issues fixtures are evidence, not tests).

## Method notes

- Proof commands for the five checks are direct invocations of the product scripts (which exist only in
  this leaf's diff) on scratch copies, recorded through akrogon run-check.
- No full `framework:verify` is run by this seat (seat-full-verify.md): the land run owns it.
- `issues/config.yaml` keys (checks.cheap, merge_checks.verify, rerun.verify) unchanged.
