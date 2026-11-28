# Implementation: render-evidence-contract

## Branch refresh

- Opening refresh: base `b401e29b9cf2047d08a72f58592f724d86ac102c` → `c9ba63d77ceab1edaef1d574643f307ce76a16bc`, head `b8694211be59a9535c447d911b3d1303dc595128` → `44e02e48c9e52e5bdb58a677ff1cfe7fc3971237`. Fetch and rebase succeeded with no conflict. Planning tests were replayed unchanged.

- Closing refresh after the last product edit: `git fetch origin && git rebase origin/main` reported up to date. Reviewed base `c9ba63d77ceab1edaef1d574643f307ce76a16bc`, head `5352006596f8e6b1e42ff1329c8e55c97fded56b`. Clean worktree, no worker worktrees left.

## Changes and worker receipts

- U1 / C1: `8cbacdfa26` adds schema descriptions and non-writer annotations in `page-evidence.schema.json`, a renderer in `evidence-draft-contract.ts` and a page-only gate in `context-build.ts`. No validation or schema version changes. Worker `0437962c28`: `check impl-u1-context: 0 implementation/check-impl-u1-context-1795641262314-1011831.log` (25 pass). After pick, the same file was green: `check impl-pick-u1: 0 implementation/check-impl-pick-u1-1795641330385-1055217.log`.
- U2 / C3: `1d3d70174e` adds the read-only `hash-final-body` submode in `assemble-page.ts`. It shares brief validation, effective body link preparation, swap selection and final body normalization with assembly. Worker `f2096e0fc2`: `check impl-u2-assembly: 0 implementation/check-impl-u2-assembly-1795641206947-982867.log` (133 pass). After pick, the same file was green: `check impl-pick-u2: 0 implementation/check-impl-pick-u2-1795641332460-1055494.log`.
- U3 / C2: `4de58c099d` replaces field-list copies and both inline hashes in the batch `SKILL.md`, `kit/quickref.md` and `subroutines/shared/repair-page-procedure.md`, keeping the page repair flow and exact route rule. Worker `8eda6d7a7`: `check impl-u3-docs: 0 implementation/check-impl-u3-docs-1795641528188-1157295.log` (21 pass). After pick, the same three doc/context files were green: `check impl-pick-u3: 0 implementation/check-impl-pick-u3-1795641584309-1277977.log`.
- C1 integration correction: on `4de58c099d` the parent verify context's shared quickref was carrying the literal page-only section title in prose, although there was no injected block. The locked context proof caught it: `check render-evidence-context: 1 implementation/check-render-evidence-context-1795641592684-1308060.log`. `5352006596` uses an unambiguous prose reference there. The batch writer and page repair docs still point to the actual section. No test was edited after planning.

## Final proof

All results below are on `5352006596f8e6b1e42ff1329c8e55c97fded56b`. The `check` labels prefix the commands as `akrogon run-check --name <label> --`.

- C1: `bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`. Real slot renders report 25 pass, 0 fail (0.20 s). `check render-evidence-context: 0 implementation/check-render-evidence-context-1795641617188-1352989.log`.
- C2: A read all three docs and their diff against `origin/main`. No inline hash recipes or hand-copied draft field shapes. Only batch Work prints the hash command; the repair procedure and quickref point to the common workflow. Independent B read pending by design. Existing neighboring docs/context proof: `bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts ./.claude/skills/write-satellite-content/test/finding-records.test.ts ./.claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts`. 26 pass, 0 fail (8.36 s). `check render-evidence-doc-neighbors: 0 implementation/check-render-evidence-doc-neighbors-1795641625357-1352991.log`.
- C3: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`. Assembly accepted the CLI hash for a draft with a rephrased anchor, a draft refusal and an already-linked swap repair. 133 pass, 0 fail (4.89 s). `check render-evidence-hash: 0 implementation/check-render-evidence-hash-1795641621880-1353008.log`.
- C4: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/batch-size-fit.test.ts`. The existing real satellite pool and untouched fit fixtures pass, 23 pass, 0 fail (8.31 s). `check render-evidence-fit: 0 implementation/check-render-evidence-fit-1795641625282-1352992.log`.
- Configured checks: `akrogon verify` returned green on the final commit in 60.29 s. `verify setup: 0 implementation/check-setup-1795641632918-1376480.log`; `verify cheap: 0 implementation/check-cheap-1795641686749-1376480.log`. No merge checks run by A.

## Limits

The hash submode is not a whole-page validator. Read-only behavior and direct body reads were inspected in code. CRLF and briefs without a body-position client link were not separately exercised through the new submode. The fit proof covers the existing fixtures, not arbitrarily larger inputs. No credentials, live writers or external verification calls. No remaining A criterion failure.

## 2026-11-25 check.fix: revalidate after merge rejection

- Prior B-reviewed base/head: `c9ba63d77ceab1edaef1d574643f307ce76a16bc` / `9d5cc8d6ad8b451265974aa381d0b1b6be5612a9` (initial reviewed head was `5352006596f8e6b1e42ff1329c8e55c97fded56b`). Latest B handoff before this refresh: `8b090776f7ebe12aaaf469a63f3f8a5b80143250` / `d13de8554401078dd679f97ae1235994d3cb133c`.
- Rejected merge: run `28e78e88-2e84-44ad-aaba-99858fabd019`, attempt `8d43adfe-3a2e-4806-b251-3beca721c2a8`, base `8b090776f7ebe12aaaf469a63f3f8a5b80143250`, top `ccf8809f0ab8bca609fa3b621f98da1297c39132`. `bun run framework:verify` exited 1, `implementation/check-verify-1795643127544-3036827.log`. It recorded two satellite sentinel-instruction failures, EmDash deadline cleanup finding PID `3440784`, and the Cloudflare reconciliation case hitting the 5 s timeout. B recorded the F3 red reproduction on rejected top and the subsequent doc repair in `review-B.md` (`check repair-b-merge-satellite-before: 1 implementation/check-repair-b-merge-satellite-before-1795643198250-288476.log`).
- `git fetch origin && git rebase origin/main` moved base `8b090776f7ebe12aaaf469a63f3f8a5b80143250` → `281bc01bfa6e878c0133d88e79576d80f7d29018` and head `d13de8554401078dd679f97ae1235994d3cb133c` → `51a050b08f334ed85a8b1b507239b0d5284f4aad`. All eight patches replayed unchanged according to `git range-diff`. The closing fetch/rebase was already up to date. F3 remains fixed by the replay of B's doc commit (`51a050b08f`). F4 is fixed on main by `281bc01bfa` waiting for live process-group members before removing the EmDash config and returning. F5 remains an inconsistent offline timeout, not a leaf defect. No additional file or test changes were needed and no merge suite was run here.

All commands below ran on handed-off base `281bc01bfa6e878c0133d88e79576d80f7d29018` and head `51a050b08f334ed85a8b1b507239b0d5284f4aad`. Each targeted command ran via `akrogon run-check --name <label> --` after the configured setup.

| Proof | Command | Result |
|---|---|---|
| F3 merge rerun | `bun test --isolate ./.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` | 34 pass. `check fix-a-merge-satellite: 0 implementation/check-fix-a-merge-satellite-1795647735943-1675809.log` |
| F4 merge rerun | `bun test --isolate -t 'startLocalEmDash rejects at its deadline and leaves no child on the port' ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` | 1 pass, 5.44 s. `check fix-a-merge-emdash: 0 implementation/check-fix-a-merge-emdash-1795647741226-1675808.log` |
| F5 merge rerun | `bun test --isolate -t 'unchanged inputs on a fully recorded live site take the normal finish with no reset' ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | 1 pass, 0.49 s. `check fix-a-merge-cf-pages: 0 implementation/check-fix-a-merge-cf-pages-1795647736272-1675813.log` |
| F1 private copies | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` | 95 pass. `check fix-a-private-context: 0 implementation/check-fix-a-private-context-1795647757109-1680722.log` |
| C1 render | `bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` | 25 pass. `check render-evidence-context: 0 implementation/check-render-evidence-context-1795647735888-1675816.log` |
| C3 hash | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | 133 pass. `check render-evidence-hash: 0 implementation/check-render-evidence-hash-1795647737871-1675812.log` |
| C4 fit | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/batch-size-fit.test.ts` | 23 pass. `check render-evidence-fit: 0 implementation/check-render-evidence-fit-1795647739849-1675817.log` |

C2: Read the three final docs and diff against current main. The single hash submode and assembly instructions remain in batch Work, the other docs refer to it, copy reviewers have the direct schema reference, and there are no copied shapes or inline hashes. `akrogon verify` passed in 24.98 s: `verify setup: 0 implementation/check-setup-1795647749031-1680966.log`; `verify cheap: 0 implementation/check-cheap-1795647771102-1680966.log`. Worktree clean, `git diff --check` passed. Full-suite behavior under merge load remains for the land run; no current leaf proof is red.
