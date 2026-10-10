# Outputs inside worktrees, slot C notes, 2026-10-10

## Stock and flows
Stock: ignored files a check writes under `<worktree>/.temp`. Measured today (T2, `du` then `btrfs filesystem du`):
- selected-check/.temp: 17.5 GiB apparent, 49.5 MiB exclusive. Eight `size-fit-*` copies of the whole `.claude` tree (1.1 GB source), each 2.42 GiB apparent and 0 B exclusive: cpSync reflinks on btrfs. The "21 GB" in the question is apparent size.
- Other live leaves: 14 MB to 663 MB apparent each.
- Root `.temp`: 8.3 GB apparent, `proof-34b` 6.54 GiB exclusive. Not a check output: operator-made consumer proof roots cited by tracked recordings (schema-spine.test.ts:157 expects that absolute path; composition-spine recordings meta.json) and by review files (formspark-build-wiring review-A.md:14).
Inflow: hooks tests that build a scratch tree under `repoRoot/.temp`. 44 hooks test files write there; 5 sites use mkdtemp under `.temp` (unbounded: size-fit-copy.ts:20, csp-spine.test.ts:172, verification-gates.test.ts:41,:703, verify-network.ts:1266); the rest use a fixed subdir they rmSync at start (bounded, e.g. batch-size-fit.test.ts:224, schema-spine.test.ts:304). 294 test files already use os.tmpdir(), which is the seat's TMPDIR scratch (next.ts:413).
Outflow: the test's own `afterAll` cleanup (slot-render-fit.test.ts:105-108, unit-outcomes.test.ts:19-20, unit-outcome-consumers.test.ts:276-278). Nothing else: akrogon's requireClean uses `git status --porcelain`, which ignores ignored files, and `git worktree remove --force` at merge is the only sweep.
Class: cleanup rides on the writing process reaching afterAll. A killed, timed-out or crashed `bun test --isolate` worker skips it, and the copy is then owned by nobody. The leftovers sit at 14:53 ×3, 15:06, 15:30 ×2, matching the red size-fit runs selected-check's report describes (report.md:26,:33).

## Q1 pick: outputs go under the seat's TMPDIR scratch, and the scratch root moves off tmpfs
Every check-made tree (size-fit copies, csp-spine roots, verification-gates sandboxes, verify-network findings) is created with mkdtemp under os.tmpdir(), which akrogon already points at the per-leaf scratch (next.ts:413). The scratch already has an owner and three outflows: dispatch empties it when no tab is live (next.ts:400), removeLeafTemp deletes it (next.ts:731-735), and the migration 2a reconciler sweeps it. The test's afterAll stays as the fast path; the scratch sweep is the backstop, so a dead process leaks into a folder that is deleted anyway. Hooks tests already have this root: spec-sandbox-preload.ts:6 makes one mkdtemp under os.tmpdir() per run.
Second half: leafTemp's root is `/tmp/akrogon-<uid>` (config.ts:240), tmpfs (T2 `stat -f`). A 1.1 GB tree copy there is real RAM (its reflink-shared set is 1.02 GiB), five per selftest run. Move the scratch root beside the store on the home filesystem (`~/.akrogon/scratch/<repo>/<slug>-<hash>`) so cpSync reflinks again and a copy costs metadata only. base-rerun 1a moved base checkouts off tmpfs for the same reason.
Cost: the 5 mkdtemp sites change one path argument; the fixed-subdir tests change `repoRoot/.temp/<name>` to `join(os.tmpdir(), name)`; config.ts:240 changes its default; `/tmp/akrogon-1000` is emptied once by hand. No new verb, cap, or sweep.
Reason this removes the class: the worktree stops being a place checks write to, so a check's leftovers can never outlive the dispatch that made them, whatever the test did or failed to do.

## Rejected
- O2 fresh run root deleted after each run as the mechanism (binary-boundary 3a shape). Right for installs, and kept here as the fast path, but deletion in-process is exactly what fails when the process dies. It needs the backstop to be a mechanism.
- O3 per-leaf cap. Apparent size is meaningless on btrfs (17.5 GiB apparent, 49.5 MiB real), so a cap needs btrfs-aware accounting, and a cap that fires fails a green check for disk reasons. Removing the inflow needs no threshold.
- O4 keep until the worktree goes (migration 2a alone). A leaf lives for days; each selftest run adds up to five tree copies; the operator read 21 GB and opened a chart. Removal at the end bounds nothing in between.
- O5 a sweep of `<worktree>/.temp` at check start. Collides with a peer seat's run in the same worktree (both review seats run checks in one worktree) and with operator proof roots when the same rule reaches the root.

## Evidence
- T2 `btrfs filesystem du -s` 2026-10-10: size-fit-WrKgUn 2.42 GiB total, 0 B exclusive, 1.02 GiB shared; selected-check/.temp 17.54 GiB total, 49.5 MiB exclusive; root .temp/proof-34b 7.06 GiB total, 6.54 GiB exclusive. `df /tmp`: tmpfs 62 G, 8.6 G used. `du -sh .claude` 1.1 G, dev-build-astro 907 M.
- T3 size-fit-copy.ts:18-29: mkdtemp under `repoRoot/.temp/size-fit-`, cpSync of `.claude`, git init, cleanup returned as a closure. Callers call it in afterAll only.
- T3 batch-size-fit.test.ts:38,:224,:575-576 and schema-spine.test.ts:66,:304: fixed subdir, rmSync at module start and afterAll.
- T3 spec-sandbox-preload.ts:6: every hooks test run gets a mkdtemp under os.tmpdir(); next.ts:413 sets TMPDIR per seat; next.ts:400 and :731-735 delete it; config.ts:236-246 leafTemp root on /tmp.
- T3 .gitignore: `.temp/` ignored; package.json `clean:scratch` deletes the whole root `.temp` (operator only).
- T3 path-security.ts:98-108: skill outputs must target `/.spec/` or `/.temp/`. Applies inside whichever root the hook runs in; a copied tree has its own `.temp`, so moving the copy does not touch this rule.
- T2 selected-check report.md:26,:33: size-fit ×3 red as load flake on leaf runs at the times the leftover copies carry.

## Pitfalls
- P1 Scratch on tmpfs makes every tree copy real memory. Removed by: scratch root on the home filesystem (pick, second half). Until then, the pick still bounds the stock, it just costs RAM per run.
- P2 Two seats run the same check in one worktree and share fixed-path scratch (`.temp/batch-size-fit-test`, `.temp/schema-spine-test`), one deleting the other's tree. Removed by: per-run mkdtemp under TMPDIR, since each seat has its own TMPDIR only if dispatch gives one per slot; today scratch is per leaf (next.ts:370, keyed by slug), so the mkdtemp suffix does the separation.
- P3 Runs at the root (operator, hand runs) have no TMPDIR and land in /tmp. Acceptable: tmpfs is cleared at boot, and nothing in a worktree reads it.
- P4 `clean:scratch` deletes operator proof roots together with test scratch. Removed by: after the move, root `.temp` holds only operator proof roots and skill outputs, and the question of who owns `proof-34b` goes to Q-b.
- P5 Apparent size misleads again. Removed by: reports that cite disk use for a checkout record `btrfs filesystem du` exclusive bytes, not `du`.
- P6 A new test reintroduces `repoRoot/.temp` scratch. Removed by: a selftest sensor that fails when the running worktree's `.temp` gained entries during the run (`git status --ignored` before and after, ignoring node_modules). One test, no runtime guard.

## Questions the fork does not ask
- Q-a Does the scratch-root move (config.ts:240 default plus `AKROGON_LEAF_TEMP_ROOT` semantics) belong to this fork, base-rerun, or migration? It serves all three; it needs one owner and one done-criterion.
- Q-b Who owns root `.temp/proof-34b` (6.54 GiB real) and the other 32 root `.temp` entries dated August to October? They are operator proof roots and recorded-session anchors, outside leaf isolation, and nothing deletes them.
- Q-c Should TMPDIR be per slot rather than per leaf (next.ts:370), so a seat's leftovers never mix with its peer's in one scratch? Cheap: add the slot to the leafTemp key.
