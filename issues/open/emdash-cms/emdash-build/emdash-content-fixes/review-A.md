# Review A: emdash-content-fixes (initial)

Base: `27827b928e2781cbdd8afd4a8c354464123a72a9`
Reviewed head: `f0d5023ad6cfd22ebf9fb978dc67c34f1c929275`
Mode: blind initial review (no peer contact). No AREA.md in the diff. No lesson claims in the report to check.

## Verification evidence

Read in full: `content-update.ts` (937 lines), `run-content-fix-apply.ts`, `run-content-fix-plan.ts` arg/validation/catch paths, `verify-content-fix-receipt.ts` (rule + self-test), spine stage 3, all four new test files' names/assertions, all criterion-6 prose edits, SKILL.md routes/catalog, quickref additions, package script, spine.test.ts diff, route-fidelity comment.

Ran (cheap, static): `overrideLock` in scripts (clean), `published_at|publishedAt` in new scripts (clean), `/admin/` in new scripts (clean; hits are pre-existing L7 files), token-print grep (clean), C6 doc grep (9/9 paths), skills:scan/contracts/parity/typecheck evidence from the implement report (no code change since, so no reruns per the rerun rule).

Cross-checked against EmDash 1.0.1 source: SEO upsert merges per-field (COALESCE, no wipe on partial PUT); live block data keys are snake_case via L7 `toFieldSlug`, matching the leaf's `parseFieldPath` conversion; `supports` gating explains the disclosed one-flag test deviation.

Doc pages for changed behavior: REST update mode (new subroutine docs), halt-to-branch (apply-change.md updated), receipt rule (verifier + remediation-coverage reference), routes (SKILL.md), codes (quickref, one wrong code, see N1). No documented behavior changed without its page updated.

## Findings

### F1 (Fix): apply CLI records applied without checking proof outcome, and the receipt cannot represent a failed proof

`run-content-fix-apply.ts` calls `proveServedPage` but never reads `proof.ok`; it unconditionally pushes `status: "applied"` with a `servedPageCheck` carrying only url/present/absent/cfCacheStatus/age. `verifyContentFixReceipt` checks the check's presence and shape only. A failed served-page proof therefore yields applied + `receipt: ok`, accepted as proof by `remediation-coverage.md`. Nothing in the flow test asserts proof outcome (it asserts check presence/shape plus separately fetched page content).

- Realistic source: deployed edge-cache lag past the 30 s apply timeout on L8's live launch path (first-boot check 4 and acceptance call these functions), or EmDashHead-owned output lag, which the locked design documents as a case where `proveServedPage` fails. Traced: `proveServedPage` returns `ok:false` → CLI records applied → verifier passes on presence → remediation-coverage accepts.
- Consequence today: false applied evidence; the operator believes the served page changed when it didn't. This is the exact failure the receipt rule exists to prevent.
- Criterion/gap: gap in the C4/C5 evidence chain. C4's enumerated fail modes do not cover a failed proof, and no criterion mandates proof-failure behavior — while spine stage 3 in this same diff throws `SPINE_FAILED` when `proof.ok !== true`. The CLI, the production path every consumer doc routes through, diverges from that fail-loud semantic.
- Repair direction: record the proof outcome in `servedPageCheck` and fail loudly (CLI exits non-zero after writing the receipt, and/or the verifier rejects failed proofs; spine constructs the same literal and must move with it). Needs a fail-first test, e.g. apply CLI against a stub EmDash whose served page never changes asserting loud failure rather than applied-plus-pass.

### N1 (Nit): quickref documents a nonexistent failure code

`kit/quickref.md` line 68 claims `CONTENT_UPDATE_FAILED` on transport errors; the string appears nowhere in code or tests. Real codes are `EMDASH_REQUEST_FAILED` and `EMDASH_ENVELOPE_DRIFT`. Repro: `grep -rn CONTENT_UPDATE_FAILED` across the skill (zero hits). Deferred because no criterion names quickref codes and the consequence is triage confusion that a code search immediately corrects. Promotes to Fix if any consumer (L8 runbook, gate) branches on the documented code.

### N2 (Nit): cross-skill prose cites bare `scripts/` paths

The EmDash-branch paragraphs in dev-build-astro, write-content, test-verify, and technical-seo-fix.md cite `scripts/run-content-fix-plan.ts` without the `dev-build-emdash/` prefix, ambiguous from other skills' directories. Deferred because the filename is repo-unique and a misresolution fails fast. Promotes if a run ever executes the wrong script through such a path (none exists today).

### N3 (Nit): `proofStrings` duplicated in apply CLI and spine.ts

Identical 7-line pure function in two files. Deferred because the copies agree today. Promotes on any drift between them.

## Verdict

`fix` (F1 blocks; N1-N3 ride only if touched incidentally by the repair).
