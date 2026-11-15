# Design: rubric-content-pin

## Binding decisions, verbatim

From issues/chart/mirrored-seeds-617-630/forks/test-portability.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q4 (a). One exported pure function returns the git blob id of bytes (sha1 of `blob <len>\0` + bytes). `run-unit-outcome-proof.ts` `runKind` computes `rubric_blob` from the consumer's rubric immediately before launch and writes it into `evidence.json` (B's correction). The pin test compares `rubric_blob` with the current rubric's id and stops resolving commits; `source_revision` and `re_derived` stay provenance. The four rendered-review recordings get `c3b6e4e18895dad26b9838b61fb03c225b0f9c43`, which asserts what their `re_derived` already claims (blob at `97d9a9ebb51d` equals HEAD's; each `re_derived.reason` argues per case, C). Failure text tells an author to re-derive and update `rubric_blob`. Reason: 7a, 1a. Rejected (b) still absent in depth-1 clones and every rebase re-binds; (c) paid, bytes unchanged. No dissent.

Carried session signposts (issues/chart/form-delivery/forks/signposts.md): 1a remove the whole class first; 5a outside behavior by recorded real replies; 7a one named record per internal fact.

Excluded here: wiring `check-unit-outcome-proof.test.ts` into a configured `package.json` script is a change to what blocks and a pending needs row (CHART.md Off route). This leaf does not add it to any script. Other questions: update-fixture-portability, print-plan-dirty-tree, test-path-fixes.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here: no fresh model call. The recordings' rubric bytes are unchanged (P1), so the recorded output stays valid and is not re-recorded. The `rubric_blob` value is written into the committed recordings by hand once. This is metadata whose correctness the pin check itself verifies, not a hand-patch of model output. Criterion 1's proof is the existing pin test run in a depth-1 scratch clone. It fails today (P6) and must pass after the change. Criterion 2 is shown by a scratch byte flip in that clone. Criterion 4's driver write is proven without a session: `runKind` is exported and takes the launcher as a parameter defaulting to `launchSkillSession`; the proof calls it over a scratch consumer holding the rubric with a launcher that throws. `runKind` still writes `evidence.json` after a failed launch (the `launchSkillSession threw` path continues to the write), so that file must carry `rubric_blob`. This is an ordinary test seam, not machinery. The id function's agreement with `git hash-object --no-filters` is a unit check on fixed bytes.

## Leaf architecture

Owned surfaces:

- One exported function, `(bytes: Uint8Array) => string`: sha1 over `"blob " + bytes.length + "\0"` followed by the bytes, as lowercase hex. It lives in a module both `run-unit-outcome-proof.ts` and `check-unit-outcome-proof.test.ts` already import, or a small lib under `.claude/workflow/scripts/lib/` (the plan names it). P1 observed in-process `Bun.CryptoHasher('sha1')` over that framing equal to `git hash-object --no-filters` and `git rev-parse HEAD:<rubric>`.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` `runKind`: for the rendered-review kind, read `<consumerRoot>/.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` before `launchSkillSession({ ...launch, consumer: consumerRoot })`, keep the id, and add `rubric_blob` to the `evidence` object beside `source_revision`. `runKind` is the single writer of these `evidence.json` files (C, final check). `KINDS` holds `extraction-review`, `satellite-update` and `rendered-review`; the field is written only when `spec.kind === 'rendered-review'` (D). `runKind` becomes exported with an optional launcher parameter (default `launchSkillSession`); `main`'s call is unchanged.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`: the criterion 4 case (exported `runKind`, throwing launcher, scratch consumer). Test "recording revisions pin the current rubric": read `rubric_blob` from each recording's `evidence.json`, compare it with the id of the current rubric bytes, and stop spawning `git show`. The failure message names the case and says to re-derive and update `rubric_blob`. The comment above the test that tells authors to re-bind a revision changes to match.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15,photo-carry,nav-wrap}/recording/evidence.json`: add `rubric_blob`. `rendered-review/{stub,distinct-15,photo-carry,nav-wrap}/recording/README.md`, the four READMEs that mention `re_derived` (D), change where they tell authors how to satisfy the pin, to name `rubric_blob`.

States the change alters, and their consumers:

- `evidence.json` gains a field. Consumers that read `re_derived`: only `check-unit-outcome-proof.test.ts` (C, D). Open for the plan: grep for any schema or strict parser of these evidence files (an `additionalProperties: false` schema would need the field added).
- `re_derived` stays as provenance and is written by hand. No script writes it (A, B).

Not changed: the rubric file, `source_revision`, `re_derived`, the recorded model outputs, any `package.json` script.
