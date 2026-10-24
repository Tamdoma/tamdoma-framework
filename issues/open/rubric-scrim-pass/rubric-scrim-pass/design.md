# Design: rubric-scrim-pass

## Binding decisions, verbatim

From chart satellite-scrim-rule, fork scrim-rule (`issues/chart/satellite-scrim-rule/forks/scrim-rule.md`), picked by A under autopilot on 2026-10-24 (not operator words):

### Q1

(b). The P1 hero-background clause passes the opaque stamped surface pair, or the renderer's `.hero-scrim` with its black .65 backing and white foreground, only when the PNG shows all text clearly readable; every other translucent or non-pair surface fails. Reason: the scrim is one pinned value with a worst-case bound near 7:1, so the pass rests on a measured bound and the strict rule still catches anything else. Foreclosed: (a) removing the veto, which passes any future faint scrim on reviewer taste and brings back the #381 dependence (A,B,C); (c) a numeric composited rule, and C's `contrast_pairs` scrim pair, because compositing text over arbitrary photo pixels is a new producer and capture-contract change for a value the allowlist already pins. Binding: a done-criterion that the class the rubric names is the class `hero-photo.test.ts` and `isHeroScrimRgba` pin; both rendered-review recordings re-recorded under an operator-approved grant, read from the case set on disk.

### Q2

Section-background stays strict (opaque pair only), written as its own clause naming placement and surface together. Reason: the renderer already complies there. (A,B,C)

### Exclusions

Off route for this leaf: a `page_content` repair route for renderer defects (workflow scope); a measured composited scrim pair in `contrast_pairs` (new producer and capture-contract change). Renderer, styles and allowlist behavior are not changed.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the rubric is a model-facing input, so changing it requires fresh recordings of the stages that read it; the committed recordings are re-recorded through the existing recorder `run-unit-outcome-proof.ts` (existing machinery, no new runner) under grant G1, never hand-patched, and replayed by `check-unit-outcome-proof.test.ts` with the real evaluator. Writer and checker share one rule definition: the renderer (`render-page.ts`, `styles.ts`) and allowlist (`check-colour-allowlist.ts` `isHeroScrimRgba`) are the writer side and the rubric is the checker; the rubric's named class and value are a kept second statement because the reviewing model reads only the rubric, and done-criterion 2 is its agreement test, which reads both sources rather than a hand-copied list. Tests keep independent expected results. Stated as unproven: no committed case holds a `.hero-scrim` page, so the model's scrim pass is not exercised by a recording; adding such a case is a new recording outside grant G1. A live run is needed only for done-criterion 3.

## Leaf architecture

Owned surfaces: the rubric file named in done-criterion 1; one agreement test under `.claude/skills/dev-render-satellite/test/` (run by `test:render-satellite`); the two recording folders `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15}/recording`. No production export is added. (B,C)

- Rubric consumers: the rendered-review reviewer (via `test-rendered-satellite-batch` and `test-audit-satellite-network` dispatch) reads the bullet; `check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric" compares each recording's `evidence.json` `source_revision` copy of the rubric with the current bytes, so the rubric commit must land before re-recording and any later rubric edit (including a rebase that changes it) forces another re-record under the same attempt bound.
- Recorder: `run-unit-outcome-proof.ts` launches the top-level dispatcher with `--model claude-sonnet-5-5 --effort low` (dry-run, 2026-10-24) and the review child on claude-opus-5-5 (recorded evidence.json); `createAcceptanceConsumer` in `lib/context-acceptance-consumer.ts` refuses a dirty worktree (`DirtyWorktreeError`), checks trust of the fixed consumer folder `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, and rebuilds it under the `consumer.flock` lane lock. That folder and lock are the shared resource that forces the two re-records to run one after another.
- Agreement test: reads the class and rgba value from the rubric bullet text, checks that `tokensToStylesheet` output (`templates/styles.ts`, exported) carries a `.hero-scrim` rule with that backing and white foreground roles, and checks that the exported `checkStylesheet` (`scripts/check-colour-allowlist.ts`) returns no finding for that value on `.hero-scrim`, while the allowlist's in-file self-test (`test:renderer-colour`) already rejects other rgba values there. It uses only these existing exports; `isHeroScrimRgba` stays private. Expected values are the rubric's own text, never read from the implementation. (B,C)
- The case directories `{stub,distinct-15}/case` are not changed.
- Proof per criterion: 1 by the recordings in 3 (the reviewer reads the bullet); 2 by the agreement test, own-test form; 3 by `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts`, run directly because no package script runs it (checked 2026-10-24) (A), including "recording revisions pin the current rubric", which compares each recording's `source_revision` rubric with the current bytes. (B)
- Grant G1 counting, read strictly without widening: the ceiling of 5 top-level sessions is a hard cap over everything G1 covers, the charting proof call already used 1, so the leaf has at most 4 recorder sessions in total, rebase re-records included, and still at most 2 attempts per case. The nominal path uses 2. Reaching the cap or a case's second failed attempt is the stop line; a wider bound needs new operator approval. (C)
- Recorder environment: `lib/session-trace.ts` spawns `claude -p` with the inherited environment plus capture variables, so the leaf runs it with `ANTHROPIC_API_KEY` unset (the host environment has none, checked 2026-10-24) and the Claude Code login is the identity. Session timeout `SESSION_TIMEOUT_MS = 1_800_000` in the same file. (B)
