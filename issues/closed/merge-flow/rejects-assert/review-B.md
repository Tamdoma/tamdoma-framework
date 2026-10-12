# Review B: rejects-assert

Date: 2026-10-11
Phase: check.review
Base: `83e0a1a21c774425d61b92464c2feeb393702383`
Reviewed head: `cb9cc19160516b48c5b9b8ca31f705e9eb6bd35a`
Verdict: ready

## Scope and contracts

Read brief, plan, design, implementation report, reference index, deployment skill and quickref, testing guide, affected tests and production halt paths. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. Reviewed the whole base-to-head diff independently.

The only changes are the two mandated rejection assertions. Both capture the error and match outside the catch. Matcher payloads and all other assertions are byte-identical to the base. Unexpected resolution leaves thrown undefined and fails the matcher. The production halt implementation is unchanged and the deliberate mutation is absent. The worktree is clean. No documented behavior changed. No AREA.md or lesson deletion is in the diff.

## Verification evidence

Existing implementation evidence is complete for the unchanged reviewed head, so no redundant rerun was needed.

1. F1: Timing and retained assertions pass. `implementation/logs/ra-t1.log` records the UNCHANGED_OUTPUT_FAILED test passing at 4389.80 ms, real 4.636 s. `ra-t2.log` records the protected dropped-route test passing at 4408.66 ms, real 4.664 s. Both satisfy the under-10-second criterion using the two exact filtered commands planned.
2. F2: The resolving mutation is detected by both proofs. `ra-mut1.log` and `ra-mut2.log` show one failure each at the outside-catch toMatchObject assertion with a non-object received value. Report records the single halt mutation returning undefined. After reverting it, `ra-final.log` records both tests passing with all 12 assertions. Diff and live halt source confirm the mutation was not retained.
3. F3: Configured check evidence passes. Report records exit 0 for test_changed, selftest and cheap. Their logs show parity/contracts, 3544 selftests with zero failures, and the cheap verification stages completing. cheap also covers parity/contracts and test_changed executes the same parity/contracts body as test. No runner configuration or planned test was skipped, disabled or changed. Filtered direct runs are the expressly planned criterion proofs. Merge verification remains reserved for merge.

## Test-Change trailers

Commit `cb9cc19160516b48c5b9b8ca31f705e9eb6bd35a`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts leaf design 1a (issues/chart/merge-flow/forks/core-speed.md, Taken 2026-10-11): replace expect().rejects with try/catch + expect(thrown).toMatchObject at the two join-prep refusal sites; no expectation semantics changed

The path matches src/test-files.ts in the akrogon checkout. The cited chart decision and leaf design explicitly authorize both assertion changes. Existing expectations were preserved, and the deliberate-break logs prove rejection remains required.

## Findings

No Fixes or Nits. No operator actions or reusable lessons.

## Merge pass 2026-10-11

Attempt: af589827-122c-40b7-8a7b-459030fbacf2 (solo).
Rebase target/base: ce301aa78144c842a4892cf474c18ef94b511792.
Prior reviewed head: cb9cc19160516b48c5b9b8ca31f705e9eb6bd35a.
Resolved head: e1d4654f945ef48d178274c102ac73a8db1944c5.
Both conflicts combined main’s repoRelativePath conversion with the leaf’s outside-catch matchers. No expectations changed. Retired-lessons helper returned none.

```text
1:  cb9cc1916 ! 1:  e1d4654f9 rejects-assert: swap .rejects assertions for try/catch at two join-prep sites
    @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("join prep s
        await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
        installJoinFetch();
      
    --  await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
    +-  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
     +  let thrown: unknown;
     +  try {
    -+    await runPrep(fixture.prepHandoffPath);
    ++    await runPrep(repoRelativePath(fixture.prepHandoffPath));
     +  } catch (error) {
     +    thrown = error;
     +  }
    @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("join prep r
        await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub", "/about"], runtime: "emdash" });
        installJoinFetch();
      
    --  await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({
    +-  await expect(runPrep(repoRelativePath(fixture.prepHandoffPath))).rejects.toMatchObject({
     +  let thrown: unknown;
     +  try {
    -+    await runPrep(fixture.prepHandoffPath);
    ++    await runPrep(repoRelativePath(fixture.prepHandoffPath));
     +  } catch (error) {
     +    thrown = error;
     +  }
```

Merge verification command (all ordinary checks are covered by verify):

```sh
akrogon run-check --name 'verify' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 1; 3636 hook tests pass, two fail. Log: implementation/check-verify-1791712664676-3075087.log. Failing units are capture-stage-4-pitch.ts --case accept keeps named failure evidence at the caller holder, and capture-stage-4-pitch.ts --case accept names the default evidence root as the failure holder, in .claude/hooks/tests/capture-failure-mode.test.ts. Both expect the stub claude failure but encounter ENOENT copying issues/chart/client-voice-writing/fixtures/pitch/business. The only branch diff is two deploy refusal assertions, with no touched file or plausible cause for the absent capture fixture. The fast stage exits 1, so core does not run. Running the identical command on the fetched base to determine disposition.

Base comparison completed: identical command on ce301aa78144c842a4892cf474c18ef94b511792, exit 1. Log: implementation/base-d4f3606c-c229-4362-9b6b-39bea15ecf3a.log. Both same capture-failure-mode units fail with the same ENOENT fixture path, 3636 pass / 2 fail, terminal runner output at 431.16 s. Both runs completed the fast stage and stopped before core because that stage was red. No attribution to the leaf diff. Disposition: red on fetched main, request repo merge hold.

Phase result: `held framework on ce301aa78144c842a4892cf474c18ef94b511792`. Leaf remains in merge, attempt cleared, repository held pending a change to main. No push or broadcast occurred.

## Merge retry 2026-10-11

Attempt: 3a45ec4d-b72d-48b1-a0a9-6ffcb60e475f. Applied top: dbcdcd470f417592e51ba199c4f299832a6245f8. Base: ff3d9e51fc79b939169645983902194bacdaf58c. HEAD matches the recorded top, clean worktree. No carried members, spec-restore excluded. Stack diff remains the two assertion changes only. Running the exact verify command recorded above, covering every configured ordinary check. No fetch, rebase or commit in this applied-stack pass.

Verification completed with exit 0 on dbcdcd470f417592e51ba199c4f299832a6245f8. Log: implementation/check-verify-1791714244455-1971992.log. Full fast and core stages passed, including the deployment suite. No code changed during the check. Requesting merged --check for this recorded top.

The full run passed 3638 hook tests and 355 deployment tests with zero failures. The two owned tests passed at 5163.64 ms and 4792.36 ms. Initial merged --check refused because verification regenerated context-loading-coverage.md and a Python bytecode cache after starting clean. Restored the generated report and removed the cache, leaving the recorded stack unchanged. Retrying the gate without rerunning unchanged successful checks.
