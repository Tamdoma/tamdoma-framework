# Backlog-and-leaves Q2: blind notes B

2026-11-14. Live HEAD observed: `10d79e7a75`. Independent position using the settled scope and check-shape Taken. No tracked files edited or commits made.

## Pick, reason and cost

**D1: two leaves, fixes then switch.** The first delivers a green, permanent compiler program without changing the blocking command. The second replaces the fixed list after that program passes. This separates repairs to production contracts from the small change to what blocks. Cost: two reviews and a short interval before the wider check is wired. Land the switch promptly and rerun its proofs on the actual merged base. These leaves add no permanent coordination machinery.

**L1: skills-typecheck-fixes.** Own:

- `tsconfig.skills.json`, exactly as check-shape Taken specifies, including its existing shared include. It remains unwired from package scripts in this leaf.
- `@types/babel__traverse` in devDependencies and the project lockfile. Run the actual program after installation and fix any resulting declaration-shape errors, not just today's missing-declaration diagnostic.
- The real errors in the 19 measured files, including imported `integrations/_internal/registry.ts`. Import reach, rather than directory ownership alone, makes those three registry errors part of this repair.
- Existing regression tests for behavior affected by those fixes. No per-file exclusions, suppressions, empty declarations, casts merely to silence errors, new fallback behavior or relaxed compiler settings.

Measured ownership, with paths relative to `.claude/skills/` except G10:

| Group | Files | Errors |
| --- | --- | ---: |
| G1 | `_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`; `_shared/scripts/{batch-lane,check-site-design,inject-context,inject-schema-facts}.ts` | 24 |
| G2 | `arch-plan-satellite-network/scripts/network-plan.ts` | 3 |
| G3 | `dev-build-astro/scripts/{extract-template-family,verify-variant-parity}.ts` | 3 |
| G4 | `dev-build-emdash/scripts/{add-offer,write-profile}.ts` | 4 |
| G5 | `dev-cf-workers-setup/scripts/setup-core.ts`; `scripts/libraries/cf-setup.ts` in that skill | 31 |
| G6 | `test-audit-backlink-portfolio/scripts/{record-prior-list,record-prior-upload}.ts` | 2 |
| G7 | `test-audit-journey-strategy/scripts/score-diffusion-curve.ts` | 1 |
| G8 | `write-satellite-content/scripts/{dilutor-opener,predeploy-dilutor-swap}.ts` | 4 |
| G9 | `write-satellite-publish-cadence/scripts/regenerate-fixture.ts` | 1 |
| G10 | `integrations/_internal/registry.ts` | 3 |

L1 done-criteria should require the final `npx --no-install tsc --noEmit -p tsconfig.skills.json` to pass after the dependency install. The program must still include both original intake examples and all production roots retained by Taken. Compiler membership is inspected from the program, not maintained as another list. Tests must prove the changed contracts and refusal behavior where a repair affects execution. A type-only correction can use the compiler as its proof. A runtime bug repair needs the existing owning test to fail before and pass after. Keep this distinction in the design instead of demanding new tests for every diagnostic.

Examples of existing useful checks are `test:cf-workers-setup`, `test:homepage-design`, `test:satellite-network-plan`, `test:extract-template-family`, `test:variant-parity`, `test:emdash-offer-join`, `test:emdash-conversion`, `test:journey-diffusion`, and `test:integrations`, plus the existing dilutor tests. Select tests by the actual repaired behavior. No live deployment or model run is justified by this compiler task. The normal destination checks still apply.

**L2: skills-typecheck-switch**, `blocked-by: [skills-typecheck-fixes]`. That is a real dependency: L2 consumes the green program and its repairs. Own:

- Set `skills:typecheck` to `tsc --noEmit -p tsconfig.skills.json`, deleting the 131-root list.
- Delete `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc`, and `ahrefs:typecheck`. Delete `tsconfig.ahrefs.json`.
- Remove the Workers checker from `framework:verify:rest-d`. Change `test:redirect-continuity` to invoke its existing fixture check without the removed tsc member. Preserve runtime tests and the existing public redirect test command.
- Retire the active entry at `learnings/LESSONS.md:291` and the obsolete instructions in `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`. I recommend deleting that named history file with its active entry once the replacement is proven. Leave the lesson active through L1, because its described defect still exists then.

L2 done-criteria: the new command passes, and a temporary new standalone skill script containing an unmistakable assignment type error makes that same command fail with that file's diagnostic. Removal restores success. Use the existing compiler and disposable file setup, not a new runner or a permanent mirrored list. Inspect roots/program membership against the approved category rule, accounting for import-reached helpers. Verify all eight redirect roots and the eight retained Workers roots are reached. Record the already-settled loss of 41 test/fixture roots, rather than promising 20/20 merge-only coverage. Prove the surviving redirect fixture command still runs, the affected script chains resolve, and normal destination verification passes. The retirement criterion names both lesson paths and requires removal of the old append-to-list instruction.

## Rejected options

**O1: one leaf.** It can satisfy the decision by fixing before switching inside one branch, and has less lifecycle overhead. I still prefer two because the production repairs span 19 files and several execution contracts. L1's green standalone config is a useful independently reviewable result, and L2's small blocker change can then be assessed directly.

**O2: cluster fix leaves plus a switch leaf.** There are recognizable areas, but no measured producer/consumer dependency between repair clusters requiring separate leaves. Splitting by directories adds reviews, repeated compiler proofs and shared configuration/dependency ownership. Internal implementation units can remain in L1. If a repair discovers a genuinely different product decision, resolve that specific decision rather than pre-splitting every cluster.

**O3: switch first or leave temporary exclusions.** Foreclosed by Q1 and check-shape Taken. It either breaks the gate or retains an incomplete checker, and imported failing files defeat exclusion-list parking.

## Evidence

**E1 — operator**, 2026-11-14T08:38:23Z, `forks/backlog-and-leaves.md` Findings Q1 answer: real errors are fixed before the switch with no exclusion list. Scope and check-shape Taken define the exact production program and approved retirements. The old leaf-count wording still mentions an open deployed-dilutor-swap, which is no longer current.

**E2 — better-than-training**, local measurement 2026-11-14 on HEAD `10d79e7a75`, repository TypeScript 5.9.3. A scratch config outside the repo extended the absolute tsconfig.skills.json, overrode precisely the Taken flags, used absolute include/exclude paths and `typeRoots: [<repo>/node_modules/@types]`. Command: `npx --no-install tsc --noEmit --pretty false -p /tmp/skills-leaves-B-x3wv9r_h/tsconfig.json`. Compiler exit 2 in 5.01 seconds: 76 errors in 19 files, including one TS7016 for the not-yet-installed Babel declarations. G1–G10 are the measured file ownership. This does not prove how many errors remain after installing those declarations.

**E3 — better-than-training**, `akrogon status` and `issues/open/` inspected 2026-11-14. The only active implementation leaf shown was `website-url-blocks/emdash-routes`; its design Owned surfaces includes `dev-build-emdash/scripts/write-profile.ts`, one failing file. `issues/closed/live-dilutor-repair/deployed-dilutor-swap/state.yaml` says `phase: merged`. Its files still have four type errors. Closure of that leaf does not fix them or remove them from L1 ownership.

**E4 — better-than-training**, `package.json` parsed 2026-11-14. The only script-chain references to the deleted check names are `test:redirect-continuity` naming `test:redirect-continuity:tsc`, and `framework:verify:rest-d` naming `test:migrate-deploy-workers:typecheck`. No chain names ahrefs:typecheck. The surviving redirect fixture command is `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`. framework:verify:cheap already invokes skills:typecheck, and framework:verify invokes cheap and core.

**E5 — better-than-training**, 2026-11-14: active lesson `learnings/LESSONS.md:291` and its named history file still describe the fixed-list failure. The history Learning section explicitly instructs adding new files to the list or recording direct tsc runs. That advice becomes obsolete only when L2 lands. Standing-design's installed `### Standing design lines` requires the cheapest sufficient criterion proof and forbids building machinery for a leaf's own proof. Existing tsc and fixture/test commands suffice here.

## Pitfalls and what removes them

**R1: treating a stale collision as a dependency.** Do not add blocked-by for deployed-dilutor-swap, which is merged. The active EmDash leaf shares a file but no required output has been demonstrated. Coordinate edits and rebase, then rerun compilation and conversion/consent tests. Add a real dependency only if the fix actually consumes its new contract. B's inspected errors are in `extractConsentBanner` and the consent snapshot inside write-profile, rather than proof that route conversion must land first.

**R2: existing green checks miss the repairs.** Until L2, today's fixed list still misses much of G1–G10. L1 explicitly runs the new permanent config and its owning runtime tests. Normal cheap alone cannot prove L1.

**R3: errors arrive between leaves.** L2 reruns the exact program on its merged base and does not switch while it is red. Keep the two landings close. No watcher, completeness list or new blocking check is needed.

**R4: typing hides a behavior change.** Inspect caller and schema contracts before adding a refusal, cast or default. Preserve valid inputs and existing failure behavior. A repair that changes execution needs a focused regression proof in its existing owning suite.

**R5: retiring script definitions leaves broken callers or deletes runtime coverage.** L2 owns both E4 caller chains, preserves the fixture command, and runs it. Keep test exclusion and retired checker semantics exactly as Taken recorded.

**R6: main-checkout install artifact invalidates a full-gate claim.** Map M6 already shows the self-symlink breaks unrelated hooks compilation here. My measurement proves the future skills program reaches its errors, not that full verify passes. Final leaf evidence comes from its actual worktree/install. Do not repair unrelated main node_modules as part of this chart.

## Additional question

No new operator scope decision is needed to choose two leaves. Before handoff, inspect the proposed fixes closely enough to name any actual runtime contract change and its regression proof. Today's diagnostic counts alone cannot establish behavior preservation.

## Measurement cleanup and limits

No tracked files were changed. No credentials, .env files, paid calls or outside mutations were used. Babel declarations were not installed and no passing destination gate is claimed. The scratch config, log, summary, helper script and measurement terminal are removed before reporting done. Only this note is retained.
