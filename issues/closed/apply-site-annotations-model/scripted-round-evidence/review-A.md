# Review A: scripted-round-evidence

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `bf140b325` — "Document scripted round evidence in apply-site-annotations and pin it in closure-proof tests"
Diff: 2 files, +143 (doc subsection +37, test describe block +106). Debate off; no positions/rebuttal artifacts expected.

## Verification evidence

- `bun test ./integrations/tests/lens-closure-proof.test.ts` — 55 pass, 0 fail (3 new tests in `Lens closure scripted round`).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `grep -c edit_evidence` on the doc: 4 → 7; new JSON keys limited to `id`, `fingerprint`, `disposition`, `applied_text`, `edit_evidence` (`paths`, `present`, `absent`).
- No `AREA.md` files in the diff; no area-file path check applies.

## Findings

None.

Checked against plan and live contracts:

- D1: `### Scripted rounds` sits at the end of Step 5, before `## Return`. No new manifest shape or fields.
- D2/D3: both worked entries use only existing keys. Content entry: `applied_text` equals the `present` member verbatim; `absent` is the pre-edit literal. Image entry: `applied_design` with distinct `src` literals, so the parse-time subsumption refusal (`parseEditEvidence`) is not triggered. `applied_design` correctly omits `applied_text` (required only for `applied_content`, `REQUIRED_FIELD_BY_DISPOSITION`).
- D4: all four scripted-round conditions stated and each already in the contract (atomic append Step 5, pre-mutation `absent` capture Step 3, build gate Step 4, `touched_files` bounded to the Astro root). Outside-root files named as outside the round.
- D5: verifier semantics match `verifyEditEvidence` (:380-413): `present` must occur in at least one listed path, `absent` in none. The every-rewritten-file consequence and the `touched_files` membership consequence match `assertEvidencePathShape` (:189-196).
- D6: positive fixture is one round, two entries (`applied_content` across `src/pages/index.astro`, `src/pages/about.astro`, `src/content/site.md`; `applied_design` image swap on `index.astro`), parsed by `parseAppliedAnnotationsManifest` and authorized by `authorizeClosure` against `observedMap`. No live resolve, no fetch mock. `paths` ⊆ `touched_files` holds; E4 reduces to the non-rendered requirement and is satisfied by construction.
- D7: both negative tests assert `LensClosureProofError.code` — `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT` (present literal in no listed path) and `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT` (absent literal surviving in one path). Both exercise the real verifier, no mock of the unit under test.
- D8: fingerprints computed inline via `annotationFingerprint` over same-named snapshot annotations; no new constants.
- Design exclusions respected: no change to `resolve.md`, the resolve runner, `closure-proof.ts`, round ownership, the hand-editing rule, or the served-surface check.
- Report accuracy: all claimed commands rerun green; known limitation (absent coverage bounded to listed `paths`) is stated in the doc per D5, consistent with the plan's open-limitation note.

## Verdict

ready

## Merge evidence (slot A, phase=merge)

- Remote state: `origin/main` = `d6e72a030` (the reviewed base); already an ancestor of HEAD `bf140b325`. No rebase needed.
- AKROGON_BASE after refresh: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` (unchanged).
- Checks (all configured, run in worktree):
  - `bun run hooks:parity` — 13 pass, 0 fail.
  - `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
  - `test` (parity + contracts) — ok.
  - `test_changed` (AKROGON_BASE guard + parity + contracts) — ok.
  - `bun run hooks:selftest` — 1429 pass, 0 fail across 98 files.
- Advisory: none configured.
