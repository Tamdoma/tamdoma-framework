# Opening map, slot A, 2026-10-10

Blind: B's map not read. Framework at 5cb74c3c6, akrogon at its working checkout.

## Evidence
- E1 better-than-training: leaf worktrees are created at `resolve(worktreeStore(repo), slug)` (akrogon src/next.ts:277, :300-301), worktreeStore = `<root>/<worktree_root>` (src/config.ts:232-233), default `issues/worktrees` (src/config.ts:42, skills/init-akrogon/SKILL.md:25). All 5 inspected registered repos use it (framework, akrogon, pi-extensions, lens, blepsis issues/config.yaml).
- E2 better-than-training: merge stacks are built at `leafTemp(repo, 'batch-'+id)` (src/batch.ts:95-96), which is `/tmp/akrogon-<uid>/...` (src/config.ts:236-240). So the merge runs outside the root checkout while seats run inside it. Seat and merge see different parent node_modules: a seat can pass by borrowing a root package and the merge then fails, or the reverse (today: seat red, merge stack would be green).
- E3 better-than-training: Node/Bun resolution looks in ./node_modules, then ../node_modules, up to /. No opt-out flag found in Bun docs (bun.sh/reference/bun/resolve, read 2026-10-10). NODE_PATH only adds paths.
- E4 practitioner: Rush Stack (Pete Gonzalez et al., Microsoft, rushjs.io/pages/advanced/phantom_deps/, read 2026-10-10) names this class "phantom dependencies": edges created by Node's rule that every parent folder's node_modules is visible. Rush and pnpm remove it structurally (strict per-project node_modules), not by per-test guards.
- E5 better-than-training: video-intake-optimizer.ts:173-178 resolves ffmpeg via `createRequire(import.meta.url)`, which walks parents. Its own comment (:7, :175 "D4: project-local binaries only") states the rule the code does not enforce. In a consumer project under any folder with node_modules, it can pick a binary outside the project. C8 (test :625, NODE_MODULES :37) hides the package by rename, which only works when no parent has it.
- E6 better-than-training: reverse leak. Worktrees inside the root are visible to root-level tools: cheap-checks Taken narrowed `lint` to `.claude integrations shared` because nested worktrees and .temp copies with biome.json broke root lint (forks/cheap-checks.md in merge-gate). The root .gitignore hides issues/worktrees/ from git (:40) but not from grep, biome, find or test discovery run at root.
- E7: framework holds 13 worktrees under issues/worktrees/ now, 7 of them active merge-gate seats; state.yaml records `worktree:` absolute paths (src/next.ts:356). setup.md:77: moving the worktree root needs reconciling existing worktrees and recorded paths.

## Forks
### K1 Where do leaf checkouts live?
- K1a (A pick) outside every checkout: akrogon default becomes a per-user store, e.g. `~/.akrogon/worktrees/<repo>/<slug>` or `/tmp/akrogon-<uid>/worktrees/...` next to merge stacks (E2). akrogon refuses a configured worktree_root that sits inside the repo or under any folder holding node_modules or package.json above it. Removes the class for every repo and makes seat and merge environments equal (E2), and removes the reverse leak (E6). Cost: one migration of live worktrees and recorded paths (E7); /tmp would be wiped on reboot, so a persistent home dir is safer. Later risk: tools that assume the worktree is under the repo (relative paths `../../`, docs, watch scripts, herdr cwd) break once; a grep for `issues/worktrees` finds them.
- K1b keep inside, run checks in a clean copy (like merge stacks). Doubles disk and install time per check. Slower seats, against merge-speed priority.
- K1c keep inside, fix tests one by one. Leaves the class open; the next root install or new dependency repeats today.
### K2 Should the optimizer itself enforce project-local binaries?
- K2a (A pick) yes: resolve from the project root explicitly and refuse a resolved path outside it; C8 then tests that refusal with a parent that does have the package (the real trap), instead of renaming folders. Removes a product bug that exists independent of akrogon (consumer projects).
- K2b only rewrite C8 to inject a resolution root. Test passes but product can still pick an outside binary.
### K3 Guard against recurrence
- K3a (A pick) akrogon config validation (preflight/status) fails when worktree_root is inside a checkout or below a node_modules/package.json ancestor, with the fix named. One check at the source, not per test.
- K3b also scan framework tests for rename-to-hide patterns. Per-test, keeps growing.
### K4 Unblock the 7 merge-gate leaves now or after the fix?
- K4a (A pick) now: remove root node_modules/ffmpeg-static and ffprobe-static (restores the pre-13:29 state, E: dates), re-dispatch the failed leaves. Costs nothing, reverts on the next root install, which K1a then makes harmless.
- K4b wait for K1/K2 to land. Merge-gate stalls for the whole chart.
### K5 Migration of existing worktrees
- K5a akrogon command moves worktrees (`git worktree move`) and rewrites recorded `worktree:` paths for every leaf, run while no seat is active.
- K5b new location applies only to new leaves; old ones finish in place. Mixed state until they drain; simpler.

## Pitfalls
- P1 door installs at root again (today's trigger). Removed by K1a, not by a rule for the door.
- P2 /tmp store lost on reboot mid-leaf. Removed by a persistent home store.
- P3 hardcoded `issues/worktrees` in skills, watch scripts, docs (akrogon docs/guide/cheat.md:131, limits.md:27). Grep and update in the same leaf.
- P4 tsconfig/biome/bunfig parent lookups: same walk-up class for config files. K1a removes them too.

## Destination ownership
- akrogon: K1, K3, K5 (default, validation, migration, docs, init skill).
- framework: K2 (optimizer + C8), the issues/config.yaml worktree_root change (door step on main), K4 unblock (operator step).

## Questions the operator should answer
- Which store path (home vs /tmp)? Should all registered repos move, or framework first?
