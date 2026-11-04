# Review A: optional-evidence-ids

Base `96998448` → reviewed head `a040964c` (4 commits: `eced2298`, `97214aa4`, `cb14b760`, `a040964c`).

## Diff judgment

- `page-evidence.schema.json` + `weave-manifest.schema.json`: `session_id`/`tool_use_id` removed from `required` at every level the brief names (draft root, `generation`, each `anchor_judgment` in both files); property declarations, `minLength: 1` and `additionalProperties: false` untouched. Matches D1 exactly.
- `assemble-page.ts`: `EvidenceDraft`/`ManifestPageRow.generation` ids optional; stamp spreads each id independently only when `draft.<id> !== undefined` (D2/D7). A `null` or `""` draft id fails `minLength`/type at the same gate as before — not widened.
- `content-weaver-contract.ts` `AnchorJudgment`, `finalize-network.ts` `EvidenceDoc.generation`/`ManifestPage.generation`, `update-units.ts` `ChoiceFile`: `?` added, matching the schema boundary (D3). Live-read check: only `generation.body_sha256` is consumed downstream (`finalize-network.ts:309`, `verify-network.ts:580`, `body-binding.ts`); `isValidChoiceFile` never read the ids, so loosening `ChoiceFile` is type-honesty, no behavior change.
- Five instruction files: asks removed verbatim per D4. Residual `SKILL.md:92` names the ids as copied output — factual, not an ask; judged acceptable under criterion 4's wording.
- `contract-test.ts` (D5): `generation`/`anchor_judgment` id assertions relaxed to present-means-non-empty — correct for a loosened contract; recorded fixture content still carries ids so nothing loses coverage today.
- Doc check: `write-satellite-content/SKILL.md` and skill `AREA.md` name no id claims; `learnings` untouched; no `AREA.md` in the diff. Only other doc holding the id phrase is the D6 out-of-scope file — see N1.

## Test judgment

- C1/C3 test removes ids at all three levels and asserts `ASSEMBLY_OK`, schema validation, and `not.toHaveProperty` on evidence + manifest generation and judgments. Red-first proven at planning (`ASSEMBLY_EVIDENCE_SCHEMA_INVALID` naming all three levels) and by TB1 (always-stamp fails `toHaveProperty`).
- C2 proves the old-file leg on real recorded artifacts: all four `fixture-network/sites/*/04-content/weave-manifest.json` (stamped `write-satellite-batch-b1` ids — the #519 population) plus recorded evidence drafts, with present-id assertions preventing silent weakening; TB2 (property deletion) fails on `additionalProperties` as the brief predicts. AC6.1/AC5.2 extensions assert id round-trip through finalize and the stamp — the byte-identical leg.
- Tests committed before product code with correct `Test-Change` trailers (B's lane to list; confirmed present on both test commits).
- No planned test skipped or filtered; report runs them under the exact commands `plan.md` names on head `a040964c`.

## Verification evidence

- `akrogon verify` green on `a040964c` (fresh checkout; `test:satellite-fixture-network` inside, covering recorded-content byte-identity).
- Criterion proofs green on head: `check c1-idless-assemble: 0`, `check c2-idc-fixtures: 0`, `check c2-idc-finalize: 0`, `check c2-idc-evidence: 0`, `check c4-id-asks-gone: 0` (implementation logs).
- `bun run skills:typecheck` clean on the lane.

## Findings

### Nits

- **N1** — `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:20` still tells workers to "Set `session_id` and `tool_use_id` to this review session's own." Concern: same ask-shape the leaf removes elsewhere. Deferred because: the file sits outside criterion 4's named list (plan D6 recorded it deliberately); the review-edit lane can plausibly supply real provenance (it edits an existing session's draft), so the instruction is not a false contract claim; and a draft-carrying id still validates under the loosened schema, so no acceptance path rejects it. Promotes to a Fix if evidence shows that lane's workers fabricate ids rather than write real ones, or a consumer starts reading the fields.

## Verdict

`nits` — implementation matches plan and locked design; all four done-criteria proven on the head; only the deferred out-of-scope doc note remains.
