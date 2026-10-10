# Binary boundary: blind notes B

2026-10-10. No binary peer notes read. Boundary 1a/2a/3a remain taken. All experiments used disposable /tmp fixtures, --no-install and local files. Scratch directories were removed and absence checked. No installed dependency or live worktree was modified.

## Q1. Where may ffmpeg/ffprobe resolve from?

### 1. Pick, reason and cost

**D1: source-checkout-local packages, enforced by the optimizer itself.** Resolve the package entry from that checkout's exact node_modules package location, without bare-name ancestor fallback. Canonicalize the package location before loading it and require it to belong to the source checkout. Canonicalize the exported binary and require it to belong to that canonical package. Allow symlinks into the checkout's own `.bun` store. Reject package links or binary exports escaping the checkout/package, with a dependency-naming error. No PATH fallback or new external-binary option.

This preserves the current separation: source checkout provides program dependencies; specRoot provides media, outputs and judgments. cwd remains irrelevant to package identity. The lifecycle ancestor guard is valuable for all importers, but it does not run around ordinary consumer use of this program and does not constrain a local package's exported binary.

Cost: bounded changes to the existing binaryPath boundary and its proofs. This deliberately removes the currently accepted `FFMPEG_BIN` escape. Existing consumers depending on an outside override will fail instead of silently consuming an undeclared binary. No such consumer was established in this inspection. Evidence E1-E4 below, T4 design judgment, 2026-10-10.

### 2. Rejected options

- **O1: keep bare resolution and trust the lifecycle guard.** It protects guarded leaf checks from ancestors but leaves production consumers unguarded and still accepts external binary exports. A package can be locally installed yet export FFMPEG_BIN pointing anywhere. Evidence E2/E3/E4.
- **O2: make cwd the project root.** The invoking shell would change which dependency installation the same program uses. A scratch probe confirmed exact source-local resolution can work when cwd is elsewhere. It adds an implicit input rather than removing one. E2/E4, T4 consequence.
- **O3: make specRoot the dependency root.** Existing tests pass a fresh media/spec directory while importing checkout source. That directory need not contain dependencies. This changes the media-root contract and requires installs for data-only fixtures. E2, T4 consequence.
- **O4: load a bare package, then reject only an outside binary.** It may execute a parent package before the boundary check and does not establish where the package came from. Check the package location before loading and the export afterward. E2/E3, T4 design.
- **O5: reject every symlink.** Unnecessarily rejects a checkout-local isolated installation. The scratch `.bun` symlink resolved and stayed inside the checkout. Judge canonical ownership, not the fact that a symlink exists. E4.
- **O6: allow an outside package/export when explicitly reachable locally.** This would need a declared external-binary input and a different D4 promise. Neither is requested here. Keep the package-owned binary invariant instead. E2/E3, T4 choice.

### 3. Evidence, tier, source and date

All inspected 2026-10-10. T1 = operator material. T3 = code or direct observation. T4 = stated design inference.

- **E1, T1:** `issues/chart/worktree-isolation/forks/boundary.md`, Taken 1 and 2, removes implicit root influence and chooses guarded external leaf placement while keeping install sharing and outside inputs in separate forks. `forks/binary-boundary.md`, Q1/Q2, asks the product and proof boundaries.
- **E2, T3:** `.claude/skills/_shared/scripts/video-intake-optimizer.ts:7-8,173-195` promises package-local binaries, but uses createRequire(import.meta.url) with a bare package name and only checks that the exported path exists. `:505-517` uses specRoot for media and outputs, separately from binary lookup. `.claude/hooks/tests/video-intake-optimizer.test.ts:33-37,625-638` uses checkout dependencies with a temporary specRoot.
- **E3, T3:** installed source inspected at `issues/worktrees/page-measure-full-id/node_modules/ffmpeg-static/index.js:3-17,32-41` and package.json `:10`: FFMPEG_BIN is an actual supported override of the exported path. `ffprobe-static/index.js` exports its own platform/architecture binary under package/bin. This is local dependency-source evidence, not an assumed API.
- **E4, T3, scratch probe:** Bun `1.4.3-canary.1+620b50f6a`. A parent synthetic ffmpeg-static exported PARENT_BINARY. Bare createRequire from its nested source checkout loaded it even with cwd elsewhere and --no-install. Requiring the exact missing `<source>/node_modules/ffmpeg-static` failed instead. Adding that local package succeeded with cwd still elsewhere. A package symlink into `<source>/node_modules/.bun/...` succeeded and its canonical package/binary stayed within the source root. A link to the parent package failed the canonical containment predicate. Copying the actual ffmpeg-static index.js/package.json into scratch and setting FFMPEG_BIN to a scratch outside file exported that outside file. These prove resolution/ownership mechanisms, not a completed optimizer change or real transcode.

### 4. Pitfalls and what removes them

- **R1: a local directory entry can conceal an outside target.** Canonicalize package and binary separately. Use path-component containment, not a string prefix. Include an outside symlink and a sibling with a similar name in boundary proof. E3/E4, T4 proof proposal.
- **R2: an export override can defeat package locality.** Require the actual exported binary to belong to its canonical package. Test the real FFMPEG_BIN behavior in a fresh CLI process so require caching cannot obscure the input. E3/E4.
- **R3: binary-not-present errors can lose the useful dependency name during realpath resolution.** Preserve named package/missing-binary errors at this boundary. Do not convert failure to PATH lookup. E2, T4 error-contract proposal.
- **R4: moving worktrees is mistaken for product enforcement.** Keep the check-wide ancestor rule in akrogon and the binary provenance rule in the optimizer, with separate proof. E1/E2.

Systems view: local package and binary bytes are the program's dependency stock. Installs add/replace that stock. A bare lookup or exported override adds an invisible outside inflow. D1 removes that inflow at the product boundary. The binary check then measures the installation actually intended for this source checkout, rather than whichever root/override makes execution succeed. This is a T4 causal model grounded in E2-E4, not a measured performance claim.

### 5. Questions the fork does not ask

- **Q1:** Is support for externally linked ffmpeg packages or FFMPEG_BIN an intended product feature? If yes, it needs an explicit input contract rather than silently surviving a package-local promise. No evidence of a required consumer was found here.
- **Q2:** Should the existing resolver be reused by another binary consumer? Do not create a general resolver framework unless an inspected second consumer needs this same contract.

## Q2. How do C8 and the suite prove absence without mutating shared installs?

### 1. Pick, reason and cost

**D2: run the real CLI from disposable fixture-owned source and dependency roots.** Each absence case gets its own fixture checkout boundary, with the real optimizer's required source closure copied at the same relative layout and its non-target dependencies present. The missing package is omitted during fixture construction. Do not link the optimizer source back to the live checkout and do not symlink the entire node_modules directory. Package absence must be real in the source root selected by D1.

Keep Bun auto-install disabled as taken. Put a usable package in the fixture's parent to prove it cannot rescue the missing local package. Plant PATH executables that record any invocation, then assert that the dependency-naming non-zero failure happens without that marker. Keep positive installed-binary behavior and independent ffprobe output evidence. Where a fixture needs a present binary package, use an independent copy or the install-sharing fork's selected immutable-materialization mechanism, not live package rename.

**D3: remove the class by making every test-mutated install fixture-owned per invocation.** Read-only dependency use can share an immutable installation. Installation, removal, rename, chmod or package-content changes belong only to a private test root. Apply this to confirmed fixed-directory install writers below, not every occurrence of node_modules. This is the shared rule that makes repeated check runs independent.

Cost: a suite ownership audit and materialization changes for confirmed shared writers. Preserve source templates and immutable download cache reuse. Copy only each proof's needed source/dependency closure or reusable immutable template. Do not turn every check into a full fresh repository clone/install. Runtime and disk cost of the resulting fixture strategy remain unmeasured. E5-E7, T4 judgment.

### 2. Rejected options

- **O7: resolver seam/stub alone.** Can prove error formatting but cannot prove actual package absence, ancestor refusal or no PATH execution by the real CLI. Use small unit proofs only as supplements. E2/E4.
- **O8: rename and serialize C8.** A suite-local lock does not coordinate another check process or setup. Even a wider lock leaves mutable global fixture state and lengthens the queue. D2 removes the shared mutation instead. E5/E6, T4 consequence.
- **O9: rename the package in a private fixture.** Safe ownership, but unnecessary if the fixture starts with the package omitted. Construction makes the negative state explicit and removes restoration logic. E5, T4 choice.
- **O10: fix C8 and leave other writers alone.** Confirmed fixed fixture directories install and remove dependencies outside per-invocation roots. They remain shared across concurrent runs in the same checkout. D3 has independent evidence and is within the requested class-level audit. E6.
- **O11: use read-only permissions alone.** A writable directory can still allow rename/unlink of read-only files, and a host process can change shared hardlinked bytes despite another process's read-only mount. Enforced immutability can protect shared readers, but mutating tests still need private roots. Existing install-sharing must choose the byte policy. E5/E6, T4 consequence.

### 3. Evidence and existence elsewhere

- **E5, T3:** `.claude/hooks/tests/video-intake-optimizer.test.ts:629-638` renames package directories in the live checkout's NODE_MODULES. Finally restores them after ordinary errors but cannot restore after every possible process death. The mutation is certain. Actual concurrent failure was not reproduced because live installs were out of bounds.
- **E6, T3:** additional shared-install mutation exists in fixed fixture roots:

| Finding | Inspected mechanism | What removes the shared state |
|---|---|---|
| **F1: CSP fixture install/cleanup** | `.claude/hooks/tests/csp-spine.test.ts:52-56,255-265` installs dependencies in a fixed checkout fixture SITE. `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts:30-32,434-438` removes node_modules at that same fixed SITE. | Private SITE per invocation, including real proof-script runs. |
| **F2: EmDash E2E install/cleanup** | `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts:28-29,180-183,249-252` installs and later removes a fixed SITE's node_modules. | Private E2E SITE, with cleanup confined to its owner. |
| **F3: fixed browser-fixture installers** | `dev-build-astro/test/mpa-navigation/run.js:8,141-153`, `hero-small-h1/run.js:7-8,32-40`, `action-activation/run.js:7-8,32-40`, and `test-audit-design-impeccable/test/motion-probe/run.js:12,49-55` install in source-relative fixture directories and may remove dangling node_modules links. | Materialize writable fixture roots per run. |

The fixed roots are shared between invocations in the same checkout. This establishes the class beyond C8, not a proven overlap or failed race for every row. These are fixture installations, not additional proven renames of the checkout's top-level packages.

- **E7, T3:** counterexamples to a blanket cleanup: `admin-factory-update/test/transition-single.fixtures.ts:32-34,75-77,118` removes dependencies from its own temporary cloned consumer. `admin-emdash-fleet/test/run-backup.test.ts:44-48,264-267` creates an executable shim under fixture-owned temporary state. Their mutations are not evidence of the shared-install defect. Read-only fixture links such as `.claude/hooks/tests/media-intake-spine.test.ts:1118-1122` must be judged by ownership and immutability, not by the word node_modules.

The audit used rg over .claude source/tests excluding nested node_modules, followed by reads of mutation sites and root definitions. It found C8's live top-level package rename and the fixed-root writers above. It does not prove that indirect helper calls contain no other writers. All evidence inspected 2026-10-10.

### 4. Pitfalls, systems effects and removal

- **R5: copying only the entry file can make sharp or a relative import fail before the intended missing package.** Materialize the required real source closure and non-target dependencies. The error must name the deliberately absent package, not an incidental fixture omission. E2, T4 proof requirement.
- **R6: process death leaves `.hidden-*` packages in a shared installation.** Omission in a disposable root removes restoration from the live install entirely. The only outflow is deletion of the private fixture. E5, T4 consequence.
- **R7: per-leaf placement is mistaken for per-run fixture ownership.** A/B, setup and diagnostic runs can still use one leaf checkout. Private writable fixture roots remove contention regardless of worktree placement. E5/E6, T4.
- **R8: setup and teardown change a stock another run is consuming.** F1-F3 show dependency inflows from install and outflows from cleanup in shared fixture roots. Giving each invocation its own stock makes both operations local. Shared immutable cache remains reusable. This removes the failure cause instead of adding a balancing lock around it. E6, T4 causal model.
- **R9: the negative sensor is satisfied by the wrong failure.** Require the missing dependency's named error and absence of the PATH marker, plus a positive installed case. With real parent-package availability, a false rescue becomes observable. That improves the repair loop's target without weakening the production boundary. E2/E4, T4 proof proposal.
- **R10: retries create more conflicting runs while teardown races remain.** Independent fixture ownership removes this potential reinforcing loop. No queue-time reduction is claimed without measurement. E5/E6, T4.

### 5. Questions the fork does not ask

- **Q3:** Which leaf owns the confirmed fixed-fixture materialization changes? C8 alone is smaller, but the requested class-wide correction needs a named owner for F1-F3 or an explicit split with independently checkable private-root outcomes.
- **Q4:** How will the immutable/shared-reader versus private-writer rule be enforced across future tests? Prefer one existing fixture materialization pattern and runtime ownership checks at its destructive operations. A text search cannot prove ownership and should not become an exact-source-text gate.
- **Q5:** Which positive binary behavior belongs in the copied-source fixture versus existing real transcode coverage? Keep the smallest sufficient proofs and avoid repeating the expensive video suite merely to prove package locality.
