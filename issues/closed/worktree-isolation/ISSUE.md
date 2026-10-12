# Issue: worktree-isolation (framework)

Destination: a leaf worktree's checks give the same result as a clean standalone checkout of the same commit. Nothing outside the worktree can change a leaf's check result, and checks leave nothing behind in the checkout.

Chart: issues/chart/worktree-isolation (CHART.md, forks/, forks/proofs.md).

## Leaves (all parallel, no blocked-by)
- copyfile-install: repo bunfig copyfile backend, one shared fixture-install helper, every installing test in a fresh root per run.
- root-influence: optimizer loads ffmpeg/ffprobe only from its own checkout's package, C8 proves missing packages in a test-owned root, detectRepoRoot refuses a mismatched CLAUDE_PROJECT_DIR.
- check-scratch: test and script scratch moves out of the checkout into per-run roots under os.tmpdir(), no framework text tells writers to put scratch under /.temp/ (path-security.ts prefixes unchanged) (B,C), kept artifacts go to caller-named holders (B), a sensor fails a run that leaves new ignored entries.
- recording-consumers: every recording and proof driver builds its consumer through the one builder, without issues/, and deletes it after the run.

## Sibling issue in akrogon
akrogon issues/open/worktree-isolation owns the worktree store, ancestor guard, constructed check env with per-run TMPDIR, per-leaf .env, reconciler and migration, and `akrogon base-run`. No framework leaf builds any of these.

## Operator steps on main (not leaves; leaves never touch issues/)
1. S3, after copyfile-install merges: reinstall the root checkout's node_modules once (`rm -rf node_modules && bun install --frozen-lockfile`), so the copyfile backend applies there.
2. S1, after akrogon worktree-store and check-env and framework copyfile-install merge: in framework issues/config.yaml set `worktree_root: ~/.akrogon/worktrees/framework`, add `--backend=copyfile` to `setup`, and add the `env:` list of names the checks actually consume.
3. S4, after recording-consumers merges and while no proof holds a lane flock: sweep root .temp once, including proof-34b-a-consumer and the four hand notes (disk-stock 3a).
