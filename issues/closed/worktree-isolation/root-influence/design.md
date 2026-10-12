# Design: root-influence

## Binding decisions, verbatim

### binary-boundary (forks/binary-boundary.md, Taken), 1a and 2a
2026-10-10, operator: "1a | 2a | 3a" (after the elid restatement of the round).

1. 1a: binaryPath loads the exact `<checkout>/node_modules/<pkg>` path (no bare-name walk, so no ancestor or NODE_PATH package runs), keeps the existsSync check and its "no usable binary" message, then requires the binary's realpath to sit inside the package's canonical (realpath) directory, refusing with the resolved path named. Uses the package export, never a copy of ffmpeg-static's platform table. Symlinks into `<checkout>/node_modules/.bun` stay legal. FFMPEG_BIN pointing outside is refused. The header comment (:6-8, :175) is corrected in the same change. Done-criteria: refusal tests for NODE_PATH, FFMPEG_BIN and an outside package symlink; an isolated-linker style symlink inside node_modules passes. Foreclosed: 1b binary-under-node_modules check after a bare require, 1c guard alone.
2. 2a: C8 copies the optimizer's real source closure (today video-intake-optimizer.ts, photo-intake-optimizer.ts, integrations/lens/mockup-types.ts) at its original relative layout into a fresh test-owned root per run, links sharp (and @img) into that root's node_modules, omits the target package, sets bunfig `[install] auto = "disable"` and spawns with `--no-install`. Proof after the 1a change: packages present succeed with cwd and specRoot elsewhere; each missing package fails naming it although a usable copy sits in a parent folder inside the test root (never os.tmpdir); a PATH marker executable never fires. No rename of any install. Foreclosed: 2b bundle, F3b stub, F3c rename plus serialization.

### outside-inputs 1a, detectRepoRoot part (forks/outside-inputs.md, Taken)
- 1a: [...] detectRepoRoot refuses when CLAUDE_PROJECT_DIR differs from cwd's git toplevel. [...] Operator, 2026-10-10.

### Exclusions
- binary-boundary 3a (fresh root for every installing test) belongs to copyfile-install.
- The constructed check env, the env-name guard (NODE_PATH, BUN_OPTIONS, BUN_INSTALL_CACHE_DIR, FFMPEG_BIN, CHROME_PATH, CDP_BROWSER_BINARY, global bunfig) and tool recording belong to akrogon check-env. The optimizer's own FFMPEG_BIN refusal here is independent of that guard and covers hand runs and hooks.
- The worktree store and ancestor guard belong to akrogon worktree-store.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- A bug fix shows its test failing before and passing after: C8's new form is shown red against the pre-1a optimizer (an ancestor copy resolves) and green after.
- Negative cases are criterion driven: NODE_PATH, FFMPEG_BIN and outside symlink each prove criterion 2-4 on a real spawn of the CLI, not a stub (F3b foreclosed).
- Smallest test at the real boundary: the CLI spawn. detectRepoRoot is tested by calling it in a child process with a set env and cwd.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts`: binaryPath (:178-196) and the header comment (:6-8, :175). Package root = realpath of `<dir of this module's checkout>/node_modules/<pkg>`, found from `import.meta.url`, never cwd or specRoot. Load the package's main via that exact path, read its export, existsSync, then two realpath containment checks in order (B): (1) the canonical package root lies inside the checkout's canonical `node_modules` (targets under `node_modules/.bun` are legal), so an outside package symlink is refused even when its binary sits inside that outside package; (2) the binary's realpath lies inside the canonical package root.
- `.claude/hooks/tests/video-intake-optimizer.test.ts`: C8 and the refusal cases. The closure copier copies the listed files at their relative layout into `mkdtemp` under a test-owned parent that itself holds a usable ffmpeg-static (to prove no ancestor walk), never os.tmpdir directly as the ancestor.
- `.claude/skills/_shared/libraries/repo-paths/index.ts`: detectRepoRoot gains the toplevel comparison when CLAUDE_PROJECT_DIR is set (`git rev-parse --show-toplevel` from cwd, realpath both sides). Error names both paths.
Interfaces: refusal messages name the package, the resolved path and the expected root.
