# Brief: root-influence

## What
Three places where code outside the checkout can decide a framework result stop doing so:
- The video intake optimizer (`.claude/skills/_shared/scripts/video-intake-optimizer.ts`) loads ffmpeg-static and ffprobe-static only from `<its own checkout>/node_modules/<pkg>` and refuses any binary whose real path sits outside that package's canonical directory, naming the path.
- C8 (`.claude/hooks/tests/video-intake-optimizer.test.ts`) proves a missing package by copying the optimizer's real source closure into a fresh test-owned root that lacks the package. It no longer renames anything in a live install.
- `detectRepoRoot` (`.claude/skills/_shared/libraries/repo-paths/index.ts`) refuses when CLAUDE_PROJECT_DIR differs from the git toplevel of the current directory, naming both paths.

## Why
C8 passed or failed depending on what the parent checkout had installed (framework#221). A bare-name module lookup walks every ancestor folder and honors NODE_PATH, and ffmpeg-static returns FFMPEG_BIN verbatim, so a binary from anywhere on the machine could run. C8 also renamed packages inside the shared install, which breaks every concurrent reader and leaves the install broken after a kill. A CLAUDE_PROJECT_DIR inherited from another checkout points hooks at the wrong repo.

## Done-criteria
1. With both packages present in the checkout's node_modules, the optimizer CLI succeeds with cwd and specRoot outside the checkout.
2. With NODE_PATH pointing at a folder holding a usable ffmpeg-static, a checkout missing the package still fails naming it.
3. With FFMPEG_BIN pointing outside the ffmpeg-static package, the optimizer refuses and names the resolved path.
4. A package symlink whose real target is outside the checkout's node_modules is refused with the resolved path named. A symlink into `<checkout>/node_modules/.bun` is accepted.
5. In a test-owned root holding the copied optimizer closure, each missing package fails naming that package, although a usable copy sits in a parent folder inside the test root. A PATH marker executable never runs. No rename or removal touches any install outside the test root, and the root is gone after the run.
6. With CLAUDE_PROJECT_DIR set to a different checkout than the cwd's git toplevel, detectRepoRoot refuses naming both paths. With it equal or unset, behavior is unchanged.
7. The optimizer header comment states what the code enforces.
