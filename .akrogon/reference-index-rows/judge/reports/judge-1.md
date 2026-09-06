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

## C4

Filed: The five index edits still fix the filed problem, and the post-rebase repairs restore the round-1 and round-2 proof pins; the round-3 verdict itself retains pre-rebase branch provenance.
Collateral: no — since C3, the branch changes only judge artifacts and the QA revision pin under `.akrogon/reference-index-rows/`; no implementation or runtime path changed.
Carry-over: sound — the chunk completion is byte-identical across the prior terminal tree, its on-branch patch-equivalent revision, and the current terminal revision.
Verdict: FINDINGS (3)

### F-framework-judge-1-9 — LOW — LOGIC — the round-3 verdict still presents pre-rebase commits as current branch provenance

- Where: `.akrogon/reference-index-rows/judge/round-3/verdict.md:4-6,145-180,192-193` at `611c43cd6ef55a4649a142a12edef1ea6c2dc795`.
- Contract requirement: Committed proof must pin reproducible branch revisions, and checkpoint audit endpoints must identify the branch state actually reviewed.
- What breaks: The verdict says its code SHA is the branch head before the verdict, names the last `.claude/` commit, prints the intervening branch history, and closes the checkpoint audit at revisions from the pre-rebase graph. None of its three principal proof revisions is an ancestor of the current branch. The equivalent patches exist on-branch, but the verdict does not map them, so its branch-provenance account and checkpoint chain are stale even though its substantive verdict remains valid.
- Trigger: Re-run the round-3 proof from the current item branch, or let garbage collection remove the detached pre-rebase objects.
- Evidence: `git rev-parse 611c43cd^` produced `910fc0793651487ea58941e31fe4a201fef53764`, while the file's `code_sha` is `c934a85efeaebb662625d8f059eae1e917108fbc`; `git merge-base c934a85e 611c43cd` produced only `587b98de829152fa9d83c3fe458f8f9bc3c57859`. `git log -1 --format=%H -- .claude/` produced `e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb`, not the filed `077180ff`. Separate `git merge-base --is-ancestor` commands returned exit 1 for `c934a85e`, `077180ff`, and checkpoint terminal `29693ce8` against `HEAD`. Stable patch IDs prove the on-branch equivalents: `c934a85e` and `910fc079` both `b01183f7005d0726e3cc90a739d2fa4738c64419`; `077180ff` and `e5401989` both `f52d69c69abb9988145192b5466b6ca367fade46`; `29693ce8` and `a6aed9a0` both `7e9a807029760fb80233f8e85ad942e601f5d057`. `git blame` attributes every named verdict line to its current-branch introduction at `611c43cd`.
- Fix and acceptance: Set the round-3 header to on-branch revisions (`code_sha` `910fc079`, merge base `05de8ad0`, last code commit `e5401989`) and add an explicit on-branch mapping for historical SHAs retained in quoted evidence, including checkpoint terminal `29693ce8` to `a6aed9a0`. Accept when the header `code_sha` equals `git rev-parse 611c43cd^`, every current-provenance SHA is an ancestor of `611c43cd`, and the three patch-ID pairs above still match.

### F-framework-judge-1-10 — INFO — CHECKED — the QA pin and completion checkpoint survive the rebase

- Where: `.akrogon/reference-index-rows/qa/chunk-01.md:3-11` and `.akrogon/reference-index-rows/chunk-01.md:55-78` at `dad00299a3ffad510a6253f3771e2232ab930915`.
- Contract requirement: The completion must route successors to current proof, and the QA revision must cover the current chunk verification set.
- What was checked: The repaired QA pin is branch-reachable and resolves the same chunk checkpoint as current HEAD; the checkpoint itself did not change across the rebase window.
- Evidence: The QA probe produced `pin=33fbf061646db0daf9c58d80f196956344f419a1`, `pin_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `head_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, and `qa_pin_ancestor_exit=0`. The checkpoint probe produced the same blob `20e80e345b4cabb76ea4660b96f6203bcc0e6024` at prior terminal `29693ce8`, on-branch equivalent `a6aed9a0`, and terminal revision `dad00299`; `git diff --quiet 29693ce8 dad00299 -- .akrogon/reference-index-rows/chunk-01.md` returned `checkpoint_tree_diff_exit=0`, and `a6aed9a0` is an ancestor of `dad00299`.
- Result: The completion's decisions, preserved invariants, and proof links are unchanged and sound; the QA pin now has durable on-branch ancestry.

### F-framework-judge-1-11 — INFO — CHECKED — the implementation contract remains satisfied after the proof repairs

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `dad00299a3ffad510a6253f3771e2232ab930915`.
- Contract requirement: The three test paths must each have exactly one row, both Purpose cells must match their sources, and `.claude/docs/reference-index.md` must remain the only implementation path.
- What was checked: Row cardinality in the fixed, unfixed, and duplicate states; both row-anchored Purpose requirements; implementation scope; drift output; and reachable tests.
- Evidence: The row probe returned current counts `1,1,1` with `current_row_probe_exit=0`, old-base counts `0,0,0` with `base_row_probe_exit=1`, and duplicate counts `2,1,1` with `duplicate_row_probe_exit=1`. The anchored Purpose pair returned `current_purpose_probe_exit=0` and `base_purpose_probe_exit=1`. The merge-base pathset printed only `.claude/docs/reference-index.md`, `pathset_exit=0`. The drift audit printed base `05de8ad095080108599b60980ac63814dea1e9e2`, `"rows": []`, `"unscriptable_reasons": []`, `drift_exit=0`. Direct tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited Bun auto-install `js-yaml@5.4.1` import error before verifier behavior; `3 passed, 0 failed`. Reference-index consumers ended `6 passed, 0 failed` and `30 passed, 0 failed`.
- Result: All seven filed done-criteria remain met, and the post-C3 proof repairs changed no implementation behavior.

Verification: Reviewed the post-C3 range `35fc7b8440386e38571352c9b7290c9b3150ad75..dad00299a3ffad510a6253f3771e2232ab930915`, excluding other hunting-seat reports, and re-ran the changed repair evidence rather than carrying it. Checkpoint audit revisions for judge-1 are prior terminal `29693ce81d7ad4a25f4dde87ea3e1c5548da7865` and terminal revision read `dad00299a3ffad510a6253f3771e2232ab930915`; because the rebase disconnected ancestry, on-branch patch-equivalent `a6aed9a0c7e17e147aea89555178db634b283b12` closes the chained window, with identical checkpoint blobs at all three revisions. `git diff --check 05de8ad0..HEAD` returned `diff_check_exit=0`. The location-gate environment failure remains inherited and unchanged.

spend: USD=$1.538516, total=1290453 tokens (input=112690, cache-write=0, cache-read=1164672, output=13091), harness=Pi, session=01a07327-0c9f-71e0-af43-114c3a4cd895, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C5

Filed: The round-4 repair lands the four accepted corrections and preserves the five index edits, but two committed proof accounts remain wrong.
Collateral: no — since C4, only judge artifacts under `.akrogon/reference-index-rows/` changed; the implementation, runtime, tests, QA, and chunk checkpoint did not.
Carry-over: sound — `chunk-01.md` is byte-identical at the prior and current checkpoint audit revisions, so its decisions, invariants, and proof links did not move.
Verdict: FINDINGS (3)

### F-framework-judge-1-12 — LOW — LOGIC — the live verification record pins only a detached pre-rebase revision

- Where: `.akrogon/reference-index-rows/verification.md:3,9-10` and `.akrogon/reference-index-rows/judge/round-4/repair.md:80-84` at `d93823fb25e3a6b56f19400cb242600e7b2b83b6`.
- Contract requirement: Committed proof used as the item's verification record must retain a branch-reproducible revision path, and a next-round premise must reflect the consumers already established by committed verdicts and repairs.
- What breaks: The verification record identifies both gate runs only with `2da00b85`, which no branch contains after the rebase. The round-4 repair leaves this for the current hunt on the premise that no seat established a consumer, but round 2 explicitly chose `verification.md` as the durable surface for the creation-locked corrections and six current judge artifacts cite it. If the detached object is pruned, a successor can read the quoted output but cannot reproduce the recorded run from the revision named by the proof.
- Trigger: Follow `round-2/verdict.md:91-98` or `round-1/repair.md:92-99` to the item verification record, then resolve its `revision:` after detached pre-rebase objects are removed.
- Evidence: `git merge-base --is-ancestor 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd HEAD` produced `verification_pin_ancestor_exit=1`; `git branch --contains 2da00b85` produced no branch. `git show 2da00b85 | git patch-id --stable` and the same command for on-branch `230d5259` both produced `730a30265373170c05cb856cd48a665df88c0027`, while `git merge-base --is-ancestor 230d5259 HEAD` produced `mapped_revision_ancestor_exit=0`. `git grep -l 'verification.md'` over judge rounds 1-4 listed `round-1/repair.md`, `round-2/repair.md`, `round-2/verdict.md`, `round-3/verdict.md`, `round-4/repair.md`, and `round-4/verdict.md`. `git blame` attributes the stale pin to on-branch commit `bc151299` and the false no-consumer premise to `d93823fb`.
- Fix and acceptance: Preserve `2da00b85` as the historical execution revision, add its on-branch patch-equivalent `230d5259dc9878a925d21671dbefe9e14f26cd51` and stable patch id to `verification.md`, and correct the no-consumer premise in `round-4/repair.md`. Accept when the mapped revision is an ancestor of `HEAD`, both commits produce the recorded patch id, and every detached revision used by `verification.md` has a local on-branch mapping.

### F-framework-judge-1-13 — LOW — LOGIC — the repaired provenance sections make false universal reachability claims

- Where: `.akrogon/reference-index-rows/judge/round-1/repair.md:52-57`, `round-1/verdict.md:173-180`, `round-2/verdict.md:204-211`, and `round-3/verdict.md:226-233` at `d93823fb25e3a6b56f19400cb242600e7b2b83b6`.
- Contract requirement: The round-4 repair proof and the appended post-rebase mappings must state which revisions are branch-reachable accurately.
- What breaks: `round-1/repair.md` says every SHA it names is reachable, then names two unreachable SHAs three lines later. Each verdict says every revision it names is unreachable, even though its rewritten header revisions, on-branch mapping column, and `587b98de` are reachable. The mapping tables are correct, but their summaries invert or overstate what those tables prove, so a later checkpoint audit cannot trust the prose to decide which references still need mapping.
- Trigger: Use the opening sentence of any repaired mapping section, or the round-1 repair's reachability summary, to classify its named revisions without re-running Git.
- Evidence: A reachability probe produced `repair.md: e5401989:reachable, afd9dbe9:reachable, 611c43cd:reachable, 587b98de:reachable, 05de8ad0:reachable, 8ed48fcc:reachable, 015ef442:unreachable, 077180ff:unreachable`; the three verdict probes likewise showed their current header values and `587b98de` reachable while the recorded pre-rebase code SHAs were unreachable. Mechanical validation of the mapping tables produced `rows=6`, `rows=7`, `rows=12`, and `mapping_validation ok=25 bad=0`. `git blame` attributes the three verdict summaries to `f596387b` and the repair summary to `7e3d0211`, so this round's repair introduced the false wording.
- Fix and acceptance: Replace the universal claims with bounded statements: current-provenance and mapped on-branch SHAs are reachable, while the pre-rebase revisions in the first table column are not. Accept when the four universal sentences are absent, every current identity and mapped revision is an ancestor of `HEAD`, every recorded pre-rebase table revision is not, and the 25 patch-id pairs still return `bad=0`.

### F-framework-judge-1-14 — INFO — CHECKED — the accepted round-4 fixes and implementation contract survive

- Where: `.akrogon/reference-index-rows/judge/round-4/repair.md:41-78` and `.claude/docs/reference-index.md:91-92,654-656` at `d93823fb25e3a6b56f19400cb242600e7b2b83b6`.
- What was checked: The four accepted round-4 repair actions, their mapped revisions, and the original seven done-criteria must remain valid without changing implementation paths.
- Evidence: The randomly selected repair line was `F-framework-judge-0-19`; an independent qualifier scan returned `HEAD: unregistered=4 bad=0, exit=0` and, against `afd9dbe9`, `unregistered=4 bad=3`, naming exactly the three satellite-token tests, `exit=1`. All 25 revision mappings returned matching recorded patch ids and branch-reachable mapped commits. The row proof returned current counts `1 1 1`, `exit=0`; base counts `0 0 0`, `exit=1`; duplicate counts `2 1 1`, `exit=1`. The Purpose probe returned `current=[True, True], exit=0` and `base=[False, False], exit=1`; the implementation pathset printed only `.claude/docs/reference-index.md`.
- Result: The accepted round-4 changes themselves reproduce, and the five index edits still meet the filed contract. The two findings above are proof-record defects, not implementation regressions.

Verification: Reviewed `dad00299a3ffad510a6253f3771e2232ab930915..d93823fb25e3a6b56f19400cb242600e7b2b83b6`, excluding the other hunting-seat report. Checkpoint audit revisions for judge-1 were pinned from prior terminal `dad00299a3ffad510a6253f3771e2232ab930915` through terminal revision read `d93823fb25e3a6b56f19400cb242600e7b2b83b6`; both resolve `chunk-01.md` to blob `20e80e345b4cabb76ea4660b96f6203bcc0e6024`, and `checkpoint_diff_exit=0`. `git diff --check 05de8ad0..HEAD` returned `diff_check_exit=0`. Direct tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited Bun `js-yaml@5.4.1` import error; `3 passed, 0 failed`. Reachable index-consumer tests ended `6 passed, 0 failed` and `30 passed, 0 failed`.

spend: USD=$2.252248, total=2254864 tokens (input=139144, cache-write=0, cache-read=2098816, output=16904), harness=Pi, session=01a07371-671f-77ae-ae02-2553f0311228, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C6

Filed: The round-5 repair fixes the four accepted defects and preserves the five index edits, but its repinned verification record and one source citation retain stale proof.
Collateral: no — since C5, only judge and verification artifacts under `.akrogon/reference-index-rows/` changed; implementation, runtime, tests, QA, and the chunk checkpoint did not.
Carry-over: sound — `chunk-01.md` is byte-identical at the prior and current checkpoint audit revisions, so its decisions, invariants, and proof links did not move.
Verdict: FINDINGS (3)

### F-framework-judge-1-15 — LOW — LOGIC — the repinned verification record still quotes the old merge-base diff

- Where: `.akrogon/reference-index-rows/verification.md:26` at `c37ae440179876f6d19d640be443e8739c0736de`.
- Contract requirement: Repinning the live verification proof to the current code tree and merge base must keep its attribution evidence consistent with that revision and base.
- What breaks: The record now identifies revision `0dedd832` and merge base `05de8ad0`, but line 26 still calls `587b98de` the merge base and quotes the seven-path output from the original run. At the recorded revision that command returns 19 paths, not the quoted list. The narrower conclusion that no gate configuration changed remains true, but the committed evidence for it is not the output of the command shown.
- Trigger: Re-run line 26's quoted command at the record's `revision:` value after the rebase and judge rounds.
- Evidence: `git diff --name-only 587b98de 0dedd832` produced 19 paths, including 12 judge artifacts and `issues/.scripts/lifecycle/execution-policy.ts`; `git diff --name-only 05de8ad0 0dedd832` produced 18 paths. The targeted current-base command `git diff --name-only 05de8ad0 0dedd832 -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` produced no output, exit 0. `git blame -L 26,26` attributes the stale line to `bc151299`, so `c37ae440` inherited rather than introduced it, but its repin made the surrounding identity current without updating this evidence.
- Fix and acceptance: Replace line 26 with the targeted `05de8ad0..0dedd832` gate-configuration check and its empty output or exit 0. Accept when line 26 contains no `587b98de`, the targeted command exits 0, and its quoted output matches the run.

### F-framework-judge-1-16 — LOW — LOGIC — the consumer citation is unpinned and its line range no longer proves the claim

- Where: `.akrogon/reference-index-rows/judge/round-4/repair.md:89-91` at `c37ae440179876f6d19d640be443e8739c0736de`.
- Contract requirement: A committed proof claim about a mutable external artifact must pin the artifact revision, and the cited range must contain the behavior claimed.
- What breaks: The correction cites the external reconciler source without its repository revision. The named `checkFingerprint` range was already stale when `c37ae440` landed and has shifted twice since; at the current clean external checkout it covers only the start of the function and omits the equality result. The repair proof notices this discrepancy but leaves the live correction unpinned even though the external source has Git history.
- Trigger: Follow the citation in the current `/home/ivan/Work/infra/akrogon` checkout to verify that the named and branch-head code trees are compared.
- Evidence: At external repo `HEAD=d349243a329d99a9edb079af9e795e0be3936ae2`, `rg -n '^function checkFingerprint' issues/.scripts/reconciler/proof-rules.ts` produced `218:function checkFingerprint(` and the function ends at line 237, while the committed citation says `209-228`. File history produced `e7ce93cd start=209 end=228`, `65a7b736 start=213 end=232`, `2f34b72b start=216 end=235`, and `1c55deab start=218 end=237`; `c37ae440` introduced the unpinned citation. `git show e7ce93cd:issues/.scripts/reconciler/proof-rules.ts` contains the complete function at 209-228, and `proof-reader.ts:124-138` at that revision contains the `.akrogon` exclusion.
- Fix and acceptance: Pin the external repository and full revision `e7ce93cd13ea72cc31aa530074fa23a1184b333d` beside the existing ranges and cite `proof-reader.ts:124-138` for the exclusion claim. Accept when `git -C /home/ivan/Work/infra/akrogon show e7ce93cd:issues/.scripts/reconciler/proof-rules.ts` places the complete function at 209-228 and the pinned `proof-reader.ts` range contains `!/\t\.akrogon$/`.

### F-framework-judge-1-17 — INFO — CHECKED — the substantive repair and item contract survive

- Where: `.akrogon/reference-index-rows/verification.md:3-14`, `.akrogon/reference-index-rows/judge/round-{1,2,3}/verdict.md` `## Post-rebase revision mapping`, and `.claude/docs/reference-index.md:91-92,654-656` at `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`.
- Contract requirement: The repair must make the verification fingerprint current, bound the mapping claims correctly, and preserve all seven item done-criteria.
- What was checked: The repaired fingerprint, all 25 mapped revision rows, the bounded ancestry statements, row cardinality, Purpose text, drift output, and implementation pathset.
- Evidence: The required random re-run selected repair line `F-framework-judge-1-12`; its fingerprint probe produced `fingerprint=MATCH exit=0 revision=0dedd832... head=90d1a12d...`, `revision_ancestor_exit=0`, `merge_base=05de8ad0...`, and zero full-hash references to the two replaced values. The mapping probe produced row counts `6`, `7`, `12`, `mapping_ok=25 mapping_bad=0`; `587b98de` and `55deabad` each returned `ancestor_exit=0`. V1 produced current counts `1,1,1`, exit 0, and both base indexes produced `0,0,0`, exit 1; V2 returned `"rows": []`; V3 and V4 returned exit 0 with `.claude/docs/reference-index.md` as the sole implementation path.
- Result: The four accepted repairs work in substance and the original index contract remains satisfied. The two findings above are defects in committed proof text, not implementation regressions.

Verification: Reviewed `d93823fb25e3a6b56f19400cb242600e7b2b83b6..90d1a12dcf180ec1342bc12409e19a63fc23b4e9`, excluding the other hunting-seat report. Checkpoint audit revisions for judge-1 are prior terminal `d93823fb25e3a6b56f19400cb242600e7b2b83b6` and terminal revision read `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`; both resolve `chunk-01.md` to blob `20e80e345b4cabb76ea4660b96f6203bcc0e6024`, and `checkpoint_diff_exit=0`. `git diff --check 05de8ad0..90d1a12d` returned `diff_check_exit=0`. Direct tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited Bun `js-yaml@5.4.1` import error; `3 passed, 0 failed`. Reachable index-consumer tests ended `6 passed, 0 failed` and `30 passed, 0 failed`.

spend: USD=$1.523440, total=1362634 tokens (input=93276, cache-write=0, cache-read=1255040, output=14318), harness=Pi, session=01a0757b-a330-7304-8609-05ae36b760af, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C7

Filed: The round-6 repair fixes the accepted proof defects for the filed five-row documentation change and does not substitute a different problem.
Collateral: no — the reviewed range changes only item proof artifacts under `.akrogon/reference-index-rows/`; the implementation, runtime, and test trees are unchanged.
Carry-over: sound — the checkpoint window adds only the required pointer from `## Read first` to the two creation-locked corrections, while the completion decisions, invariants, and proof links remain accurate.
Verdict: SOUND

### F-framework-judge-1-18 — INFO — CHECKED — every accepted round-6 defect is repaired

- Where: `.akrogon/reference-index-rows/verification.md:26`, `.akrogon/reference-index-rows/chunk-01.md:9-10`, `.akrogon/reference-index-rows/judge/round-4/repair.md:86-100`, and `.akrogon/reference-index-rows/judge/round-5/repair.md:18,21` at `4fb5541c117203708eeac7ea3196b284d4a734a2`.
- Contract requirement: The round-6 repair must apply the three routed fixes, preserve the creation-locked design boundary, and leave the implementation unchanged.
- What was checked: The current-base gate-attribution command, all five revision-pinned external source ranges, and the checkpoint pointer accepted instead of editing `design.md`.
- Evidence: The targeted command `git diff --name-only 05de8ad095080108599b60980ac63814dea1e9e2 0dedd832361388f48928b764be2b51c6d0b679d8 -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` produced no output and `exit=0`; the same range excluding `.akrogon/` produced `.claude/docs/reference-index.md`. Reading the five repaired citations with `git -C /home/ivan/Work/infra/akrogon show` at each citation's named revision and path produced declaration starts `proof-rules.ts:209=function checkFingerprint`, `proof-reader.ts:126=export function codeTreeListing`, `step-table.ts:149=verification`, `proof-rules.ts:216=function checkFingerprint`, and `proof-reader.ts:126=export function codeTreeListing`; both reader ranges contain the `.akrogon` exclusion. `git diff 90d1a12d..4fb5541c -- chunk-01.md` produced only the new `verification.md` correction pointer.
- Result: All five accepted rows in the round-6 verdict route to and receive the three promised fixes. The verdict and repair summaries say "4 accept, 5 confirmed", while their tables contain five accepted and four confirmed blocks; this tally-only mismatch does not omit a repair or weaken acceptance evidence, so it is a nonblocking confirmed observation under the judge policy.

### F-framework-judge-1-19 — INFO — CHECKED — the recorded quality-gate run independently reproduces

- Where: `.akrogon/reference-index-rows/verification.md:3-14` at `4fb5541c117203708eeac7ea3196b284d4a734a2`.
- Contract requirement: The risk-critical gate evidence at revision `0dedd832361388f48928b764be2b51c6d0b679d8` must be reproducible without modifying the reviewed worktree.
- What was checked: The previously single-seat gate run, including its merge-base topology, only-red-step claim, and every recorded green-step count.
- Evidence: In a temporary clone, I checked out `main` at `05de8ad095080108599b60980ac63814dea1e9e2`, created linked worktree branch `worktree-reference-index-rows` at `0dedd832361388f48928b764be2b51c6d0b679d8`, copied the worktree's installed `issues/.scripts/node_modules`, and ran `cd issues/.scripts && bun run quality`. It returned `quality_exit=1` and exactly one `Quality command failed` line: `step=architecture`, `status=1`, `ERROR: Can't open .dependency-cruiser-known-violations.json for reading. Does it exist?`. The output also returned `format targets=752`, `typecheck sourceFiles=745`, `lint resultFiles=745`, `test-self-unit selected=0/14 completed=0`, `test-self-full selected=0/15 completed=0`, `build completed=33 outputs=33`, `dead-code resolvedProjectAndEntryFiles=745`, and `duplication sources=395`. The temporary clone was removed; `git status --porcelain` in the reviewed worktree remained empty.
- Result: The committed gate record reproduces independently. The missing baseline is inherited on both base and branch, and no other gate step is red.

### F-framework-judge-1-20 — INFO — CHECKED — the item contract and checkpoint remain satisfied

- Where: `.claude/docs/reference-index.md:91-92,654-656` and `.akrogon/reference-index-rows/chunk-01.md:5,58-78` at `4fb5541c117203708eeac7ea3196b284d4a734a2`.
- Contract requirement: Each target test needs exactly one index row, both Purpose cells must match the source behavior, `.claude/docs/reference-index.md` must remain the only implementation path, and the checkpoint must carry the current proof and preserved invariants.
- What was checked: All seven done-criteria, both discriminating base states, reachable index consumers, and the per-seat checkpoint delta.
- Evidence: The row probe returned current counts `1,1,1`, `exit=0`, and counts `0,0,0`, `exit=1`, against both `587b98de` and `05de8ad0`; the two row-anchored Purpose greps returned `exit=0`. The implementation pathset printed only `.claude/docs/reference-index.md`. The drift audit returned `{"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`. Reachable tests ended `test-extension-selection-flow.ts: 6 passed, 0 failed` and `test-merge-docs-scripts.ts: 30 passed, 0 failed`; `git diff --check 05de8ad0..HEAD` produced no output. The checkpoint audit from `90d1a12dcf180ec1342bc12409e19a63fc23b4e9` through terminal revision `4fb5541c117203708eeac7ea3196b284d4a734a2` produced only the correction pointer described above.
- Result: The implementation still meets the locked scope, and the carried completion remains sound at the terminal checkpoint revision read.

Verification: Reviewed `19099d98560dac3365318c1b1e50bb98c6861a6d..4fb5541c117203708eeac7ea3196b284d4a734a2`, excluding the other hunting-seat report as required. Checkpoint audit revisions for judge-1 are prior terminal `90d1a12dcf180ec1342bc12409e19a63fc23b4e9` and terminal revision read `4fb5541c117203708eeac7ea3196b284d4a734a2`. Contract probes, pinned citation probes, fingerprint comparison, drift audit, two reachable index tests, and the topology-matched isolated quality gate produced the outputs quoted above. The direct satellite tests ended `6 passed, 0 failed`; `2 passed, 3 failed` on the inherited Bun auto-install `js-yaml@5.4.1` import error before verifier behavior; and `3 passed, 0 failed`. The remaining red direct test is unchanged, is accurately disclosed by the index row's direct-run qualifier, and does not contradict this documentation-only repair.

spend: USD=$2.934618, total=2721609 tokens (input=233172, cache-write=0, cache-read=2470656, output=17781), harness=Pi, session=01a0760d-2dc3-75b5-a88d-18a65e78598d, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.

## C8

Filed: The second-rebase proof repairs preserve the filed five-row documentation fix and do not substitute a different problem.
Collateral: no — scope: commits after this seat's C7 report change only committed proof artifacts under `.akrogon/reference-index-rows/`; the implementation, runtime, and test trees are unchanged.
Carry-over: sound — scope: `chunk-01.md` is byte-identical between this seat's prior terminal revision and `fb63549e`, and its QA pin resolves the same current checkpoint blob.
Verdict: SOUND

### F-framework-judge-1-21 — INFO — CHECKED — the second-rebase proof pins resolve on the current branch

- Where: `.akrogon/reference-index-rows/qa/chunk-01.md:3-18`, `.akrogon/reference-index-rows/judge/round-1/verdict.md:3-5`, `.akrogon/reference-index-rows/judge/round-2/verdict.md:3-6`, `.akrogon/reference-index-rows/judge/round-3/verdict.md:3-6`, and `.akrogon/reference-index-rows/judge/round-6/repair.md:3-11` at `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`.
- Contract requirement: Rebase repairs must pin branch-reachable proof without changing implementation behavior, and the checkpoint audit window must close at the revision actually read.
- What was checked: The QA revision and blob, round-1 through round-3 verdict identity fields, current-generation repair ancestry, post-C7 non-item path delta, and the per-seat checkpoint delta.
- Evidence: The QA probe produced `pin=9383ab06a155651a775543c07e3d9c0b7f9ff214`, `recorded_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`, equal `pin_blob` and `head_blob`, and `qa_pin_exit=0`. The verdict creation probe produced `match=yes` for all three `code_sha == creation_commit^` checks. Ancestry probes returned `ancestor` for every current-generation SHA named in the repaired headers. `git diff --name-only 2702675d..HEAD -- . ':!.akrogon/'` produced no output. The checkpoint probe over `4fb5541c117203708eeac7ea3196b284d4a734a2..fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1` produced equal blob `e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c` at both ends and `checkpoint_diff_exit=0`.
- Result: The proof repins are reproducible and branch-reachable. The post-C7 commits introduced proof-only changes, not an implementation or checkpoint change. Terminal checkpoint revision read: `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`.

### F-framework-judge-1-22 — INFO — CHECKED — all seven filed done-criteria still hold

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`.
- Contract requirement: Each target test needs exactly one index row, both Purpose cells must describe the source behavior, and `.claude/docs/reference-index.md` must be the only implementation path.
- What was checked: Current and unfixed row cardinality, both row-anchored Purpose requirements, implementation scope, drift output, table shape, and source accuracy.
- Evidence: The corrected exactly-one-row probe produced current counts `1,1,1`, `current_row_probe_exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` it produced `0,0,0`, `base_row_probe_exit=1`. `sed -n '23,24p'` printed `| Path | Purpose | Related Docs |` and `|---|---|---|`; an `awk -F '|'` probe printed `cells=3` for lines 91, 92, and 654-656. The anchored Purpose pair produced `purpose_probe_exit=0`; static source trace showed `assertSameFileIdentity` at `verify-satellite-tokens.mjs:25` before `loadSatelliteTokens` at `:27`, while `verification-gates.json:11` contains `--canonical-path ${output_path}/05-design-system/tokens.yaml`. The merge-base pathset printed only `.claude/docs/reference-index.md`, `pathset_exit=0`. The drift audit returned `"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef"`, `"rows":[]`, `"unscriptable_reasons":[]`, `drift_exit=0`.
- Result: The implementation remains within the locked five-edit scope and satisfies A1-A7. Blame attributes the Purpose rewrites to `e3f284fb` and the qualified test rows to `760dd95a`; no post-C7 proof commit introduced these lines.

### F-framework-judge-1-23 — INFO — CHECKED — the executable evidence covers the documented rows and gate record

- Where: `.claude/hooks/tests/test-satellite-token-output-contract.ts:39-93`, `.claude/hooks/tests/test-satellite-token-location-gate.ts:38-78`, `.claude/hooks/tests/test-satellite-token-edge-registration.ts:32-74`, and `.akrogon/reference-index-rows/verification.md:3-28` at `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`.
- Contract requirement: The test-row descriptions and committed quality-gate evidence must be backed by executable results at the reviewed code tree.
- What was checked: All three named satellite tests, both reachable reference-index consumers, and the full quality gate under the managed-worktree topology required for lane scoping.
- Evidence: Direct runs in the reviewed worktree ended `Results: 6 passed, 0 failed`, `Results: 2 passed, 3 failed` on the disclosed Bun auto-install `js-yaml@5.4.1` error, `Results: 3 passed, 0 failed`, `Results: 6 passed, 0 failed`, and `Results: 30 passed, 0 failed`. In a temporary clone at `fb63549e`, `bun install --frozen-lockfile --ignore-scripts` installed `js-yaml@4.1.1`, and the location-gate test ended `Results: 5 passed, 0 failed`, `isolated_location_gate_exit=0`. A second temporary clone with the review checkout at `issues/worktrees/reference-index-rows` ran `cd issues/.scripts && bun run quality`; output was `quality_exit=1`, one `Quality command failed` for `step=architecture` with `ERROR: Can't open '.dependency-cruiser-known-violations.json'`, `failure_count=1`, unit/full selections `0/14` and `0/15`, and `quality_expected_result_exit=0`.
- Result: The row descriptions match executable behavior in the locked dependency environment, and the committed gate record's sole inherited architecture failure reproduces. The uninstalled-worktree location failure is environmental and already disclosed, not caused by this documentation-only item.

Verification: Reviewed `2702675de2b04867aed33d80b1f1de5bacddb275..fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`, excluding the other hunting-seat report. Checkpoint audit revisions for judge-1 are prior terminal `4fb5541c117203708eeac7ea3196b284d4a734a2` and terminal revision read `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`; both resolve checkpoint blob `e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`. Contract probes, ancestry checks, QA pin, direct and isolated tests, topology-matched quality gate, drift audit, and `git diff --check 97f9481e..HEAD` produced the outputs quoted above; `diff_check_exit=0`.

spend: USD=$2.823271, total=2952615 tokens (input=148259, cache-write=0, cache-read=2781312, output=23044), harness=Pi, session=01a076a0-6aef-71f0-80eb-f301fbc5eca8, source=`message.usage.cost.total` and token fields summed from 33 usage-bearing messages in the session JSONL immediately before final report write.

## C9

Filed: The round-8 verdict and procedural ruling preserve the filed five-row documentation fix and route the required new verdict without changing the implementation.
Collateral: no — scope: `0b2d76f2..493bfb13` changes only committed proof artifacts under `.akrogon/reference-index-rows/`; no implementation, runtime, test, or checkpoint content changed.
Carry-over: sound — scope: `chunk-01.md` is byte-identical between this seat's prior terminal revision and `493bfb13`, including its decisions, preserved invariants, and proof links.
Verdict: SOUND

### F-framework-judge-1-24 — INFO — CHECKED — the round-9 routing commits are proof-only

- Where: `.akrogon/reference-index-rows/judge/round-8/verdict.md:4,163-176` and `.akrogon/reference-index-rows/rulings/reference-index-rows-procedure-9797ac14999732639b3603de44a565487aadc1a86451bcd8d75ee54a7a05a9f6-1.md:129-145` at `493bfb138df32f7dc39053cd563cf0a6f86cc464`.
- Contract requirement: A later-round proof or ruling must not alter the accepted implementation, and its routing account must remain reproducible from branch ancestry.
- What was checked: The round-8 verdict's `code_sha`, its creation parent, the ruling's parent, the round-8 verdict's ancestry, and every non-item path in the round-9 review range.
- Evidence: `git rev-parse dcc7fedf^` and the verdict's `code_sha:` both produced `0b2d76f2d0bc958aa98f36717b2cda086df9d6ed`; `git rev-parse 493bfb13^` produced verdict commit `dcc7fedf248781ed21765ccbef4ca69dcef27198`; `git merge-base --is-ancestor dcc7fedf HEAD` returned `round8_verdict_ancestor_exit=0`. `git diff --name-only 0b2d76f2 HEAD -- . ':!.akrogon/reference-index-rows/'` produced no output and `round_non_item_exit=0`.
- Result: The two new commits only record the clean verdict and the external merge-retry ruling. The ruling's prediction that its tip move requires C9 is consistent with the current ancestry, and neither commit changes the deliverable.

### F-framework-judge-1-25 — INFO — CHECKED — all seven filed done-criteria remain satisfied

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `493bfb138df32f7dc39053cd563cf0a6f86cc464`.
- Contract requirement: Each target test must have exactly one row, both Purpose cells must match the described source behavior, and `.claude/docs/reference-index.md` must remain the only implementation path.
- What was checked: Current and unfixed row cardinality, both row-anchored Purpose requirements, source order and gate arguments, implementation scope, the drift audit, and diff hygiene.
- Evidence: The current row probe printed counts `1,1,1` and `current_row_probe_exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` it printed `0,0,0` and `base_row_probe_exit=1`. Both anchored Purpose greps printed their complete target rows and `purpose_probe_exit=0`. Static source trace printed `await assertSameFileIdentity(tokensPath, canonicalPath)` at `verify-satellite-tokens.mjs:25` before `loadSatelliteTokens` at `:27`, and `verification-gates.json:11` printed `--canonical-path`, `${output_path}/05-design-system/tokens.yaml`. The merge-base path probe printed `implementation_paths=.claude/docs/reference-index.md`, `pathset_exit=0`. The drift audit returned `"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef"`, `"rows":[]`, `"unscriptable_reasons":[]`, `drift_exit=0`; `git diff --check` returned `diff_check_exit=0`.
- Result: A1-A7 remain met at the reviewed revision. The discriminating row check is still red on the unfixed base and green on the branch.

### F-framework-judge-1-26 — INFO — CHECKED — the checkpoint chain remains unchanged

- Where: `.akrogon/reference-index-rows/chunk-01.md:55-78` at `493bfb138df32f7dc39053cd563cf0a6f86cc464`.
- Contract requirement: The per-seat checkpoint audit must cover the delta from the seat's prior terminal revision through the named terminal revision without losing or changing carried decisions.
- What was checked: The checkpoint blob and file diff from judge-1's C8 terminal revision `fb63549e` through the current terminal revision.
- Evidence: `git rev-parse fb63549e:.akrogon/reference-index-rows/chunk-01.md` and `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` both produced `e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`; `git diff --quiet fb63549e HEAD -- .akrogon/reference-index-rows/chunk-01.md` returned `checkpoint_diff_exit=0`.
- Result: The completion checkpoint is byte-identical and remains sound. Terminal checkpoint revision read: `493bfb138df32f7dc39053cd563cf0a6f86cc464`.

Verification: Reviewed `0b2d76f2d0bc958aa98f36717b2cda086df9d6ed..493bfb138df32f7dc39053cd563cf0a6f86cc464`; the range changes only the round-8 verdict and procedural ruling. Re-ran the contract, ancestry, checkpoint, drift, and diff checks with the outputs quoted above. Direct tests ended `Results: 6 passed, 0 failed`, `Results: 2 passed, 3 failed` on the unchanged uninstalled-worktree `js-yaml@5.4.1` auto-install error, `Results: 3 passed, 0 failed`, `Results: 6 passed, 0 failed`, and `Results: 30 passed, 0 failed`. The location-gate environment gap is inherited and unchanged; the round-8 committed proof covers its green run under the locked dependency version. Checkpoint audit revisions for judge-1 are prior terminal `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1` and terminal revision read `493bfb138df32f7dc39053cd563cf0a6f86cc464`.

spend: USD=$0.928277, total=737162 tokens (input=75951, cache-write=0, cache-read=653824, output=7387), harness=Pi, session=01a076c4-d08e-742e-879a-7040fe22dcaf, source=`message.usage.cost.total` and token fields summed from 16 usage-bearing messages in the session JSONL immediately before report write.
