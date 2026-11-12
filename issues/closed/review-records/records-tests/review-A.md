# Review A: records-tests

- Base: `25b9ba5ad3` (origin/main at review time; branch is 4 behind on unrelated drop-bun-pin commits, diff unaffected)
- Reviewed head: `26510a19b`
- Diff scope: `.claude/skills/_shared/libraries/satellite-review-records.test.ts` only (+63/−224)

## Verification evidence

- Criterion proof rerun on reviewed head: `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` → exit 0, 32 pass / 0 fail (`check review-records-suite-final: 0`, `implementation/check-review-records-suite-final-1794486353793-984264.log`).
- `akrogon verify` green on `26510a19b` (A's run at implement end; no diff since — no rerun needed).
- Planning reds recorded for each new case's violation: `red-package-guard` (2 fails), `red-schema-additional` (1), `red-assignment-kind` (1) — consistent with the plan's condition checks.
- `Test-Change:` trailer present on `26510a19b`, cites each deletion reason (dcf95e7bf8) and each added case.

## Judgment against criteria

- **Criterion 1** met: suite exits 0 by path at leaf head; the only `p2`/`assignment` occurrences left are rejection expectations (`writeSiteReview` refuses a `p2` record via the schema's `additionalProperties: false`; `parseSiteReviewValue` refuses `kind: "assignment"` as unknown) — no case expects acceptance. Confirmed by diff inspection and the green run.
- **Criterion 2** met: report names every deleted case with reason dcf95e7bf8; surviving behaviors (own-hash freshness over build/dist/capture for pass and fail, async and sync; packaged-site freshness bound/drift/unbound; round-trips; unknown-kind and field rejections; envelope parse) all keep passing cases. The `p2[0].page_kind` rejection moved to the write-schema boundary, now covered by the `p2` refusal case — no coverage silently dropped.
- Design questions answered: assignment cases collapsed to one kind-named refusal (D2); no `profile` survives under another name — `SiteReview` carries none (D3's note checked against the production type).
- Exclusions held: no change to `satellite-review-records.ts`, schema, writer, or `package.json`.

## Findings

### Fixes

None.

### Nits

- **N1**: `writeSiteReview refuses a record carrying the removed p2 field` asserts `rejects.toThrow("schema validation failed")`, coupling to `writeJsonAtomic`'s error wording. Deferred because: the text is emitted by a dependency the leaf does not own and the wording is stable today; a reword would fail loudly and the repair is mechanical. Promotes to a Fix only if `atomic-write` renames its error prefix while this assertion must keep guarding the schema rejection specifically.
- **N2**: `envelope` fixture's `p2_coverage` name could read as related to the removed record `p2` field; kept correctly as it is the envelope's own contract (`parseReviewEnvelope`). Noted only to confirm it was checked, not a defect.

### Operator actions

None.

## Verdict

`nits` — criteria proven on the reviewed head, deletions all carry the dcf95e7bf8 reason, no defect with a realistic source found.
