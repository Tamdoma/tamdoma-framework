# Sub-brief 5b: U5 completion — seal/evidence consistency + remaining insertions (wave 3, revised)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u5b
Creation commit: dd3fced36970cda5b07463f3bb1dad75ec7615ef
Owned paths: `.claude/workflow/scripts/run-satellite-update-replay.ts`, `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, `.claude/workflow/scripts/record-fixture-weave.ts`, `.claude/workflow/scripts/record-satellite-write-stage.ts`, `.claude/workflow/scripts/lib/skipped-review-seal.ts` (now co-owned — A landed the path fix; you own further fixes here), plus any test file the sweep proves needs a seal insertion.
PREREQUISITES already in your base: the U4 helper (path-fixed), U2's verify halt, U4's render halt and prep creation, the first-wave U5 insertions (both harnesses, client-voice-spine, verify-network).

## 1. Goal

Finish plan decisions D10/D14: every scripted network that cannot carry a real review seals its skipped review, and every test that runs prep-then-verify passes. Done-criteria 5 and 6. The first U5 worker's insertions landed; its run surfaced the blocking defect class you now own.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` passes fully — stdout contains `COPY_REVIEW_SEALED <n>` with n ≥ 1. Currently every test in it fails inside the seal with `COPY_REVIEW_SEAL_REFUSED evidence_check_failed <page> body_hash_mismatch,anchor_judgment_body_mismatch` at the weave-baseline seal (`record-fixture-weave.ts` line ~830).
2. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` passes fully.
3. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes fully.
4. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` passes fully (green already — keep it that way).
5. `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` passes fully (green already).
6. `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` passes fully.
7. `bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts` passes fully.
8. `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` passes fully.
9. Sweep-verified: `assemble-page.test.ts`, `no-test-respawn.test.ts`, `prepare-briefs-live-plan.test.ts`, `satellite-copy-refresh*` (if it exists under another name) — run each and either it passes or you insert the seal it needs. Any OTHER test file failing with `VERIFY_COPY_REVIEW_DUE` or `SATELLITE_COPY_REVIEW_DUE` in your sweep gets the same treatment. The design's real file list is editorial-identity-e2e, content-batch-negative, one-client-link-e2e-runner — the first brief's file names were wrong; trust the sweep, not names.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/workflow/scripts/lib/skipped-review-seal.ts` — the helper (path-fixed already).
- `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` — the proof chain: whole-lane scope when handoff/before carry no unit lists; `checkPageEvidence` per page; refusal `evidence_check_failed`.
- `.claude/workflow/scripts/record-fixture-weave.ts` — the evidence synthesis at ~line 800-825, the copy-back at ~1011, and both seal insertions.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — how real evidence stays bound to final bodies (the invariant the fixture consumer violates).
- The failure evidence: `implementation/check-sweep-recorder-1795576882122-1206858.log` in the leaf folder — the weave-baseline seal refusing on `site-2/leak-detection-services` with `body_hash_mismatch,anchor_judgment_body_mismatch`.

## 4. The core problem and your license

The skip seal runs the seal's full proof chain. At the insertion points the fixture consumer's evidence does not match its bodies: `checkPageEvidence` reports `body_hash_mismatch,anchor_judgment_body_mismatch`. In the REAL network this cannot happen — assemble-page binds evidence to final bodies and the review lane re-assembles anything it edits. The harness must satisfy the same invariant at seal time.

Your license, in order of preference:
1. BEST: fix the harness's evidence preparation so the invariant holds — e.g. `record-fixture-weave.ts`'s synthesis/copy logic produces evidence consistent with the bodies it plants, for named pages too. This is harness-internal repair, not an expectation change.
2. ACCEPTABLE: refresh evidence inside the harness at the insertion point through real machinery (e.g. the same synthesizeEvidence path the file already uses), where the harness can prove the bytes it plants are the intended final content.
3. FORBIDDEN: weakening the seal, the check, the helper's proof chain, or any test expectation. FORBIDDEN: writing copy-review entries directly anywhere. FORBIDDEN: scoping the seal away from pages whose evidence is stale (scope honestly or not at all).

If you find the invariant CANNOT hold at some insertion point because the harness content is genuinely mid-repair there, that insertion point is wrong per the design — the seal belongs where content is final (post-finalize, pre-verify). Evidence of that shape is a mismatch returned to A.

Test-file insertions: seal between finalize/prep-completion and the verify run, per test, using the network root that test builds. Negative tests (content-batch-negative): seal only in flows that expect verify to reach a non-review-due outcome; a test whose expected outcome IS the review-due halt needs no seal (none should exist — the halt is new). Judgment with evidence.

## 5. Do-not, reasons and exceptions

- No expectation changes in any test. Insertions and harness-internal repairs only. Your commit carries `Test-Change: <path> inserted skip-seal call(s) per leaf verify-reviews-repairs plan D14; no existing expectation changed` per test file touched.
- Do not touch `run-satellite-live-replay.ts`. Do not weaken the seal/proof chain (see section 4).
- Never run any `git stash` subcommand. To set work aside, commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: about 8-12 files, under 80 turns.

1. Investigate the weave-baseline evidence mismatch: read the copied evidence vs body for a failing page, understand which copy/synthesis step loses consistency, repair it per section 4. Run `akrogon run-check --name u5b-recorder -- bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` (criterion 1). This is the runtime proof of the whole chain.
2. Run spine and verify-network (criteria 2-3), fix what surfaces.
3. Insert seals into editorial-identity-e2e, content-batch-negative, one-client-link-e2e-runner as needed; run them (criteria 6-8).
4. Sweep the remaining candidates (criterion 9) plus `bun run hooks:typecheck`.
5. One commit with Test-Change trailers; return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u5b-recorder -- bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`
- `akrogon run-check --name u5b-spine -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts`
- `akrogon run-check --name u5b-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `akrogon run-check --name u5b-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u5b-render -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`
- `akrogon run-check --name u5b-editorial -- bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`
- `akrogon run-check --name u5b-batchneg -- bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`
- `akrogon run-check --name u5b-onelink -- bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`
- `akrogon run-check --name u5b-typecheck -- bun run hooks:typecheck`
- plus any sweep files, same pattern. Cite every `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Criteria 1-9 green with cited check lines. One commit with Test-Change trailers. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
