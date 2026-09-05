## C1

Filed: The implementation fixes the filed five-row scope: three missing test rows and two stale Purpose cells.
Collateral: no — outside item records, the branch changes only the five scoped entries in `.claude/docs/reference-index.md`.
Carry-over: wrong — the completion half accurately records the edits and audit result, but its preserved table-shape count is false.
Verdict: FINDINGS (2)

### F-J1 — LOW — LOGIC — the checkpoint records a four-column table that has three columns

- Where: `.akrogon/reference-index-rows/chunk-01.md:60` at `2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`.
- Contract requirement: The completion checkpoint must state the item's preserved invariants accurately.
- What breaks: The completion says the reference index has a "four-column table shape," while its schema and every added row have three columns: Path, Purpose, and Related Docs. A successor treating this checkpoint as settled can preserve or demand the wrong row schema.
- Trigger: Resume from the chunk completion and use its preserved-invariant count to validate or extend these rows.
- Evidence: `sed -n '23,24p;654,656p' .claude/docs/reference-index.md` produced `| Path | Purpose | Related Docs |`, `|---|---|---|`, and three-cell rows for all three additions. The direct parser produced `"newRowColumns": 3`. `git blame -L 60,60 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd -- .akrogon/reference-index-rows/chunk-01.md` produced `2da00b859 ... The four-column table shape ...`, so the completion commit introduced the wrong carried wording.
- Fix and acceptance: Replace "four-column" with "three-column" in the chunk goal, symbols, and completion, and in the design's row-shape statement. Accept when `rg -n 'four-column' .akrogon/reference-index-rows/{design.md,chunk-01.md}` returns no matches and a parser reports three cells for each target row.

### F-J2 — INFO — CHECKED — the five index edits satisfy the filed contract

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `23413423ccccbc8df95fe2b1c007536a8fe81a0c`.
- What was checked: The three target tests each have one row, the verifier and gate Purpose cells match their sources, and the merge-base drift audit is empty.
- Evidence: The direct parser returned counts of `1` for all five target keys, `"newRowColumns": 3`, and `"purposes": "match"`. `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` returned base `587b98de829152fa9d83c3fe458f8f9bc3c57859`, `"rows": []`, and `"unscriptable_reasons": []`. Static trace of `verify-satellite-tokens.mjs:23-27` showed `assertSameFileIdentity` at line 25 before `loadSatelliteTokens` at line 27. These changed index lines were introduced by `23413423`.
- Result: The implementation matches all five content requirements, stays in the intended implementation path, and the weakest audit premise survives.

Verification: Checkpoint audit for judge-1 was pinned from `9f3c6c518461c43fefe2fb5ff00779e35a18ed67` through terminal checkpoint revision `2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`; its diff added the completion and corrected the item-directory pathset exclusion. Re-ran the committed drift-audit evidence line at random: `rows: []`. Direct row/purpose probe: five counts `1`, three columns, purposes match. Implementation pathset from merge base: `.claude/docs/reference-index.md`. Related tests: output-contract `6 passed, 0 failed`; edge-registration `3 passed, 0 failed`. Location-gate execution was not usable as behavior evidence because this worktree has no installed `node_modules`; Bun auto-install failed during module loading with `Missing 'default' export ... js-yaml@5.4.1`, before the verifier ran. `git diff --check 587b98de..HEAD` produced no output before report creation.

spend: USD=$1.147712, total=726734 tokens (input=92420, cache-write=0, cache-read=621824, output=12490), harness=Pi, session=01a071b1-ae82-7629-88c7-ea8997e28a4a, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C2

Filed: The repair fixes the accepted round-1 implementation and contract defects, but leaves the completion checkpoint pointing only to stale pre-repair proof.
Collateral: no — the repair delta changes only the three scoped test-row Purpose cells plus the item brief and checkpoint.
Carry-over: wrong — the completion's verification-state row cites a QA artifact that predates and does not verify this repair.
Verdict: FINDINGS (4)

### F-framework-judge-1-3 — LOW — LOGIC — the completion checkpoint points only to stale pre-repair QA

- Where: `.akrogon/reference-index-rows/chunk-01.md:74-77` at `df2af312bfe7b5994ecbff292710dd6f6e02f740`.
- Contract requirement: The completion checkpoint must carry the current item's decisions and evidence, including the repair that the next seat relies on.
- What breaks: The sole proof for the `PASS` row is `qa/chunk-01.md`, committed before the repair. That QA still records the vacuous drift audit, the unscoped Purpose-anchor check, and the old four-command run, and it contains no proof for the three row qualifiers added by the repair. A successor following the checkpoint does not reach the committed repair proof.
- Trigger: Resume from `chunk-01.md` and follow its `Verification state` proof link to decide whether the repaired item was verified.
- Evidence: `git blame -L 74,77 -- .akrogon/reference-index-rows/chunk-01.md` produced four `2da00b859` lines and the proof `.akrogon/reference-index-rows/qa/chunk-01.md`; this line is inherited by repair commit `077180ff`, not introduced by it. `git log -1 --format='%H %s' -- .akrogon/reference-index-rows/qa/chunk-01.md` produced `10f06402e9dc2c5d97a3c2524d2f64cd552eaf7f docs(reference-index-rows): add chunk QA report`. `rg -n 'Reference-index drift audit|Purpose anchors|four commands' .akrogon/reference-index-rows/qa/chunk-01.md` produced lines 11, 13, and 30 with those superseded checks. `git diff 10f06402..077180ff -- .claude/docs/reference-index.md` produced the three later direct-run and package-registration qualifier additions.
- Fix and acceptance: Change the completion proof cell to cite `.akrogon/reference-index-rows/judge/round-1/repair.md` in addition to the original QA. Accept when `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'` exits 0.

### F-framework-judge-1-4 — INFO — CHECKED — the row-presence proof now discriminates the fixed state

- Where: `.akrogon/reference-index-rows/brief.md:22` and `.akrogon/reference-index-rows/chunk-01.md:32,44,57-58` at `077180ffd809e056fa5044c9574a76aadfa0bcfa`.
- What was checked: The repaired exactly-one-row check fails on the unfixed base and passes on the branch, while the checkpoint accurately limits the drift audit to no-regression evidence.
- Evidence: The row probe over `HEAD` produced counts `1,1,1` and `exit=0`; the same probe over `git show 587b98de:.claude/docs/reference-index.md` produced `0,0,0` and `exit=1`. `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` produced `"base_ref": "587b98de829152fa9d83c3fe458f8f9bc3c57859"`, `"rows": []`, `"unscriptable_reasons": []`, exit 0.
- Result: The acceptance proof is discriminating, and the carried weakest premise now states the audit's actual limit.

### F-framework-judge-1-5 — INFO — CHECKED — the three test rows now disclose their execution status

- Where: `.claude/docs/reference-index.md:654-656` at `077180ffd809e056fa5044c9574a76aadfa0bcfa`.
- What was checked: None of the three tests is chained into `hooks:selftest`, and each row gives the direct Bun invocation instead of inheriting the suite-level package-script claim.
- Evidence: Searching each full test path in `package.json` produced no match. Direct runs produced `test-satellite-token-output-contract.ts: Results: 6 passed, 0 failed`, `test-satellite-token-edge-registration.ts: Results: 3 passed, 0 failed`, and `test-satellite-token-location-gate.ts: Results: 2 passed, 3 failed`; the last command entered the test harness but inherited Bun auto-install's `js-yaml@5.4.1` module error before the verifier ran. `bun.lock:115` pins the repository dependency to `js-yaml@4.1.1`.
- Result: The qualifier correctly states the registration and invocation route. It does not claim the tests are package-script chained or all green in an uninstalled worktree.

### F-framework-judge-1-6 — INFO — CHECKED — the table and Purpose-check repairs preserve the item contract

- Where: `.claude/docs/reference-index.md:91-92,654-656` and `.akrogon/reference-index-rows/chunk-01.md:5,18,34,59-60` at `077180ffd809e056fa5044c9574a76aadfa0bcfa`.
- What was checked: The checkpoint now names the three-column table, and A4/A5 checks are tied to their row keys rather than file-global literals.
- Evidence: `sed -n '23,24p' .claude/docs/reference-index.md` produced `| Path | Purpose | Related Docs |` and `|---|---|---|`. The two anchored A4/A5 greps produced `exit=0` on `HEAD` and `exit=1` on `587b98de`. Static trace of `verify-satellite-tokens.mjs:23-27` shows `assertSameFileIdentity` at line 25 before `loadSatelliteTokens` at line 27; `verification-gates.json` passes `--canonical-path ${output_path}/05-design-system/tokens.yaml`.
- Result: The repaired wording and checks match the three-column index and the two described source contracts.

Verification: Reviewed repair delta `015ef4427a71d3ebbdb345b2a99ca8da37c51d1d..077180ffd809e056fa5044c9574a76aadfa0bcfa`; `git diff --check` produced no output. Checkpoint audit was pinned from judge-1's prior terminal `2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd` through terminal revision `df2af312bfe7b5994ecbff292710dd6f6e02f740`. Implementation pathset output was `.claude/docs/reference-index.md`, exit 0. Direct tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited uninstalled-dependency error; `3 passed, 0 failed`. Reference-index consumers ended `6 passed, 0 failed` and `30 passed, 0 failed`.

spend: USD=$1.161369, total=978256 tokens (input=76063, cache-write=0, cache-read=891008, output=11185), harness=Pi, session=01a071e8-f227-745e-8e6d-9aa4b0478b02, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C3

Filed: The round-2 repair fixes the accepted proof-routing and creation-locked-correction defects without changing the five implementation rows.
Collateral: no — the repair commits change only the item checkpoint, QA report, and verification record; the reference index and runtime paths are unchanged since the last reviewed implementation revision.
Carry-over: sound — the checkpoint proof cell now reaches the corrected, revision-pinned QA and the committed round-1 repair, while its premise and preserved-invariant text retain the measured row-proof and three-column corrections.
Verdict: SOUND

### F-framework-judge-1-7 — INFO — CHECKED — the repaired checkpoint reaches current proof

- Where: `.akrogon/reference-index-rows/chunk-01.md:74-77`, `.akrogon/reference-index-rows/qa/chunk-01.md:3-40`, and `.akrogon/reference-index-rows/verification.md:34-56` at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`.
- What was checked: The accepted round-2 repair must route a successor from the completion checkpoint to proof for the repaired verification set and to the two corrections that cannot be written into creation-locked `design.md`.
- Evidence: The checkpoint audit over `df2af312bfe7b5994ecbff292710dd6f6e02f740..29693ce81d7ad4a25f4dde87ea3e1c5548da7865` produced one completion change, adding `.akrogon/reference-index-rows/judge/round-1/repair.md` beside the QA proof. The QA pin probe produced `qa_revision=db7c1c596dc573ca18c321a0bc8b45032e06d260`, `pinned_chunk_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `head_chunk_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `exit=0`. `grep -q 'design.md:56' verification.md && grep -q 'design.md:46' verification.md` produced `correction_pointer_exit=0`. The randomly selected repair evidence line was `F-framework-judge-0-8`; its independent re-run produced the same two blob ids and `exit=0`.
- Result: The QA covers the current chunk verification commands, the checkpoint exposes the repair proof, and the verification record carries both creation-locked corrections. The checkpoint audit terminates at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`; its last content mutation is `db7c1c596dc573ca18c321a0bc8b45032e06d260`.

### F-framework-judge-1-8 — INFO — CHECKED — the implementation contract remains satisfied after repair

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`.
- What was checked: The repair must preserve exactly one row for each target test, the two source-accurate Purpose cells, the implementation-only pathset, and the no-regression audit result.
- Evidence: The current row probe produced counts `1,1,1` and `current_row_probe_exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` it produced `0,0,0` and `base_row_probe_exit=1`. The row-anchored Purpose pair produced `current_purpose_probe_exit=0` and `base_purpose_probe_exit=1`. The implementation path probe produced `implementation_paths=.claude/docs/reference-index.md` and `pathset_exit=0`. The drift audit returned `"rows": []`, `"unscriptable_reasons": []`, and `drift_exit=0`.
- Result: All seven done-criteria remain met, and the repair introduces no reachable behavior outside item records.

Verification: Reviewed repair range `a16789c6b56b0fa2d30cbf599d503fc48ebd8f0e..29693ce81d7ad4a25f4dde87ea3e1c5548da7865`; the repair implementation pathset through `b8f410db` was only `chunk-01.md`, `qa/chunk-01.md`, and `verification.md`. Checkpoint audit revisions for judge-1 were pinned from `df2af312bfe7b5994ecbff292710dd6f6e02f740` through terminal revision read `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`. `git diff --check 587b98de..HEAD` ended `diff_check_exit=0`. Direct tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited Bun auto-install `js-yaml@5.4.1` module error before the verifier ran; `3 passed, 0 failed`. Reachable reference-index tests ended `6 passed, 0 failed` and `30 passed, 0 failed`. The red location-gate environment remains an inherited verification gap and does not contradict this documentation-only repair.

spend: USD=$1.523656, total=1465524 tokens (input=109648, cache-write=0, cache-read=1345792, output=10084), harness=Pi, session=01a0723d-7326-7234-b305-5fdf1413015c, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.
