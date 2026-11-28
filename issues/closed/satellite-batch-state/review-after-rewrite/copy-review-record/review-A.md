# Review A: copy-review-record (initial, blind)

Base `32ce6d03d3`, reviewed head `4ae58c2910`. Diff: 9 files, +971/-11 — the planned test commit, satellite `--units`/scope/hash support in `check-review-edit.ts`, the seal CLI, the record schema, the reader, and the three docs. `implementation/report.md` read; `plan.md` (no implementation-notes additions), `brief.md`, `design.md` read.

## Verification evidence

- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` on the reviewed head: 23 pass 0 fail — `implementation/check-proof-rebased-review-copy-edit-1795565650245-2219755.log` (read back: every named test passes, including all 10 seal/reader cases).
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` on the reviewed head: 6 pass 0 fail — `implementation/check-proof-rebased-selection-1795565651522-2222643.log`.
- `akrogon verify` green on the tree-identical head, receipt `8794108a-e4fd-43ba-a34d-8a5af6246578` — cheap exit 0, `implementation/check-cheap-1795565676010-2223767.log`. The verify ran before the trailer-only reword of the Test-Change commit message; the reword changed no file content, so the receipt's tree match is sound evidence, and the exact-path trailer form the reword introduced satisfies the citation rule on its face.
- `checks` lane green after the `refuse` repair; the earlier red (`skills:typecheck` TS2454) has its cause inside the leaf's diff and was repaired, so no known-red judgment is needed.
- No paid sessions, no credentials, no covered operations; `akrogon status` shows no env requirements for this leaf.

## Judged items

- D1 schema: exact — const `1.0.0`, sha256 pattern, minLength strings, additionalProperties false throughout, sibling header convention. Confirmed.
- D2/D3 seal: order of operations correct — record presence, then `check_failed` (real subprocess check, `--units` re-passed from the record `scope`), `review_log_not_done` through `parseLogFacts` only (no second contract), `scope_mismatch` as sets with both-absent meaning whole lane, `evidence_check_failed` per in-scope page with null hash producing `page_unreadable`, merge write through `writeJsonAtomic` schema-validated, nothing written before every gate passes. Hashes taken from disk at seal time (R2/R5). Refusal test cases each violate exactly one condition against the criterion-1 passing baseline — the discriminating construction the plan's condition checks require.
- D4 reader: sync, mirrors the `staleBodyBindings` walk, absent file → no-record (never all-due, the rejected 4b), corrupt or schema-invalid record throws, unreadable page is due (fail closed), body-hash only so meta-description-only edits never flag. The test's case (b) reassembles through real assemble, which rebinds evidence and manifest, so the pass can only come from comparing the page file's body hash — the discriminating condition holds.
- D5/D6 units/scope/hashes: ids split at the first slash, resolution requires body file plus weave-manifest row and is read only when `--units` is given, scan unfiltered, `body_sha256` over raw bytes (`sha256`, never `pageBodySha256` — the plan's reasoning about `FRONTMATTER_NOT_FOUND` verified in the helper), out-of-scope-only hash compare yielding `body_changed_outside_scope`, in-scope prose edits clean, legacy records without `body_sha256` skipped, unscoped records compare exactly as before. Website/landing/pitch lanes untouched and their 8 pre-existing tests stay green.
- D7 docs: `lanes/satellite.md` passes `--units` at record and check when `inputs.unit_ids` is set and adds the seal as the Exit's last step with the refusal/no-record sentences; `SKILL.md` `unit_ids` covers both routes; `quickref.md` names the byte-wise out-of-scope compare in the existing sentence. Checked against the implemented behavior — accurate.
- Test-Change trailer (one, in `f651bab814`): the duplicated `runMain` import in the planning test commit, removed with no assertion changed. The correction is a compile defect fix, not a weakened expectation; verified the import was genuinely duplicated and the removal is the whole diff of that file across the leaf.
- The `refuse` arrow-to-declaration repair (`4ae58c2910`): one function shape change, typecheck green after; behavior identical (stderr line, exit 1).
- Report accuracy: worker returns, wave grouping revision, wall times, known limitations all consistent with the artifacts I read; the "A revised the plan's wave grouping" note is accurate (plan.md itself was not edited — the regrouping is reported, not planned, which the implement protocol permits A to do by grouping from the sub-brief records).
- No AREA.md appears in the diff; no human doc under `docs/` describes this behavior (plan confirms none references the review-edit check or the satellite review lane); no lesson lines are touched. Documented behavior changed only in the three agent docs the diff itself updates, and those match the implementation.

## Fixes

None.

## Nits

- N1: `record --units` writes `scope` as `[...ids].sort()` without deduplication, where plan D6 says "the sorted deduplicated unit ids". Reproduction: `record satellite --units site-1/a,site-1/a` stores `['site-1/a','site-1/a']`. No consequence today: the scan, the compare, the check-time equality test and the seal's scope matching are all set-semantics, so a duplicated scope behaves identically to a deduplicated one, and the dispatcher never emits duplicate ids. Deferred because no behavior differs on any real input. Evidence that would promote it: a consumer comparing scopes order- or multiplicity-sensitively.
- N2: `check --units` validates ids against the filesystem before comparing scope equality, so if a reviewed unit's body file or manifest row disappears mid-review (a review that deletes or renames a unit), the check throws a validation error instead of reporting the state through findings. Deferred: a satellite review that deletes a body's unit while its manifest row persists is a contradictory mid-state no lane flow produces today; worker U1 reported this same limitation and A accepted it. Evidence that would promote it: a real review flow that legitimately removes a unit.
- N3: the `COPY_REVIEW_NO_RECORD` constant text reads `COPY_REVIEW_NO_RECORD no copy review record exists and nothing was checked`, slightly different from plan D4's parenthetical wording and without the network path the parenthetical shows. No consequence today: proofs assert containment of the marker, and the R3/sibling consumers in `verify-reviews-repairs` will match the exported constant rather than the sentence. Evidence that would promote it: a consumer matching literal text.

## Verdict

nits
