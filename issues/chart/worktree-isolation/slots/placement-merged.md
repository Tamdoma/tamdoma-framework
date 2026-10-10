# Placement merged, 2026-10-10

Sources: slots/placement-A.md, placement-B.md, placement-C.md.

## Pick
- Store outside every checkout, persistent, akrogon-owned, `~/.akrogon/worktrees/<repo>/<slug>`, not /tmp (A,B,C).
- Ancestor guard: akrogon refuses to create a worktree and refuses to run a check when any canonical ancestor of the worktree holds node_modules or package.json, naming the path. Runs at every check, because an ancestor can gain node_modules later (C). A proposed a planted-sentinel canary in preflight; C's direct ancestor check senses the cause more cheaply and covers later changes (A accepts C).
- Checks run with Bun auto-install disabled: with no node_modules above, Bun fetched a public npm package instead of failing (A probe P3).
- Merge stack build and base-red reruns use the same store, so seat, merge and base runs share one kind of place (A,C). Two places gave two answers today (base green in /tmp, red in the store).

## No-move options and why rejected
- Barrier folder (empty node_modules/package.json, tsconfig paths, local flags): walk continues (A,B probes).
- Symlink `issues/worktrees` -> outside store: isolates (A,C probes), but git records and reports the physical path (C probe), so it is the same move with a second name and one more part (A,B,C). Migration aid at most.
- Mount namespace (bwrap/unshare) hiding the root: works, including child processes and root-file reads with a full leaf-only view (B,C probes). Rejected as default: the guarantee holds only inside the wrapper, so an agent's hand run sees the unmasked system and seat and check disagree again (C); every mount (git metadata, browser sockets, tools) becomes an obligation, Linux-only (B). F1b-shaped after Q1 chose 1a (C).
- Resolver interception: a Bun preload onResolve plugin ran but did not intercept imports or createRequire on the pinned runtime (B probe); no boundary flag (A,B,C). Low confidence that no route exists (B).
- Isolated linker / PnP: parent-only package still imported with --linker isolated (B probe).
- Root never has node_modules: root runs hooks and scripts; setup reinstalls on any root check; inflow with no outflow (A,B,C).
- Bare repo with main checkout as a sibling: cleanest layout but moves the root too, a larger migration (A,B,C).
- Clean copy per check: two representations of the leaf; hand runs still inside (A,B,C). Install is 1.4 s warm, so time is not the objection (C).
- Package tombstones (exports null): works per name only; growing inventory (B).
- Merge-only outside: seat green, merge red pattern (C).

## Systems view (A,B,C agree)
- S1 root node_modules: inflows from any root install, no outflow; under ancestry it is an undeclared input to every leaf check.
- B1 check loop aims at "works in a clean checkout"; its sensor reads leaf plus root, so it errs both ways. Moving makes sensor and target the same system; wrappers fix the sensor only inside the wrapper.
- R1 bad: root changes -> false reds -> holds and reruns -> longer-lived leaves -> drift -> more reds. R2 bad: false greens -> undeclared deps merge -> consumers break.
- R3 good after the move: results reproduce anywhere, failures are attributable, fewer reruns, root state stops mattering (B,C). B adds: report commit, base, runtime and declared-input identity with each result.
- New balancing loop: the ancestor guard senses the cause directly (C).
- S3 stale worktrees need an outflow (two detached since 10-02/10-03) (C).

## Evidence highlights
- Warm-cache worktree install 1.4 s, 429 entries; leaf node_modules hardlinked to ~/.bun/install/cache (C).
- No node_modules or package.json in ~, ~/Work, ~/Work/infra, ~/Work/infra/tamdoma, /tmp, ~/.akrogon, ~/.local (C).
- akrogon ensureWorktree compares realpaths, so an outside store is accepted (next.ts:276-308); linkEnv uses absolute paths (C).
- `issues/worktrees` appears in 108 files, all fixtures, recordings, chart notes and 4 akrogon files; no framework source (C).

## Where slots differ
- B keeps the namespace as the best answer if physical placement must stay. A and C reject it for the two-sensor problem.
- C wants tsc @types and biome config discovery named in done-criteria (same walk).

## Corrections after rebuttals
- B R1: the move removes registered-root ancestor lookup and nested scanning only. Hardlinked installed bytes and the root .env link (next.ts:311-313,329) stay with install-sharing and outside-inputs. "Root state stops mattering" holds for package lookup only.
- B R2: a namespace around the whole seat process tree (next.ts:402-422) gives hand runs the same view, so it does not inherently create two sensors. Its rejection rests on mount mapping, coverage, new red sources and Linux-only cost.
- B R3, C R1: no global flag. After setup the leaf has node_modules, which already stops auto-install (C probe: an existing, even empty, node_modules in the cwd stopped it; a child bun with another cwd ignores the parent's bunfig). Mechanism: the ancestor guard also requires the leaf's own node_modules to exist before a check runs; independently rooted fixtures carry their own bunfig `[install] auto = "disable"` or empty node_modules. Proof: a missing-package child invocation fails without fetching, a local-package invocation succeeds.
- C R2: child processes and a leaf-only view of root files are B's probe; C masked only node_modules.
- C R3: the 108-file count excludes chart notes.
