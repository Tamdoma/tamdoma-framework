# Review A — client-voice-spine-trim (initial, blind)

Reviewed: base `2aa27fdba9`, head `04196439738c2d12b383c22565c30bf9fe646105` (4 leaf commits). Reviewer ran no product-code edits; verification reads and one read-only spot-check run only.

## Verification evidence

- Wave-3 diff read in full: exactly the 12 ledgered cases removed (4 transcript scans, 3 retiredNameHits self-tests + helper, 5 meta-shape cases), orphaned helpers removed with them (RETIRED_PHRASES/ACRONYMS, webForbidden, escapeWebToken, dispatchText, transcriptText memo, VerifyMeta, escapeRegExp/pathTokens/wordTokens/forbidden chains). Zero asserts removed or weakened inside any kept case — every kept case body is byte-identical to base. The ecommerce meta/tier case retained per the recorded escape clause; the clause's reasoning (tier half is a tierCheck recording-integrity verdict, same class kept in every other lane) is correct on inspection — the plan's own drop rationale contradicted the lane-consistency principle it applied elsewhere, and the implementer's reading is the better one.
- Nothing outside scope touched: `git diff --name-only 2aa27fdba9 HEAD` filtered — zero files outside the two spine test files and the fixture folder. Adaptations test file untouched (all 4 cases kept, as planned).
- Reader-suite compare independently regenerated from the surviving per-file logs (`/tmp/akr-baseline-before` vs `/tmp/akr-readers-after2`): exit codes identical, per-file pass/fail/expect counts identical across all 32 non-spine readers. T3 deletion run confirmed.
- Red-proof logs: all 10 `impl-red-*` logs present under `implementation/`, each containing exactly the `(fail)` line the report names. Reverts verified live: working tree clean, no `claude-haiku` in the prep transcript, no injected h1 in satellite original bodies, ecommerce good dispositions all `complete`, diff.txt free of the stale line.
- T4 byte-check re-run against the true base `2aa27fdba9` (the report's check used the pre-rebase base `4726897681`; verified `4726897681` is a direct ancestor of `2aa27fdba9` and main touched none of the protected paths in between, so the checks are equivalent, but the re-run settles it): zero diff over capture-website.ts, website/business, website/inputs, ecommerce/{business,inputs,records,pages}, research-after.md, scripts/fixtures, operator-values, landing-inputs. CLEAN.
- Compaction output inspected directly: entry types reduced to user/assistant/hook-attachments, bookkeeping keys gone, trim markers present (423 lines), 75 oversized untrimmed tool_results preserved under the numbered-lines exemption — matching the claimed contract. `apiBlockIndex`/`requestRef` keys survive though no reader uses them; harmless bytes, not a defect.
- T5 spot check on the reviewed head: `review-a-spotcheck` — the 3 spine-start validator cases pass. Suite totals match the report (193 pass / 1842 expect / 0 skip in `impl-final-spine` and `impl-refresh-spine`; zero `test.skip`/`todo`/`if` in both spine files, confirmed by grep).
- Stamp audit re-derived shape matches the report: the single gap `landing/execution-missing/meta.json` missing `model` is structurally correct (no session launches; `sessions: []`); correct to ledger unpatched.
- `akrogon verify` receipt green on head `0419643973` (check-cheap log in the leaf folder).
- Deletion targets verified unread: `landing/research/` written-only by capture-landing `--case research` (the case's outputs are proven live per-run by capture-landing's own exit status; nothing reads the tree back), `research/*/artifacts/` copied by capture-research at record time but read by no read path (corpus scan zero references confirmed independently). No README or doc contains a dead pointer to either tree (grepped all fixture READMEs).
- Docs: no documented behavior changed — the leaf touches test data and test cases only. AREA.md: none in the diff.

## Judgment per done-criterion

- T1: holds, with Nit N1. All matrix rows except stage 1 carry demonstrated red runs or permanent in-test broken-input proofs.
- T2: holds. Before/after counts differ exactly by the ledgered 12 (205→193 including the plan-time 3); zero skips in both runs; kept-case bodies byte-identical.
- T3: holds. Deletion run identical across the reader suite (independently regenerated); zero files over 512 KB; duplicate sweep finding (no removable duplicates — all copies are chain-consumed) is consistent with the chain structure.
- T4: holds, confirmed against the true base.
- T5: holds. Validator describe committed and green on the reviewed head; stamp audit 37/38 with the one structural gap ledgered verbatim; validator gaps ledgered with the replay-internal justification, which is sound — the spine replays those inputs through the real pipeline every run.

## Findings

No Fixes.

### Nits

**N1 — stage-1 write-gate red proof: the D9 "plus break" item was neither run nor ledgered.** The plan's stage-1 matrix row reads "plus break: remove the gate call in `pretool-skill.ts` locally, expect stage 1 red, revert" and "every row above gets at least one demonstrated red". The implementer ran no stage-1 break and recorded no deviation, and the report's T1 section does not mention the stage-1 outcome class at all — the table and the in-test list skip it. Deferred rather than blocking because the planner's own row text accepts the in-test negative cases as the verdict, and the stage-1 suite is a live in-process hook test whose positive case (declared write opens) and negative case (undeclared write refused) cannot both pass vacuously: removing the gate turns the refusal case red by construction, so the outcome's protection does not depend on the missing demonstration. Promoted to a Fix if either stage-1 case is ever weakened or removed, because the class then loses its only proof with no recorded demonstration behind it.

**N2 — the dropped local capture-metadata case silently took one non-stamp assertion with it.** `expect(fs.existsSync(path.join(LOCAL_REC, 'original'))).toBe(false)` — the only assertion that no post-capture original snapshot exists for the local recording — is not a stamp-shape fact the T5 audit reads; the audit reads stamp fields, not sibling-tree absence. Coverage of post-capture edits survives transitively (byte-identity s1/s2/s3 and allocation equality go red on tampered content), so no consequence today. Promoted to a Fix if a realistic post-capture edit path appears that the behavioral cases do not catch — at that point the direct guard is the missing test.

## Operator actions

None. No paid or covered operation was launched or needed; the leaf is pure replay as designed.
