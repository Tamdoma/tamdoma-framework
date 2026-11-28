# Implementation: refuse-unlandable-facts

## Refreshes

- Before wave 1, fetched and rebased onto origin/main. Base moved from `c9ba63d77ceab1edaef1d574643f307ce76a16bc` to `8b090776f7ebe12aaaf469a63f3f8a5b80143250`. The test-only head moved from `a56c03f1b50c2358cf70ea80fbbf10ca6fe39434` to `e1b2c6171721f481ccb5a77bd5f87e34e4898feb` without a conflict.
- After wave 2, fetched and rebased again. Base moved from `8b090776f7ebe12aaaf469a63f3f8a5b80143250` to `044c006479ff482638660a8b9fe87cd0c6edb4ff`. The implementation head moved from `4bbff3f787` to `71dfb541185c37a5c43d9f99fc7d5b8a59338db1` without a conflict. No worker worktree remains.

## Wave 1

- U1: `content-weaver-contract.ts` owns the common site allowlist from the old two branches. `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts` call it with their existing inputs. `prepare-briefs.ts` also exposes a read-only projection of the sitemap and live update fields using the existing idea resolver. `page-brief.ts` shares its page allowlist projection with the upcoming gate. The assembler and verify's page check are unchanged.
  - Worker commit `279bcca4f4781f37df2858a873001eabbcda4571`: `check required-facts-u1: 0 implementation/check-required-facts-u1-1795644003709-1502388.log`. 8 targeted existing cases passed.
  - Lane commit `8bf42f2555`: repeated the same 8 cases via `check required-facts-pick-u1: 0 implementation/check-required-facts-pick-u1-1795644070942-1695257.log`.
- U2: `prep.md` explains that every planned page must be able to carry the names in a required fact and that only the operator updates `geography.service_area` for real regions. It retains the stock wording restriction and required scope facts. Worker commit `1bc32cb2ff2996ec7f698ced755e4edb3ff4438f` inspected the edit and passed diff-check. Lane commit `c1a0516e82` passed the existing instruction suite (32 cases): `check required-facts-pick-u2: 0 implementation/check-required-facts-pick-u2-1795644072622-1697022.log`.

## Wave 2

- U3 returned a D1 mismatch before editing. The planned repeat-scan loop could stall: after masking `Tucson`, `North Tucson Fulton` becomes `North   Fulton`; adding that residual to the pre-normalization allowlist leaves the same residual on the next call. A reproduced it on `c1a0516e82`: `check required-facts-scan-mismatch: 1 implementation/check-required-facts-scan-mismatch-1795644255878-1784365.log`. A revised the brief in place for U3 to enumerate matches after normalizing once, while preserving the existing scanner's first-result API, regex and heading behavior. See the implementation note in `plan.md`. This does not change the refusal rule or the criterion proof commands.
- `check-editorial-direction.ts` now refuses each site/fact/noun that any planned page cannot carry. It reads the same name sources as prep and uses the page projection without writing briefs or batches. `content-weaver-contract.ts` now exposes the shared scan's iterator alongside the existing first-match API. Worker commit `b32c72ba5c8f8a6c2253db29efcebc0d775ba72d` passed 89 gate and noun-contract cases: `check required-facts-u3: 0 implementation/check-required-facts-u3-1795644743916-2804732.log`. The lane cherry-pick `4bbff3f787` passed the same cases: `check required-facts-pick-u3: 0 implementation/check-required-facts-pick-u3-1795644823708-2951289.log`. The planning tests were not edited.

## Criterion proofs

Head `71dfb541185c37a5c43d9f99fc7d5b8a59338db1` on base `044c006479ff482638660a8b9fe87cd0c6edb4ff`. Bun proofs run after the configured frozen install under the install lock.

- C1–C2: `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-gate.test.ts`. `check required-facts-final-gate: 0 implementation/check-required-facts-final-gate-1795644848965-2970072.log`; 11 passed in 4.75s. The real subprocess rejected the partial, pending-article and nowhere-sourced facts with the expected site/index/noun, did not create briefs or assignments, and accepted the cleared and fully sourced cases. The pre-fix refusal cases returned 0 in planning (`plan.md` C1).
- C3: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts`. `check required-facts-final-consumers: 0 implementation/check-required-facts-final-consumers-1795644856291-2972023.log`; 283 passed in 7.17s. Diff inspection found all three callers import the same builder and preserve both branches and ordering, with no local ternaries. The baseline fixture still emits byte-identical briefs.
- C4: `git --no-pager diff 044c006479 -- .claude/skills/write-satellite-content/subroutines/phases/prep.md`. The change names every planned page, puts real service-area config edits with the operator, and retains the rule against stock wording. A inspected the text on the final head; B's review is pending.
- Supplemental D1 probe: direct `bun -e` invocation of the shared scanner returned the same first result and both missing runs after masking, plus both overlapping-name examples. `check required-facts-scan-progress-corrected: 0 implementation/check-required-facts-scan-progress-corrected-1795644890748-2987276.log`. The first ad hoc probe (`check required-facts-scan-progress: 1 implementation/check-required-facts-scan-progress-1795644856450-2973951.log`) used a capitalized sentence opener, which the unchanged matcher correctly included in the run. Lowercased the opener to isolate the intended probe, with no source, test or criterion-proof change.

Known limits: the existing detector does not recognize single-token nouns. This leaf neither verifies that finished pages print the facts nor checks how the prep agent rephrases them. No live or paid runs or merge checks were used. No unverified mechanical criterion.

`akrogon verify` on `71dfb541185c37a5c43d9f99fc7d5b8a59338db1`: green. Setup completed in about 2 seconds (`verify setup: 0 implementation/check-setup-1795644893286-2987630.log`); required checks completed in about 28 seconds (`verify cheap: 0 implementation/check-cheap-1795644921050-2987630.log`). Diff-check passed and the worktree was clean.

## Check.fix: F1

Prior reviewed base `044c006479ff482638660a8b9fe87cd0c6edb4ff`, head `71dfb541185c37a5c43d9f99fc7d5b8a59338db1`. Opening fetch/rebase left both unchanged.

The recorder's prep-then-gate sequence could publish briefs and batches for the same North Fulton fact the gate refused. Added one regression on the real prep entry point through the existing in-process runner: expect the shared refusal and no briefs, assignments or handoffs. No existing expectations changed. Before the fix, `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-gate.test.ts -t 'prep refuses an unlandable fact before publishing writer inputs'` returned writer code 0 instead of 1 and printed a round-1 handoff path. `check required-facts-writer-before: 1 implementation/check-required-facts-writer-before-1795645299103-3138199.log`. Test-only commit `ab01f5414a730f63970f5b222643bbc7952421f4`.

- `page-brief.ts` now owns the shared scan and diagnostic. `check-editorial-direction.ts` uses it with its existing read-only loaders. `prepare-briefs.ts` feeds it the already-loaded prep inputs and resolved page fields, then returns 1 before its first write, ledger change, prune or batch command if the plan contains a refusal. Both callers check the whole sitemap plus live pending pages and exclude dilutor-choice briefs. Forecast remains read-only with its existing output. `prep.md` describes the writer refusal without removing the preflight or operator guidance. Other direction checks remain on the gate.
- Worker `fda20fb102aebdfb1a4f70512f1026c721d36adb`: 107 targeted cases passed. `check required-facts-writer-u4: 0 implementation/check-required-facts-writer-u4-1795645462021-3195028.log`. Cherry-pick `9b4c19948a55695ca0e46e9f5c125bfbcf7c400b`: reran the same focused command that failed before the fix; the writer regression passed with seven assertions. `check required-facts-writer-pick: 0 implementation/check-required-facts-writer-pick-1795645515508-3235107.log`. Removed the clean worker worktree.
- Final fetch/rebase left the handed-off base `044c006479ff482638660a8b9fe87cd0c6edb4ff` and head `9b4c19948a55695ca0e46e9f5c125bfbcf7c400b` unchanged. Diff-check passed. No action needs credentials or a live run.

Final proof on the handed-off head:

- C1–C2/F1: `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-gate.test.ts`. 12 passed, including writer refusal with no briefs, assignments or handoffs. `check required-facts-writer-final-gate: 0 implementation/check-required-facts-writer-final-gate-1795645528689-3237612.log`.
- C3: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts`. 283 passed, including the byte baselines and forecast. `check required-facts-writer-final-consumers: 0 implementation/check-required-facts-writer-final-consumers-1795645534514-3238365.log`.
- C4: Read prep.md against the repair: the preflight still requires universal page coverage and assigns config changes to the operator. The writer now independently enforces the rule before output. `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`: 32 passed. `check required-facts-writer-final-instructions: 0 implementation/check-required-facts-writer-final-instructions-1795645534719-3239112.log`.

No unverified mechanical criterion. The detector's single-token limit and the exclusion of verification-time fact presence are unchanged.

`akrogon verify` on the handed-off head is green (run `d11ba256-cc93-40b4-8946-b15fedb855aa`, exit 0): setup about 2 seconds (`implementation/check-setup-1795645536551-3239265.log`), required checks about 27 seconds (`implementation/check-cheap-1795645563358-3239265.log`). No merge checks ran.
