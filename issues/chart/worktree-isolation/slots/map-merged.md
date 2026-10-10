# Opening map merged, 2026-10-10

Sources: slots/map-A.md, slots/map-B.md. Tags name the slot that wrote the line.

## Evidence
- Leaf worktrees live at `<root>/issues/worktrees/<slug>` (akrogon src/next.ts:276-308, config.ts:42,232-233). All ten registered repos set `worktree_root: issues/worktrees` explicitly in issues/config.yaml:3, so changing the default alone changes nothing (A,B).
- Merge checks run in the leaf worktree (merge-issue SKILL.md:41,51). Only the stack build uses /tmp (batch.ts:95-96). A's claim that merge runs outside the root is withdrawn (B). Base-red reruns use a detached worktree at AKROGON_BASE; page-measure-full-id's base run in /tmp was green while the in-store base was red, so where the base run sits changes the base-red verdict (A).
- Bun walks ancestor node_modules; NODE_PATH only adds paths; `--no-install` does not stop the walk. B probe: createRequire from a fictitious importer under issues/worktrees resolved ffmpeg-static to the root node_modules on Bun 1.4.3-canary.1+620b50f6a, with --no-install (A,B). No checkout-boundary opt-out found in Bun docs, low confidence (B).
- Practitioner: Rush Stack names this "phantom dependencies" and removes it structurally, not per test (rushjs.io/pages/advanced/phantom_deps/, 2026-10-10) (A).
- The optimizer resolves via createRequire(import.meta.url) and accepts any resolved binary (video-intake-optimizer.ts:173-195), although its comment states D4 "project-local binaries only" (:7,:175). Product defect in consumer projects too (A). C8 renames the package in the installed tree, which also mutates an install shared with other running checks (B).
- Hardlinks: root and page-measure-full-id node_modules/ffmpeg-static/index.js share one inode (link count 20). Writes to installed package files in one checkout change the others (B). Not the cause of C8 (B).
- Root .env is symlinked into every worktree (next.ts:311-330). Several fixtures link back to the running checkout's deps by design (media-intake-spine.test.ts:1118-1122, photo-intake-optimizer.test.ts:338-351, others) (B).
- Reverse leak: tools run at the root see nested worktrees (cheap-checks narrowed lint for this reason) (A).
- config/init/sync disagree on `~/` expansion for worktree_root (config.ts:176-177 vs 232-233) (B).

## Forks and options
### F1 What guarantee do we build?
- F1a block root influence on dependency lookup, writable installed deps and implicit shared inputs; declare toolchain, credentials and live services as named inputs (B; A's K1 scope matches).
- F1b full filesystem sandbox with declared mounts. Stronger, larger runner change, cost unmeasured (B).
- F1c fix only C8 (A K1c, B M1c). Leaves the class open (A,B).
### F2 Where do leaf worktrees live?
- F2a one akrogon-owned store outside every checkout, per repo, persistent (not /tmp, lost on reboot) (A), with creation refusing placement inside a checkout or below node_modules/package.json ancestors, checked on canonical real paths (A,B).
- F2b change the default and configs but allow any custom path. An inside override brings the bug back (B).
- F2c keep inside and run checks in a clean copy (A) or intercept resolution (B). Slower, or partial and unsupported by Bun (A,B).
### F3 How does C8 prove a missing dependency?
- F3a run the real CLI in a disposable fixture with its own root and controlled deps, with a parent that does hold the package; no rename of the live install (B). A adds: the optimizer itself refuses a binary resolved outside the project root, and the fixture proves that refusal (A K2a).
- F3b inject a resolver stub. Does not prove the real boundary (A,B).
- F3c keep rename, serialize. Keeps both defects (B).
### F4 Installed byte sharing
- F4a copy backend for installs (no hardlinks), verify inode separation; disk and install time to measure (B).
- F4b keep hardlinks, enforce read-only deps (B).
### F5 Live worktree migration
- F5a akrogon move command with refusal, dirty-work preservation and state rewrite, run with seats stopped (A,B).
- F5b drain old leaves, new location for new leaves only (A,B).
### F6 Outside inputs (.env, PATH, NODE_PATH, fixture links)
- F6a capture declared inputs per run, allow named outside tools only (B).
- F6b keep them live and narrow the guarantee in writing (B).
### F7 Unblock merge-gate now?
- F7a remove root node_modules/ffmpeg-static and ffprobe-static, restoring the pre-13:29 state, re-dispatch failed leaves (A).
- F7b wait for the fix (A).

## Pitfalls
- A sibling folder still has ancestors; prove the lookup chain on canonical paths (B).
- Setup's install lock ends before the check; it does not protect C8's rename (B).
- Hardcoded `issues/worktrees` in akrogon docs (cheat.md:131, limits.md:27), skills and watch scripts break on move (A).
- Moved worktrees may carry absolute paths in generated deps or running processes (B).
- Do not rewrite every node_modules reference; some sharing is declared and correct (B).

## Where slots differ
- A treated F1 as implied by F2a. B wants F1 decided first so the promise matches the mechanism.
- B raises F4 and F6 as in-scope channels. A did not map them.
- A adds F7 (unblock now) and the optimizer's own product boundary in F3a.
