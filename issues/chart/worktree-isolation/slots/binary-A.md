# Binary boundary, slot A, 2026-10-10

## Q1. Resolution root and enforcement
Pick: the source checkout's own node_modules, enforced inside binaryPath by a realpath containment check (resolved package dir and binary must sit under `<checkout>/node_modules`, checkout = the directory the optimizer's own relative imports already assume, 4 levels above the script). Refuse otherwise, naming the resolved path. Cost: about ten lines plus one test. Symlinks inside node_modules (Bun isolated linker `.bun/` store) stay legal because realpath stays inside. Hardlinked files keep their in-checkout path, so install-sharing is unaffected.
Reason: the boundary guard (2a) removes ancestor lookup but not NODE_PATH. Probe 2026-10-10, Bun 1.4.2, scratch project with empty node_modules: `createRequire(<proj>/x.ts).resolve('ffmpeg-static')` threw "Cannot find module" plainly, and resolved to an outside dir when `NODE_PATH=<outside>` was set. So D4 "project-local binaries only" (optimizer :7, :175) is false today even after 2a, and the check makes the comment true by construction for any env.
Rejected:
- Guard alone: NODE_PATH leak above.
- CLI cwd as root: the CLI is run from any cwd (tests run it from the repo root), so the root would move with the caller. Adds a hidden input.
- specRoot as root: specRoot is client data (.spec tree), never a JS project. Mixing them makes every fixture specRoot need a node_modules.
- Explicit `--project-root` flag: new surface with one legal value.
Evidence: better-than-training, optimizer :173-195 and :516-517 (binaryPath called once per run before any spawn), probe above. Bun docs: NODE_PATH is honored by the resolver (observed, not cited).
Pitfalls: env NODE_PATH set in a seat → removed by the containment check. Linker change to isolated → realpath inside, covered by a done-criterion test with a symlinked package.
Fork does not ask: whether NODE_PATH should also be stripped for every check by akrogon (belongs to outside-inputs, and makes this check a second line, not the only one).

## Q2. Proving absence without mutating an install
Pick: extract a pure `resolveBinary(require, checkoutNodeModules, pkg, exportName)` and test it with a real `createRequire` rooted in a disposable temp project (empty node_modules for the missing case; one with a fake package dir for the present case; one with a package symlinked outside for the refusal case). C8 keeps "fails naming the dependency, no spawn" by asserting the thrown error and that it happens before any spawn (binaryPath runs at :516 before any runBin). No rename, no CLI subprocess, runs in milliseconds, parallel-safe.
Cost: the CLI-to-function wiring is no longer exercised by C8. One line (`binaryPath` passing `require_` and the checkout path) covers it, and every other CLI test proves the present path.
Rejected:
- F3a real CLI in an independently rooted fixture: the optimizer imports sharp and `../../../../integrations/lens/mockup-types`, so a fixture needs a copied source tree plus sharp without ffmpeg. Heavy and fragile.
- F3b mock/stub of require: proves the stub, not Bun's resolver.
- F3c rename plus serialization: keeps mutating a live install. A crash between the two renames leaves the checkout broken (the `finally` does not survive SIGKILL from a test deadline).
Class check: C8 is the only test that renames or deletes inside a checkout's node_modules (grep of .claude for rename/rm on node_modules, 2026-10-10). Many tests symlink the checkout's own node_modules into fixtures (writer-proof :278, composition-spine :1605, client-voice-spine :921 and others). Those read only, and under 2a they point at the leaf's own install. Removing the class for all cases: a selftest assertion that no test source writes under a node_modules path is a text guard and brittle. Better: run checks with the checkout's node_modules read-only? Not available without a namespace. So the one member is fixed directly and the class is recorded as a review rule. Open for peers.
Evidence: better-than-training, test :37, :625-641, grep results above.
Pitfalls: SIGKILL mid-rename leaves the install broken → removed (no rename). Parallel tests seeing a hidden package → removed.
