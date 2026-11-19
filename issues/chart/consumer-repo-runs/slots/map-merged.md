# Merged map: consumer-repo-runs

Sources: map-A.md, map-B.md, map-C.md, map-D.md, map-E.md, all read at framework HEAD 0c067142e (C re-checked at 7204a58df), 2026-11-18. A's follow-up reads after merging are marked (A, checked).

## Reproduction

- #690 fails at HEAD (A,B,C,D,E). Scratch consumer with `origin/main` at a site-only commit and the framework committed on top: `env -u AKROGON_BASE bun test --isolate .../finding-records.test.ts -t 'every retained code'` exits 1 at `finding-records.test.ts:90` (B,C,D,E). With no `origin/main` it fails at `:84` (D).
- #690's residue route is already gone: `8580cc3b7` (2026-11-18) removed `framework:verify` from client skill text, `write-satellite-content/SKILL.md` included (B,C; A checked `git show --stat`). `getting-started.md:78` still names `framework:verify` as the consumer's main verification path (A,C,D).
- #692 refuses at HEAD (A,B,C,D,E). Only the refusal text changed (`ownedNameReason`, `root-files.ts:287-290`, from root-dependency-ownership). Both of its routes fail a root site: no site folder exists, and root 4.54.0 breaks the adapter peer `^4.125.0` and makes `dev-cf-workers-deploy` halt `WRANGLER_VERSION_MISMATCH: expected 4.143.1, got 4.54.0` (reproduced by C, inspected by A,D).
- Local flexadur checkout is stale (June 2026) and not the reported state (A,B,C,D,E). Peer range and dry-run results are reporter evidence only.

## Mechanisms

- M1 #690: framework checks read the host repo's git refs as if it were the framework repo (A,B,C,D,E). akrogon always exports `AKROGON_BASE` in seats and check runs (A: akrogon `src/seat.ts:295`, `src/run-check.ts:326`), so the `origin/*` fallback only serves plain runs.
- M2 The `finding-records` base comparison is a leaf's migration proof kept forever. `ITEM_KIND` is derived from `FINDING_RECORDS` (`finding-records.ts:85`), so on main the comparison checks the table against itself (B,C,D). Two later leaves already patched exemption sets into it (`be32053f2`, `201fd809e`) (C). E disagrees: with `AKROGON_BASE` set it still catches a leaf that silently re-kinds a retained code.
- M3 `schema-producer-gate.ts` (in `framework:verify:cheap`) falls back to `origin/HEAD` (A,B,C,D,E). In a consumer it falsely passes an unbumped schema change against a consumer base (B, reproduced) or exits 1 with UsageError when no `origin/HEAD` exists (C,D, reproduced). The `origin/HEAD` fallback is A's 2026-10-27 autopilot pick (local-verify-parsers), not operator words (A checked). The operator's 2026-10-10 lock forbids a silent fallback to local main (merge-gate/forks/cheap-checks.md).
- M4 More git-history readers in `framework:verify` (B,C): `content-batch-replay.ts:17` fixed `BASE_REV c660cdb05e` ("leaf merge-base with main") feeds `content-batch-schemas.test.ts` (id-bearing manifests at BASE_REV, byte-identical base/head replay) and `content-batch-cleanup.test.ts`; C reproduced exit 1 in a consumer clone without framework objects. `internal-gate-proof-resume.test.ts:10` reads `HEAD^` (fails only in a single-commit or shallow clone, not reproduced in a real consumer shape). HEAD-default readers are safe: `verify-aliases.test.ts:9`, `chrome-label-context.test.ts:144`, `writer-contract-context.test.ts:282`, `test-satellite-network-blueprint.ts:362` (B,C,D,E).
- M5 #692: the framework's root `package.json` is both its own dev manifest and every consumer's root manifest. Q39 makes all its names framework-owned (A,B,C,D,E). #590 added `wrangler: 4.54.0` there for the pages lane (B,C,D,E). Wrangler is only spawned by path, never imported (E).
- M6 The framework itself needs two wrangler versions: pages 4.54.0 at the repo root, workers 4.143.1 at the project root, exact checks both (A,B,C,D,E). pinned-toolchain assumed they never share a `node_modules` (`pages-wrangler.md:90`); a root site breaks that (B,D). pinned-toolchain's survey of 15 consumers excluded the reporting ones (D).
- M7 Updater delay: the installed updater plans the run. `281a0cd6` predates the release-runner handoff (`e8364ffcd`, 2026-10-09, `run-factory-update.ts:713-751`), so an updater code fix reaches such consumers one update late, while a change to the incoming manifest reaches every consumer on the first run (B,C,D,E).

## Systems

- Stock: git-base and fixed-commit checks inside `framework:verify` (A,B,C,D,E). Inflow: leaf proofs of "my change kept X against my base" stay as permanent tests. Outflow: none. The framework repo always has the history, so merge verify never sees the failure (A,C,D,E). #618 and #690 are instances. Cut: a check needs no framework history, or is deleted when its claim was a one-time migration proof (B,C,D).
- Stock: framework names in the consumer root manifest, 46 dependencies and 220 scripts (A,C,D). Inflow: each framework tool added at the root. Reinforcing loop: a claim refuses a root site, the operator hand-pins the release value, the site's own toolchain breaks, the next report follows (A,B,D,E). Cut: framework tools the framework only spawns live in a framework-owned folder (B,C,D,E).
- Larger cut, outside this chart: consumers stop running `framework:verify` at all, since framework paths are never edited there (D,E; open as needs row N4 of chart mirrored-seeds-617-630) (D).

## Options per fork, with slots

F1 · finding-records base comparison
- Delete `baseKinds()` and the base half; keep a git-free assertion that the three retired codes stay absent (B,C,D). What still catches a dropped or re-kinded code: the `Record<RepairableCode, RepairKind>` type, the key and kind parity tests at `finding-records.test.ts:99-110`, dispatch tests in `verify-network.test.ts` (B), review.
- Bind the base comparison only when `AKROGON_BASE` is set, skip by name otherwise (E).
- `AKROGON_BASE ?? HEAD` (A's map).
- Resolve `tamdomasource/release` or the installed release (rejected by A,B,C,D,E: moving target, compares against a release the consumer did not branch from).

F2 · schema-producer-gate in a consumer
- Exit 0 with a recorded skip line when `.claude/installed-release` exists and neither `--base` nor `AKROGON_BASE` is supplied (C).
- Move `test:schema-version-bumps` out of `framework:verify:cheap` to the akrogon changed-test step (D; touches `issues/config.yaml`, a step on main).
- Keep the producer comparison where a base is supplied, consumers run only the gate's fixture cases (B).
- Prove harm first, then bind to an explicit base (E).

F3 · other git-history readers (M4)
- Same leaf, one rule: a test whose claim was a leaf's base/head migration proof is deleted; real recorded data read from history is committed into the tree as a fixture; `HEAD^` replaced by a constant (C).
- Record only (B).

F4 · where the pages wrangler lives
- Out of root `devDependencies`, into a framework-owned tool folder with its own `package.json` and lock at 4.54.0; `wranglerRoot()` defaults there, `TAMDOMA_WRANGLER_ROOT` still overrides, workers lane unchanged (B,C,D,E).
- Pages uses the site project's wrangler (A's map; rejected by the pages recordings keyed to 4.54.0).
- npm alias at root (rejected: D's scratch proof `alias/` showed bun links `node_modules/.bin/wrangler` to the alias, so the site's `wrangler --version` printed 4.54.0).
- One version at 4.143.1 (rejected: needs paid or live re-recording of nine pages replies, no grant; a peer range still differs from an exact pin) (B,C,D).
- Consumer value wins (rejected: reverses operator Q39) (A,B,C,D,E).
- Move all framework deps to `.claude/package.json` (C; reopens root-dependency-ownership 1c, breaks `<repoRoot>/node_modules` resolution).

F5 · installing the tool folder
- Pages preflight keeps `WRANGLER_NOT_INSTALLED` naming the exact tool-folder install command; the updater's `runInstall(cwd)` also runs for the tool folder (B,E). `runInstall` already takes a `cwd` (A checked `run-factory-update.ts:656-675`).
- Root `postinstall` script (C). Adds a root script name, which root sites may also use (A).

F6 · consumers already on the 4.54.0 workaround
- After the release drops the name, HEAD == installed and incoming lacks it, so `planPackage` removes `dep.wrangler` (A,B,C,D,E), or exits 2 if HEAD was edited back first (B,C). The value is not derivable (5a), so no automatic restore (B,C,D,E). Recovery is named, and both histories are fixture cases (B,C,D,E). Where it is named: update output (D), docs (C), existing messages (A: the updater's `removed=` key list, `root-files.ts:558`, and workers' existing `WRANGLER_NOT_INSTALLED` text "add wrangler to the project devDependencies and install").

Leaf split (A,B,C,D,E): two leaves, destination framework. L1 git-history-free verify (#690, F1 to F3). L2 pages wrangler out of the root (#692, F4 to F6). Independent. E would land L2 first.

## Pitfalls

- Proving L1 only in the framework repo, where every option passes: the failing case is a scratch consumer repo built outside any repository (D, LESSONS.md:36).
- Deleting unbumped-schema protection in the framework: the framework still rejects a real unbumped edit (B).
- Fresh framework clone or updated consumer lacking the tool-folder binary: preflight halt names the install command; the updater installs it (B,C,E).
- `TAMDOMA_WRANGLER_ROOT` test seam keeps overriding (C). Workers must not point at the tool folder (E).
- Scanners that walk `.claude/` could walk the new nested `node_modules` (A; biome already excludes `**/node_modules`).
- `project-wrangler.fixtures.ts:68` asserts the root binary; rewritten on the property (B,C).
- Committed fixtures use synthetic names, never flexadur or drc360 (D).

## Outside the intake, recorded only

- `failBoth` (`run-factory-update.ts:54-58`) writes each refusal to stdout and stderr, so a terminal shows it twice (C,E).
- Root sites still share `astro`, `@astrojs/sitemap`, `tailwindcss` with the release (C,D). Whether root-level sites are a supported layout has no recorded answer (D).
- `getting-started.md:78` and consumer `framework:verify` (D,E; N4 elsewhere).
- `wrangler-bin.ts:1-3` header sentence becomes wrong for pages; updated with the code (E).
