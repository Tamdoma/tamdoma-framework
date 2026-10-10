# Boundary Q2: placement, slot C, 2026-10-10

Blind notes. Read: INTAKE.md, forks/boundary.md, slots/map-merged.md, slots/map-rebuttal-B.md, the other five fork files, akrogon src (config.ts, next.ts, init.ts, batch.ts). Probes ran in a scratch dir under /tmp, removed after. Bun 1.4.2 (/usr/bin/bun).

## Why "outside the repo" is the question at all

Bun and Node find a package by starting at the importing file's real directory and checking `node_modules` in every parent up to `/`. Nothing stops that walk: no Bun or Node flag, `--no-install` and `NODE_PATH` do not (map-merged :8). "Inside the repo" means "under the root checkout directory", so the root's `node_modules` is on every leaf's walk. Any package the leaf lacks and the root has is found. That is the whole mechanism. The same walk is used by `tsc` for `@types` and by biome for config discovery, so the class is wider than C8.

There are exactly three ways to make a leaf not see the root: put the leaf where no parent has `node_modules` (move), hide the root's `node_modules` from the process (mount namespace, per wrapped process only), or intercept resolution in every runtime (unproven, partial). I probed the first two.

## Pick: O1, one akrogon-owned store outside every checkout, plus an ancestor guard at every check

Reason: the leak is directory ancestry, so placement removes the mechanism with zero runtime parts. The property then holds for every runtime and tool (bun, node, tsc, biome, chromium), for checks and for hand runs alike, on this machine and on any other. It is how a fresh clone already behaves, so "same result as a clean checkout" becomes true by construction instead of by a wrapper. Add one cheap sensor so the property cannot rot: akrogon refuses to create a worktree, and refuses to run a check, when any canonical ancestor of the worktree holds `node_modules` or `package.json`, naming the path. Creation-time refusal alone is not enough, because an ancestor can gain `node_modules` later (a stray `bun install` in `~`).

Location: `~/.akrogon/worktrees/<repo-key>/<slug>` (persistent, akrogon-owned, no repo clutter, same for all ten repos). A sibling folder next to the checkout also works; the guard makes the choice safe either way. Not `/tmp` (lost on reboot).

Cost: akrogon `worktreeStore` (config.ts:233) and default (config.ts:42), `init.ts:60-62` gitignore branch, the guard in the setup wrapper (config.ts:256-268), ten repo configs, two akrogon docs (cheat.md:131, limits.md:27, init-akrogon SKILL.md:25), and the migration fork for 13 live worktrees. Framework code has no source reference to the path; the references are hook test fixtures and emdash recordings with absolute `cwd` strings (grep today, 108 files, all fixtures or chart notes), which the migration leaf updates. Install cost per leaf is not a reason to stay: a fresh worktree installs from the warm cache in 1.4 s (probe today, 429 entries), and installed files hardlink to `~/.bun/install/cache` (1.3 G), so a 1.4 G worktree `node_modules` costs little disk.

What we get, plainly: every leaf result equals a fresh clone's; root tools stop seeing nested worktrees (the cheap-checks lint narrowing was a symptom of this reverse leak); seat hand runs and akrogon checks measure the same system; root installs become irrelevant to leaf outcomes, so nobody has to coordinate root state (the Q3 workaround was that coordination).

## Rejected options

- O2 keep the path, move the bytes: `issues/worktrees` becomes a symlink to the outside store. Probe: a worktree reached through the symlink does not resolve root packages, because Bun realpaths `import.meta.dir` and `process.cwd()` is physical. Git also records the physical path (`git worktree list`, `.git/worktrees/<slug>/gitdir`, `rev-parse --show-toplevel` all print the store path). So the logical path survives only in prose; every tool reports the store path anyway. It is O1 plus a second name for the same place, one more moving part. Useful at most as a short migration aid, not as the design.
- O3 mount-namespace mask per check: `unshare -rm` plus a tmpfs over the root's `node_modules` (or bwrap). Probe: inside the namespace the inside worktree no longer resolves the root package; `bwrap` installed, user namespaces enabled (max 504607). Rejected: the guarantee exists only inside the wrapper. An agent running `bun test` by hand in its pane sees the unmasked system, so seat and check disagree, which is the exact failure recorded (base green in /tmp, red in the store, INTAKE F3). Chromium's own sandbox inside a nested user namespace is a risk. It is F1b-shaped machinery after Q1 chose 1a.
- O4 resolution interception (NODE_PATH, loaders, bunfig): no boundary option exists; would need to cover imports, createRequire, child runtimes (B R1) and also tsc and biome. Unproven, partial, and a new moving part in every runtime.
- O5 rule: the root checkout never has `node_modules`. The root is a working checkout used by the door and humans; any configured check run at the root reinstalls through setup (config.ts:260, issues/config.yaml:4; B R3). The stock has inflows and no outflow, and a guard for it would again sense the wrong system.
- O6 bare repo with main as a sibling checkout (`framework/.git` bare, `framework/main/`, `framework/leaves/<slug>/`). Structurally the cleanest layout (no checkout is another's ancestor), but it moves the root too: registered roots, pane cwds, docs. Strictly larger migration than O1 for the same property. Worth knowing as the from-scratch layout.
- O7 checks in a disposable clean copy (F2c-a): copy per check sees only committed state, doubles the loop, and the seat's hand run still happens inside. Install is 1.4 s, so time is not the objection; the two-systems problem is.
- O8 merge-only outside: the stack build already lives in /tmp (batch.ts:95-96), so running merge checks there is cheap. Rejected as the answer: seats would stay inside and merge outside, so leaves go green at the seat and red at merge, the pattern the merge-gate chart exists to remove. Keep as a note: with O1, merge stack, base-red rerun and seat worktrees are the same kind of place.
- O9 only fix C8 and the optimizer boundary (F3a, binary-boundary fork). Needed regardless, but leaves removed dependencies, missing `@types` and every future absence test open (F1c).
- O10 leaves share the root install by design (no per-leaf install). Contradicts Q1 1a; also breaks when a leaf's package.json differs from the root's.

## Systems view

Stocks and flows:
- S1 root `node_modules`: inflow from any install at the root (humans, door inspections such as INTAKE F2, any root check through setup); no automatic outflow. Q3 removed two packages by hand, a manual outflow that the next root install reverses.
- S2 per-leaf `node_modules`: inflow setup per check (1.4 s warm), outflow worktree removal. Cheap and self-contained; this is the stock the checks should depend on, and the only one.
- S3 live worktrees: 13 in the store today, two detached since 2026-10-02/03, plus another session's scratch worktree and akrogon's merge-base worktree in /tmp. Inflow dispatch, weak outflow. Any inside stock is also what root tools scan.
- S4 failed leaves and consumed fix rounds: inflow true reds plus false reds and false greens produced by S1. Three merge-gate leaves failed on C8 with clean diffs.

Balancing loop B1 (check red, fix, check green) aims at "works in a clean checkout". Today its sensor reads leaf plus root ancestors, so it steers leaves toward "works given today's root state", and that state is a stock nobody owns that the door's own inspection changed. O3 and O4 correct the sensor only inside the wrapper, leaving a second sensor (the agent's hand run) that disagrees. O1 makes sensor and target the same system; there is no error term to correct. B2 (new, cheap): the ancestor guard senses the true cause (a `node_modules` above the worktree) instead of the symptom (a test red for the wrong reason), and refuses before any check runs.

Reinforcing loops. R1 (bad, today): root installs to inspect or unblock change leaf results, which prompts more root fixing (Q3), which changes more leaf results. R2 (bad, silent): a leaf that imports something only the root has merges green, breaks on the next clean machine, and triggers emergency root work. R3 (good, after O1): every leaf proves its own install, results reproduce on any machine, trust in checks rises, seats stop running things at the root, root state stops mattering, fewer reasons to touch it.

## Evidence
- Practitioner, probe 2026-10-10, Bun 1.4.2: inside worktree resolves a root-only package via createRequire, import.meta.resolve and Bun.resolveSync; physically outside, all three fail; symlinked path inside with bytes outside, all three fail and import.meta.dir and cwd print the physical path; `bun -e import()` same; node also not found.
- Practitioner, probe 2026-10-10: `unshare -rm` with tmpfs over the root `node_modules` hides it for the wrapped process; `bwrap` at /usr/bin/bwrap; /proc/sys/user/max_user_namespaces 504607.
- Practitioner, probe 2026-10-10: git worktree added through a symlinked dir records and reports the physical path.
- Practitioner, probe 2026-10-10: `git worktree add --detach` in /tmp plus `bun install --frozen-lockfile`, warm cache: 1.4 s, 429 entries; `~/.bun/install/cache` 1.3 G; a leaf `node_modules` reports 1.4 G (du) with hardlinked inodes (map-merged :11).
- Practitioner, 2026-10-10: no `node_modules` or `package.json` in /home/ivan, ~/Work, ~/Work/infra, ~/Work/infra/tamdoma, /tmp, ~/.akrogon, ~/.local, ~/.local/share today.
- Repo, 2026-10-10: akrogon config.ts:42 default, :233 `worktreeStore = resolve(repo.root, worktree_root)`, :256-268 setup wrapper; init.ts:60-62 gitignore only when inside root; next.ts:276-308 ensureWorktree compares realpaths of toplevel and common dir, so a store outside is accepted; next.ts:311-330 linkEnv symlinks the root `.env` by absolute path, so it works from outside; batch.ts:95-96 stack build in /tmp.
- Repo, 2026-10-10: `git worktree list` 13 store worktrees, two detached (emdash-health-run-v0 2026-10-02, emdash-offer-join-u7 2026-10-03).
- Repo, 2026-10-10: grep `issues/worktrees` outside chart notes: 108 files, all hook test fixtures (absolute `cwd`), emdash recordings, akrogon config.ts:42, init-akrogon SKILL.md:25, cheat.md:131, limits.md:27. No framework hook or script source references the path.
- Model: Node resolution (LOAD_NODE_MODULES) and TypeScript `node` module resolution both walk ancestors; Rush calls the result phantom dependencies and fixes it by layout (map-merged :9).

## Pitfalls and what removes each
- P1 an ancestor gains `node_modules` after creation (stray install in `~`): the guard runs at every check, not only at creation, on canonical paths, and names the offending path.
- P2 two names for one place (symlink, `~` expansion mismatch config.ts:176-177 vs 232-233): store the canonical path once; akrogon prints it; no symlink in the design.
- P3 absolute paths in fixtures, recordings, docs and running sessions: migration fork F5 with seats stopped; fixtures updated in that leaf; the store path comes from `akrogon config`, never typed.
- P4 `.env` and other outside inputs still reach the leaf by absolute symlink: by design today; outside-inputs fork decides; placement does not change it.
- P5 loss on reboot: not /tmp; `~/.akrogon` persists. Disk: hardlinks to the cache keep per-leaf cost low.
- P6 stale worktrees accumulate anywhere: give S3 an outflow (prune detached and merged worktrees), independent of placement.
- P7 the merge stack and base-red worktrees in /tmp are a second placement: put them in the same store so seat, merge and base runs share one kind of place.

## Questions the fork does not ask
- Q2a Does akrogon assert "no `node_modules` or `package.json` above the worktree" at every check run, in the setup wrapper, for all registered repos?
- Q2b Which exact store path, and who may install in its ancestors? `~/.akrogon/worktrees/<repo-key>/` keeps the ancestor set to `~/.akrogon` and `~`.
- Q2c Do the merge stack build (batch.ts:95-96) and the base-red detached worktree move into the same store?
- Q2d What is the outflow for stale worktrees (two detached since 2026-10-02/03)?
- Q2e Do `tsc` `@types` lookup and biome config discovery count in the destination's done-criteria, since they use the same walk?
