# Implementation report: emdash-content-fixes

Base: `27827b928e2781cbdd8afd4a8c354464123a72a9`
Head: `f0d5023ad6cfd22ebf9fb978dc67c34f1c929275` (7 commits, lane clean)
Mode: delegated, 5 units in 3 waves + 1 remainder round (1R mismatch, 1R2 landed).

## Changed files and reasons

Unit 1 + remainder 1R2 (library, helper, C1 test):
- `.claude/skills/dev-build-emdash/scripts/content-update.ts` (new, 937 lines): plan/apply/publish/prove/menu/setting/media/seo-overrides, requestLog recorder, token via resolveSecret, redacted coded errors.
- `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts` (new): shared setup (copyFixture, write-profile, build-seed, fill-local, startLocalEmDash, dev-bypass) plus optional seedPatch hook.
- `.claude/skills/dev-build-emdash/test/content-update.test.ts` (new, 14 tests): C1 proof, real REST only.

Unit 2 (CLIs, verifier, flow + proof tests):
- `.claude/skills/dev-build-emdash/scripts/run-content-fix-plan.ts` (new): thin plan CLI per IN2 contract.
- `.claude/skills/dev-build-emdash/scripts/run-content-fix-apply.ts` (new): thin apply CLI, carries plan-time returns without apply calls.
- `.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts` (new): single receipt rule, `--self-test`, `verifyContentFixReceipt` export.
- `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` (new): CLI end-to-end plus second-apply conflict.
- `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` (new): stub-server proof cases.

Unit 3 (lock test):
- `.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` (new, 2 tests): real Editor invite + lock hold, both kinds return locked; 5xx error shape.

Unit 4 (spine stage 3):
- `.claude/skills/dev-build-emdash/scripts/spine.ts`: stage 3 content-fixes, in-process, sequential plan-apply per item.
- `.claude/skills/dev-build-emdash/test/spine.test.ts`: full-run asserts 3 stages + evidence; broken-seed test untouched.

Unit 5 + A catalog fix (routes, docs, package):
- `.claude/skills/dev-build-emdash/SKILL.md`: content-fix-plan/apply routes, subroutine catalog rows, post-import invariant names the branch.
- `.claude/skills/dev-build-emdash/subroutines/targeted/content-fix-plan.md`, `content-fix-apply.md` (new): route docs.
- `.claude/skills/dev-build-emdash/subroutines/targeted/apply-change.md`: halt replaced with EmDash branch.
- `.claude/skills/dev-build-emdash/kit/quickref.md`: new scripts + codes, halt dropped.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `test-verify/.../remediation-coverage.md`, `dev-build-astro/.../apply-change.md`, `missing-fields.md`, `apply-site-annotations.md`, `write-content/.../apply-change.md`: additive EmDash-branch paragraphs.
- `package.json`: `test:emdash-content-fixes` script (4 files + receipt self-test, `./` prefixes).
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`: one stale halt comment updated (comment only).

## Done-criteria to evidence

- C1: `content-update.test.ts`, 14 pass (plan records, plan-time pending_draft genuine via revisions-enabled PUT, apply/publish/compare flow, SEO one-PUT no-publish, stale-rev conflict with no further requests, no overrideLock, owner:code untouched, menu/setting old-value gate, media alt round-trip, seo overrides list).
- C2: `content-update-lock.test.ts`, 2 pass (real Editor invite/accept/register/complete over REST, lock held, data + SEO items return locked, entry unchanged; 500 stub error carries method/path/status/body, token absent).
- C3: `served-page-proof.test.ts`, 3 pass (canonical pass, query-only fail, 10 s timeout fail).
- C4: `verify-content-fix-receipt.ts --self-test`, ok (pass + published_at/missing-proof/omitted-item/mislisted-return fails).
- C5: `content-fix-flow.test.ts`, 1 pass (CLI plan then apply as subprocesses, receipt verifies, served page shows new text, second apply returns conflict).
- C6: grep proof, all 9 doc paths name both CLIs + gate; halt string gone outside history.
- C7: `bun run spine:emdash` green, stages=3, all real, stage 3 receipt + proofs in spine-report.json (U4 worktree, content equal to lane HEAD for these files); `spine.test.ts` 2 pass there. Lane reruns hit the pre-existing browser-profile contention below; per operator instruction recorded as pre-existing, not rerun.
- C8: `skills:scan --json` clean, `contracts:verify` ok, `hooks:typecheck` exit 0, `test:emdash-content-fixes` registered and green. `framework:verify` not run per operator scope instruction.

## Commands run (A at final HEAD unless noted)

- `bun run test:emdash-content-fixes`: 20 pass, 0 fail, 275 expects, 109.33s wall (1m49s); self-test ok. Covers C1-C5 in one process.
- `bun test ./.../route-fidelity.test.ts`: 1 pass, 94.17s wall (1m34s).
- `bun run skills:scan --json`: shape_findings [], regressions [], tracker_orphans [], scanner_errors []. Seconds.
- `bun run hooks:parity`: 17 pass. `bun run contracts:verify`: ok (warns only for pre-existing backlink skill malformed outputs_written). Seconds.
- `bun run hooks:typecheck`: exit 0 (U5 worktree + lane; no hook files changed by this leaf).
- C6 greps: 9/9 doc paths match both CLI names; `IMPORTED_USE_UPDATE_MODE` clean outside history.
- Worker commands (in worker worktrees, folded): U1/U1R2 C1 file 14 pass 53s; U2 proof 3 pass 20s + self-test ok + flow 1 pass 20s; U3 lock 2 pass 23s; U4 spine direct 67s + spine.test.ts 2 pass 79s; each plus parity 17 pass + contracts ok.

## Pre-existing failures (per operator instruction, not pursued)

Base commit `27827b928` (detached worktree `/tmp/edd-base-check`, since removed; log `/tmp/A-conv-base.log`):
- Whole-dir `test:emdash-conversion` at base: 163 pass, 1 fail in 514s. Failing test: `spine runs both stages real and leaves the committed fixture identical` (spine.test.ts:88, exitCode 1) — script-execution gate `browser_launch_failed`, shared browser-core profile held by a live foreign chrome. Pre-existing environmental.
- Whole-dir run is also order/load sensitive: one lane whole-dir run failed 38 tests fast (all at write-profile exit code, ~330ms each, including untouched L7 files and the first file build-seed), while every pairing and isolated rerun passed (build-seed alone 15 pass; build-seed + content-update 29 pass). Transient load, not this leaf; per instruction not investigated further (log `/tmp/A-conv-full.log`).
- Lane `bun run spine:emdash` (2 attempts): same script-execution `browser_launch_failed` (code=0, profile `/home/ivan/.tamdoma/browser-core/runtime/browser-profile` locked by live PID 3512954, another session's headed chrome; not killed). Same failure as base. C7 evidence stands on U4's green runs.

## Known limitations

- Pending-draft proof uses one disclosed deviation: L7 emits seo-only collections, and EmDash 1.0.1 stages PUT drafts only on revisions collections (source-verified in emdash-runtime; restore path also confirmed dead there). The test builds a private scratch fixture adding `revisions` to one collection's supports; all draft/compare/publish behavior on it is genuine. All other tests use the verbatim L7 fixture. On L7-built sites PUT is live-immediate and compare is always false; the guard exists for revisions-capable collections.
- Two fixes on the same entry must be planned/applied sequentially (each apply bumps `_rev`, staling a sibling's recorded token into a `conflict` return per the no-retry rule). Spine stage 3 plans one item at a time for this reason.
- `framework:verify` and the whole-dir conversion suite were not run to green at lane HEAD per operator scope instruction (pre-existing/environmental reds above).

## Unverified criteria

None in leaf scope. Every criterion C1-C8 links to a passing test above.

## Worker return notes

- U1 (9a4f8179a): library + helper + 14 tests green; pending-draft test used a fabricated flag.
- 1R: mismatch with live evidence (restore leaves draft null on seo-only collections); no edits. Accepted.
- 1R2 (f9638f32): plan-time `returned_for_review` + seedPatch hook + genuine revisions-enabled test; 14 pass.
- U2 (ad4e75d7): 5 files, all section-7 green.
- U3 (e3ba5524): lock test, 2 pass, hand-encoded CBOR passkey over REST.
- U4 (a409db70): spine stage 3 + test extension; found same-entry rev conflict, fixed with sequential plan-apply.
- U5 (a2d81549): 13 doc/package paths, scans green. A added 2 SKILL.md catalog rows + un-staled 1 row (12bb20240).

## Repair round 1 (check.fix, reviews A + B at f0d5023ad)

Before: `f0d5023ad6cfd22ebf9fb978dc67c34f1c929275`. After: `3adf9045812e893cb6d695a2cc2308b9fd8eba17` (R1 + R2b, lane clean).

- R1 (c5bbeadea, brief-R1): receipt soundness. `servedPageCheck` gains `ok`; apply CLI writes the receipt then exits `FIX_APPLY_FAILED` naming the item when any proof failed; verifier rejects applied items with `ok !== true` (`RECEIPT_PROOF_FAILED`); receipt identity is `dataPath|field|fieldPath` end to end (CLI rows, verifier keys, self-test); spine literal + assertions move with the shape. Fail-first: stub-origin CLI test (exit non-zero, `ok:false`, verifier rejects) and real two-section same-field plan (distinct fieldPaths, second item `conflict`, receipt verifies). Fixes A-F1/B-F1 and B-F3.
- R2: mismatch, no edits. Brief assumed hero at nested `data[sectionId]`; live probe showed hero fields as top-level data keys. Brief corrected (R2b, plan IN8).
- R2b (3928ec05, brief-R2b): hero top-level ownership for `sectionId === "hero"` with scalar-only guard (`fieldPath` `hero.<field>`, no `blockKey`, same PUT/publish/compare flow), strict non-home canonical audit. Real-fixture proof: hero heading edit through plan/apply/publish with served-page proof; `/about` canonical set to home URL listed with `canonical_differs`. Full C1 file 16 pass (14 prior + 2 new, red run first: 0 pass 2 fail). Fixes B-F2 and B-F4.
- A verification at repair HEAD: `test:emdash-content-fixes` 24 pass 348 expects 140s + self-test ok; `bun run spine:emdash` ok stages=3 65s; `spine.test.ts` 2 pass 93 expects 76s; parity 17 pass + contracts ok. No doc/index updates needed (no field-level receipt docs exist to go stale; quickref `RECEIPT_*`/`FIX_APPLY_FAILED` already cover the new codes).
- Nits A-N1/N2/N3: no separate work per protocol; none disappeared incidentally (repair touched scripts/tests only).
- Known limitation added: `proveServedPage` matches raw strings, so values containing HTML-escaped characters (e.g. `&` served as `&amp;`) fail proof. Post-repair this fails loud (exit non-zero + receipt rejected) instead of silently passing; entity-aware matching was out of the findings' scope and is not implemented.
