# Implement report — topic-facts-writing (slot A)

Base `7c50c1216`, head `5f7355ba3` on `topic-facts-writing`. All five plan units landed; `akrogon verify` green at the head.

## Waves

- **Wave 1 U1** `34acc2581` (worker `4be0c5692`): `TopicBinding`, `assertTopicBindings`, `buildPageProperNounAllowlist` fourth `extra` param, `topic_facts`/`topic_bindings` schema fields, assembly wiring. 148 tests green (`check w1-u1: 0`).
- **Wave 1 U2** `9ececaa7a` (worker `d78fa0dad`): docs — quickref once-only fact rule, `topic_binding_*` repair resolutions, batch SKILL line, review lane, writer SKILL allowlist clause (`check w1-u2: 0`).
- **Wave 1 U3** `812426ea1` (worker `0b8425f02`): `capture-topic-facts.ts` builder plus committed seed `00-network/` artifacts incl. the real CDC capture.
- **Wave 2 U4** `fb17b649d` (worker `d7f6d172b`): `prepare-briefs.ts` embeds `topic_facts` + publisher allowlist extras; `verify-network.ts` loads facts, rechecks bindings, new `ITEM_KIND` codes, repair-brief attach/reload. 90 tests green (`check w2-u4: 0`).
- **Wave 3 U5** (slot A, no delegation): `63d7116ed` grant line; recordings below.

## Recordings (D9, grant `2026-10-23 operator grant, satellite-topic-facts topic-facts-writing`)

- Writer stage `da9009011`: one sonnet-5-5/high run, $0.51-class, 136 s. Recorded evidence binds `f18da18711d0fe8f` with its verbatim CDC passage; published page prints the passage plus `CDC's page…` dilutor link. `check u5-record-write: 0`.
- Review `a553ff985`: the paid series took six launches (three committed mid-attempts are kept as evidence: `81e4e9888` 5/6 plants, `867979e69` 5/6, `90e7f8634` 6/6 plants 5/6 edits). Two runs declined a conclusion removal on the record ("Questions serves as the conclusion"); removing the routes section was likewise declined unlogged. The final plant moves `brief_miss` to the about body's `How it researches` — no link, no binding, provable — and the final run passed 6/6 plants, 6/6 edit rows, $0.61. `check u5-record-review6: 0`. `repeated_passage` moved into the balance paragraph and `sense` into the questions list so find strings stay unique.
- Recorder cleanup ran inside the drivers (`absence check … trust entries under root=0`); leftover scratch dirs and one stale `~/.claude.json` key from the timeout-killed launch were removed by hand — all consumer roots and trust keys are gone.

## Proofs on head 5f7355ba3

- `check sweep-write-satellite3: 0` — 383 pass over write-satellite-content, write-satellite-batch, write-review-copy test dirs.
- `check spine-satellite2: 0` — 17 satellite-filtered spine tests incl. (g) topic-facts write stage and (i) post-review binding resolution.
- `check spine-full: 0` — all 185 spine tests.
- `check typecheck: 0` — `tsc --noEmit -p tsconfig.hooks.json`.
- `check cheap: 0` and `akrogon verify` → `verify leaf 5f7355ba3: green` (receipt `check-cheap-1792776185661-2246408.log`).

Test corrections on the way (each with `Test-Change:` trailers): recorded verify test copies the seed `00-network/topic-facts.json` so the bound id resolves; two link-order anchor constants match the re-recorded pages.

## Criterion notes

- Criterion 7's review evidence: the recorded reviewer dropped the planted CDC overstatement citing `topic_facts f18da18711d0fe8f` by id (log.md row) and kept the bound sentence and its `topic_bindings` — spine (i) and the 6/6 plants prove it.
- `brief_miss` coverage moved from the article to the about body for the reasons above; the kind is still exercised end-to-end (section removed → restored as its own `##` → logged row quoting 'research').

## Slot B check.repair — 2026-10-23

Starting reviewed head `cf0dcce36`. F1 rule repaired in `2fa2ef683`, fresh writer recorded in `601d2b39c` by the planned recorder on those instructions. One sonnet-5-5/high launch, session `97da9538-89be-4326-b194-32236e2b20cf`, $0.5177221, assembly/finalize/verify passed, scratch and trust keys verified absent. `check repair-b-f1-writer1: 0 implementation/check-repair-b-f1-writer1-1792776634507-2265355.log`. Four doc cases pass (`check repair-b-f1-doc2: 0 implementation/check-repair-b-f1-doc2-1792776489048-2266088.log`).

Acceptance remains red: spine 183/185 (`check repair-b-f1-spine: 1 implementation/check-repair-b-f1-spine-1792776653948-2283075.log`) because review plant anchors refer to old writer wording, satellite sweep 382/383 (`check repair-b-f1-sweep: 1 implementation/check-repair-b-f1-sweep-1792776678030-2285792.log`) because recorded-link expectations refer to old anchors. These existing expectation corrections, the consequent satellite review re-recording, and F2's diagnostic proof correction are handed to A. See review-B.md Handed to A. The old review recording is stale after F1 and cannot count as current proof. No merge readiness is claimed.

Final committed head `601d2b39ccff732521efa0bac5ac0d8eb63bddb8`: `akrogon verify` green, `verify cheap: 0 implementation/check-cheap-1792776768720-2294663.log` (read back with akrogon log). `check repair-b-final-status: 0 implementation/check-repair-b-final-status-1792776758483-2297300.log` confirms a clean worktree and no whitespace errors. This check receipt does not replace the red acceptance proofs above. Handing to A through check.fix.

## check.fix pass (slot A)

Reviewed head `cf0dcce36` → handed-off head `5847d6ee0` after rebase onto `origin/main` (`ebd5e74a7`). Prior reviewed base `7c50c1216`; base now `ebd5e74a7`.

### F1 (instruction fixed by B at `2fa2ef683`, proof completed here)

- `5c3985e6c` — plants re-anchored to B's F1 writer recording `601d2b39c` (`sense`→questions bullet, `unsupported_claim`→routes paragraph end, `repeated_passage`→routes sentence, `wrong_voice`→opening disclaimer tail, `brief_miss`→about's new 'How it researches' text); link-order constants match the re-recorded anchors. `Test-Change:` per file.
- `f6a0f98d2` — `capture-review.ts --case record --lanes satellite`, attempt 1 on revised inputs, opus-5-5/medium, $0.68: 6/6 plants, 6/6 edits; the CDC overstatement dropped against `topic_facts f18da18711d0fe8f`; 'How it researches' restored and logged. `check fix-review-record: 0` (`implementation/check-fix-review-record-1792777011487-2306590.log`). Scratch dir removed, trust keys 0.
- Proofs: `check fix-spine: 0` (185 pass), `check fix-sweep2: 0` (383 pass).

### F2 (plan correction + diagnostic)

- plan.md D2 corrected: both binding throws now specify `<fact_id>: <passage>` (the criterion-2 naming requirement); repair-bullet signatures updated to match.
- `d77838dd7` — `TOPIC_BINDING_UNKNOWN_FACT` carries the binding's passage verbatim; `5c3985e6c` + `5847d6ee0` correct the contract/assembly expectations (first correction's `\.` anchor was wrong against a passage with no trailing period — the verbatim passage is what the throw prints).
- Proofs: same sweep/spine runs above; `check fix-sweep: 1` kept as the red run of the first wrong correction.

### Gate

`akrogon verify` on `5847d6ee0`: `verify leaf 5847d6ee0d0e3d460a07df1fa8cf6dd4d0f0dffd: green` (receipt `implementation/check-cheap-1792777085248-2315559.log`).

## Merge red handoff — 2026-10-23

Attempt `4a9fdf69-33e7-40ce-878d-e3fe51f238b3`, rejected verify run `686301be-cf17-4bae-a42f-c1eb09955e94`. Rebase target/base `ebd5e74a781fbcd527742c82c00906c37f192e26`; tested head `40f7a033aac202c17caa13e3f17de9dbefc11ae7`; tree `b9e1854ce4b63a072b0e0eb61c2451433bdaf74f`. The applied top is unchanged and the worktree is clean. Nothing was pushed or edited in the worktree by B.

The command-owned land run invoked `akrogon verify --attempt 4a9fdf69-33e7-40ce-878d-e3fe51f238b3`. Its receipt records the failing configured command exactly as `bun run framework:verify` (exit 1), under the configured setup/own-modules wrapper. Full log: `implementation/check-verify-1792777656586-2328152.log`, read with akrogon log. The cheap stage passed, but hooks:selftest and test:satellite-network exposed four failures beyond the earlier scoped proofs. This supersedes merge readiness from the review receipt.

### Failures requiring A

- M1: `.claude/hooks/tests/review-copy-edit.test.ts:140` and `:149`, satellite “unchanged copy and a prose-only edit are clean” and “a structural break yields a finding”. Both stop at applyEdit's `text.includes(edit.from)` assertion, expected true, received false. The case copies this leaf's re-recorded writer fixture, but its prose and sentinel edit anchors still quote the old home body. The current home body uses third-person wording and a new sentence around the same sentinel. Update the edit inputs from the real recording while retaining the prose-only success and sentinel-removal refusal outcomes.
- M2: `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts:326`, “edited body blocks assemble, refreshed evidence converges, finalize and verify pass”. The same obsolete first-person sentence is absent from the re-recorded review-before home body, so the precondition fails before exercising the edit/rebind flow. Update the input anchor from the real recording and keep all convergence/verify assertions.
- M3: `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts:408`, “assembled pages and evidence drafts are byte-identical to the pre-extraction assembler”. The diff is the new schema-permitted `topic_bindings: []` in evidence from this leaf's assembly change. The test compares against assembler commit c13538d8c, predating this feature, so its exact historical-evidence expectation is outdated for the intentionally added field. A must reconcile that expectation against the brief's topic-binding evidence outcome while retaining the body/link binding parity regression proof.

These failures are caused by the leaf: its writer/review fixture replacements and finalEvidence's new topic_bindings field. They are not unrelated known-red failures. No unchanged-head retry or base comparison is warranted under the cause gate. B makes no test expectation correction at merge. All three items go to A under the explicit merge-skill exception, rather than changing fixtures or weakening assertions here. No new machinery, live action or operator authorization is needed.

Evidence: `check merge-b-red-receipt: 0 implementation/check-merge-b-red-receipt-1792777707017-2565035.log` locates the exact rejected receipt; `check merge-b-failure-source: 0 implementation/check-merge-b-failure-source-1792777722739-2565570.log` traces the affected producers in the leaf diff; `check merge-b-failing-inputs: 0 implementation/check-merge-b-failing-inputs-1792777737308-2566426.log` records the old edit anchors, current real fixture prose and parity comparison. Full failing command output is preserved in the rejected log above.

After correction, A must record the red-before/green-after proof as applicable, then rerun the rejected `bun run framework:verify` command through the required check.fix path, recording command/arguments, base, head and result in implementation/report.md. B's subsequent review must check that evidence before another merge attempt.

## check.fix pass 2 (slot A) — merge-red corrections M1–M3

B's merge attempt `4a9fdf69-33e7-40ce-878d-e3fe51f238b3` rejected `bun run framework:verify` (rejected receipt `686301be-cf17-4bae-a42f-c1eb09955e94`) on three leaf-caused failures. Base `ebd5e74a7`; handed-off head `c4e57a6d6`.

- Red-before: `check fix2-red: 1` (`implementation/check-fix2-red-1792777807328-2568461.log`) — 4 fails matching M1 (review-copy-edit ×2), M2 (rework-content-review), M3 (body-binding parity) on head `40f7a033a`.
- `c4e57a6d6` — M1: satellite `from` anchors re-pointed to the re-recorded home body's third-person sentences (prose edit stays prose-only; break still drops the `[[BODY_LINK_HOST]]` sentinel → `link_sentinel_changed` outcome retained). M2: same obsolete needle updated; precondition, convergence and verify assertions unchanged. M3: parity test pins `topic_bindings: []` as the new field and compares every other evidence field plus the page byte-identically to the pre-extraction baseline.
- Green-after: `check fix2-green: 0` — all 19 tests pass (`implementation/check-fix2-green-1792777837971-2569553.log`).
- Rejected command rerun: `check fix2-verify: 0` — `bun run framework:verify`, base `ebd5e74a7`, head `c4e57a6d6`, exit 0 (`implementation/check-fix2-verify-1792778220418-2570310.log`). Command and arguments identical to the rejected run. `akrogon verify` on `c4e57a6d6`: `verify leaf c4e57a6d649fb21aa3631d7deea74a79eec37952: green` (`implementation/check-cheap-1792778262593-2801385.log`).
