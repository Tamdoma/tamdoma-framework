# Design: verify-history-free

## Binding decisions, verbatim

From issues/chart/consumer-repo-runs/forks/verify-history.md, Taken (A's picks under full autopilot, 2026-11-18, not operator words): `1a 2a 3a 4a`.

- 1a. Decided by signposts 2a and 4a: a check correct work must edit to pass (two exemption patches already) is a self-pin. Stated basis, per E: the leaf's migration proof is done, and a kind edit is an ordinary reviewed change to the single source table; no test claims to catch a re-kind after this. What still catches the rest: compile errors for still-used deleted codes, the retired-code assertion, dispatch cases in `verify-network.test.ts` (785, 851, 1154). Rejected 1b (keeps the self-pin wherever akrogon runs, which is every leaf) and 1c (same, plus a no-op plain run). Standing dissent: E would keep 1b for the re-kind property.
- 2a. Decided by the operator lock: in the framework repo "with neither, it fails" stays exactly as today, and a consumer has no producer change to judge (framework paths are never edited there, getting-started.md:95). A reads the 2026-10-10 lock as scoped to framework producer runs, the case it was asked about; this reading is recorded for the operator. Rejected 2b (contradicts the lock's "with neither, it fails" in the framework) and 2c (contradicts the lock's 1a placement, breaks `verify-aliases.test.ts:495-500`, needs an `issues/config.yaml` step). Cost: a markerless consumer still reads its own `origin/HEAD` until its first update writes the marker (B). Standing dissent: D (gate only where a base is pinned) and E (explicit-base rule everywhere).
- 3a. Decided by 6a (C and D reproduced the consumer failure) and 2a (a base/head equality proof cannot prove anything after its leaf merged). The id-bearing manifests are real recorded data and stay as committed fixtures (B: separate the live property from the historical input). `HEAD^` stays, recorded only (6a, not reproduced). Rejected 3b (leaves `test:satellite-content` red in consumers after the leaf lands, D).
- 4a. Decided by the operator's open row N4 and the session's scope. Rejected 4b. Recorded only.

Correction 2026-11-18, A's, adopting the final-shape checks (slots/final-check-{B,C,D,E}.md), binding for 2a and 3a only:
- 2a: argument validation runs first, so malformed arguments stay a UsageError with the marker present (B,E). The skip fires only when `.claude/installed-release` is a regular file, no `--base` is given and `AKROGON_BASE` is empty, and it is checked before `origin/HEAD` is looked up, so a consumer with no `origin/HEAD` also skips (C). The reason names the marker path; the gate reads no sha from it (D), so an empty or malformed marker cannot crash it; a marker that is not a regular file leaves today's resolution in place (B: visible, never a silent suppression).
- 3a: the committed id-bearing manifests are scrubbed: every host is replaced by a synthetic domain, session and tool ids and their pairing kept (B: `site-1` holds webstore.ansi.org and extension.arizona.edu; hard limit on committed fixtures).

Correction 2026-11-18, A's, adopting the leaf review (slots/leaf-review-{B,C,D,E}.md), binding for 2a and 3a only:
- 2a: a blank `AKROGON_BASE` counts as not supplied, as the gate already trims it (D).
- 3a: scrubbing keeps every (site, page, judgment) session and tool id pair; the implementation compares the pairs once against the manifests at `c660cdb05e` and records the result in its report, and no shipped test reads that commit (B).

Binding avoidance mechanisms: the failing case is a scratch repo with no framework objects and a site-only `origin` (D, LESSONS.md:36); the framework repo still rejects a real unbumped schema change with no base supplied the same way as today (B); the skip JSON keeps the shape `schema-gate.fixtures.ts` parses (C).

Operator lock carried (issues/chart/merge-gate/forks/cheap-checks.md, Taken 2026-10-10, 2a): "schema-producer-gate takes its base from AKROGON_BASE, or from an explicit `--base <ref>` for standalone runs. With neither, it fails and says which to supply. No silent fallback to local main." This leaf does not change the gate's resolution anywhere `.claude/installed-release` is absent.

Excluded binding decisions: the pages wrangler decisions (forks/pages-wrangler-home.md) belong to leaf pages-wrangler-home.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: this is a bug fix plus deletions. Criterion 1 is the red-first reproduction of #690 (charting reproductions by slots B, C, D and E recorded it). The scratch repo is temporary repo setup inside a test, not machinery; it must hold no framework objects, because a clone of the framework passes every option. Deleted tests are judged as a batch: what still catches each failure is named in 1a and 3a. The skip JSON is a product record with function checks only (it parses, `skipped` is true, `reason` is not blank). No model choice, no outside call.

## Leaf architecture

- Owned: `finding-records.test.ts`; `schema-producer-gate.ts` `resolveBase` and its `import.meta.main` output; `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` (new marker cases beside the existing ones); `content-batch-schemas.test.ts`; deletion of `content-batch-replay.ts` and `content-batch-cleanup.test.ts`; the new fixture manifests under `.claude/skills/write-satellite-content/test/`; `package.json` `test:satellite-content` only if it names a deleted file.
- Interfaces: marker path `.claude/installed-release` (the updater's `MARKER_PATH`, `run-factory-update.ts`, written by `writeMarker`, content the release sha plus newline). Skip JSON keys `skipped`, `reason`, `unbumped_paths`. The marker test is a regular-file check only; no sha is read.
- Consumers of changed state: `schema-gate.fixtures.ts` parses the gate's stdout JSON on clean runs; the skip object must parse there. `verify-aliases.test.ts` requires `test:schema-version-bumps` reached once in the `framework:verify` closure; the script entry stays. akrogon seats and check runs export `AKROGON_BASE`, so the skip never fires in a leaf worktree.
- Open for the plan: the synthetic domain set for the scrubbed manifests (an existing fixture-network convention if one exists); whether `schema-gate.fixtures.ts` strips the marker from its synthetic repos already (they are built fresh, so likely absent); the fixture file names and folder for the id-bearing manifests.
- Exclusions: `internal-gate-proof-resume.test.ts` `HEAD^`; HEAD-default readers (`verify-aliases.test.ts`, `chrome-label-context.test.ts`, `writer-contract-context.test.ts`, `test-satellite-network-blueprint.ts`); `getting-started.md`; the updater; no remote-name detection anywhere.
