# backlog-and-leaves Q2 merged (A, B, C, D), 2026-11-14, HEAD 10d79e7a75

Sources: leaves-A.md, leaves-B.md, leaves-C.md, leaves-D.md.

## Evidence

- E1 Under check-shape's Taken config: 76 errors in 19 files; 75 real plus 1 TS7016 for `@babel/traverse` (A,B,C,D). setup-core.ts 30, batch-lane.ts 11, inject-context.ts 7, inject-schema-facts.ts 4, network-plan.ts 3, predeploy-dilutor-swap.ts 3, write-profile.ts 3, `integrations/_internal/registry.ts` 3 (by import), extract-template-family.ts 2, ten files at 1 (A,B,C,D).
- E2 None of the 19 failing files is in today's 131-file list, so no wired check proves any fix today (C).
- E3 `deployed-dilutor-swap` merged 2026-11-14T01:17:37Z and is closed; its two dilutor scripts still fail (4 errors) (A,B,C,D). The fork's "after deployed-dilutor-swap settles" sentence is stale (D).
- E4 One open leaf, `website-url-blocks/emdash-routes` (implement): its worktree edits `dev-build-emdash/scripts/write-profile.ts` at lines 60 and 419 to 534; the 3 errors are at 142, 143, 171 (B,C,D). It changes no `package.json` or `tsconfig*.json` (D).
- E5 Chains: `test:migrate-deploy-workers:typecheck` only in `framework:verify:rest-d`; `test:redirect-continuity:tsc` only in `test:redirect-continuity` (its fixtures half stays); `ahrefs:typecheck` in none (A,B,C,D).
- E6 `tsconfig.skills.json` is run by no script today (map M7), so rewriting it changes nothing that blocks (B,C,D).
- E7 Imports among failing files: only setup-core to cf-setup and predeploy-dilutor-swap to dilutor-opener (C). 16 of 19 failing files are named by existing tests; zero for verify-variant-parity.ts, cf-setup.ts, verify-secret-env-index-shared.ts (D).
- E8 The list line changed in 10 commits since 2026-11-01 (D).
- E9 `@types/babel__traverse` 7.28.0 is on the npm registry; installed `@babel/traverse` is 7.29.0 (A).

## Options

- One leaf: fixes, config, wiring, deletions, lesson (A). Reason: no window between fixes and switch, no blocked-by. Against: one disputed fix stalls the block change; a revert of the switch reverts 75 fixes; the hotspot list line stays inside a long-lived leaf (B,C,D).
- Two leaves, L1 fixes + config unwired + devDependency, L2 switch blocked-by L1 (B,D). Reason: L1 gets a real proof (`tsc --noEmit -p tsconfig.skills.json` exits 0) without changing what blocks (E6); L2 is about ten lines, the only block change, revertible alone; the dependency is real (L2 is red until L1 is on main). L1's fixes run as units of one wave (D: U1 cf-setup, U2 `_shared`, U3 the rest). Cost: one more lifecycle and a window, which L2 owns.
- Six leaves: L1 config unwired + devDependency, four parallel fix leaves blocked-by L1, L6 wiring blocked-by all four (C). Reason: one landed config gives identical proofs; disjoint file sets. Against: triples plan, check and merge runs for 75 errors whose clusters share no dependency, so they are units, not leaves (B,D); L1 lands a config reporting 75 errors (C names it).
- Lesson retirement in the switch leaf, not earlier: the lesson's instruction stays true until the list goes (A,B,C,D).
- No blocked-by on emdash-routes: different regions of write-profile.ts, whoever merges second rebases (B,C,D).

## Pitfalls and removal

- Casting to green: fix at the source, casts only at parsed outside shapes, no silent fallback; an undefined that cannot happen throws with context, one that can keeps today's behavior (A,B,C,D). D adds a diff grep for `any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`.
- The three untested failing files: the checker reads their diffs line by line (D).
- batch-lane.ts and inject-context.ts run on every dispatch: covered by 27 and 23 test files in `framework:verify` (D).
- Window between L1 and L2: L2 owns errors present at its base; a large straggler set becomes a new fix leaf, not casts (B,C,D).
- `@types/babel__traverse` shape: the owning leaf runs the config after install and fixes the importer (A,B,C,D).
- Planted-error proof file not committed (D).
- `test:redirect-continuity` keeps its fixtures half, proven by running it (B,C,D).

## Open questions raised

- Strike the stale deployed-dilutor-swap sentence from the fork (D).
- `integrations/_internal/registry.ts` is owned by the fixes leaf because the switch cannot pass without it (B,C,D).
- Should the exclude rule be stated for authors in `.claude/skills/AREA.md` (C)?
- A consumer that updates files before running `bun install` lacks the new devDependency (C); A: same exposure as any devDependency the framework adds, factory update runs `bun install --lockfile-only` only.
- HEAD moved since the map (c511720e62 to 10d79e7a75); the fixes leaf's tsc-exits-0 criterion recounts at its base (B,C).

## Where slots differ

- Leaf count: one (A) vs two (B,D) vs six (C).
