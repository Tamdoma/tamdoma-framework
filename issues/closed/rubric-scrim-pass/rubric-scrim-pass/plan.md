# Plan: rubric-scrim-pass

`debate: no` — direct synthesis from brief and design. Source fork: `issues/chart/satellite-scrim-rule/forks/scrim-rule.md` (Q1(b), Q2, exclusions adopted as binding).

## Decisions

- **D1.** Rewrite only the `Text over photos` bullet in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2 "Judge P1", currently line 66), as one bullet of separate clauses:
  (a) text over a `hero-background` photo passes on the opaque stamped pair — PNG shows the opaque `bg-surface-card` surface fully covering the text and the emitted markup carries that wrapper plus the surface's foreground roles as stamped in tokens `semantic.colors.<scheme>.surface_foreground`;
  (b) hero-background text also passes on the renderer's `.hero-scrim` (black `rgba(0,0,0,.65)` backing, white foreground), and this pass alone additionally requires the PNG to show all text clearly readable;
  (c) any other translucent or non-pair surface fails the page at that width;
  (d) text over a `section-background` photo passes only under (a)'s conditions, in a clause naming the placement and surface together.
  No other rubric line changes; no renderer, styles or allowlist change (design exclusions).
- **D2.** Criterion-2 proof is the committed agreement test `.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts` (committed at e47de6604, shown red before the rubric change). It takes the class and rgba from the rubric text, asserts `tokensToStylesheet` paints that class with that backing and white foreground, and asserts `checkStylesheet` accepts that pair while rejecting `rgba(1,2,3,.5)` on the same class. Expected values come from the rubric's own text. Allowlist-vs-stylesheet agreement for other values stays covered by the existing `test:renderer-colour` self-test; `isHeroScrimRgba` stays private.
- **D3.** Recording order is forced by machinery, not preference: `createAcceptanceConsumer` throws `DirtyWorktreeError` on a dirty source tree (`lib/context-acceptance-consumer.ts:323`) and each recorder run copies evidence into the worktree fixture dir, so the rubric lands in its own commit before any re-record, and each case's recording lands in its own commit before the next case runs. Order: rubric commit → stub re-record → stub commit → distinct-15 re-record → distinct-15 commit. Both runs serialize on the `consumer.flock` lane anyway.
- **D4.** Re-records use only grant G1's recorded commands: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case <worktree>/.claude/hooks/tests/fixtures/unit-outcome/rendered-review/<stub|distinct-15>/case`. `ANTHROPIC_API_KEY` absent from the host environment (checked 2026-10-24; `akrogon status` shows no `Missing:` lines). Session budget under G1: 4 top-level sessions remain of the 5 ceiling (the charting proof call used 1); nominal path uses 2, ≤2 attempts per case, a rebase re-record counts new under the same bound. Stop line: cap reached, second failed attempt on one case, pin/tier mismatch, hand-patching a recording, or cleanup residue.
- **D5.** No case directories change; no new `.hero-scrim` recording case (outside G1, stated as unproven in the brief).
- **D6.** Criterion-3 proof command is `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` run directly (no package script runs it). Baseline run today is red only on `recording revisions pin the current rubric` for `distinct-15` at d8a1a877 (the rubric moved after that recording) — the exact condition criterion 3 fixes; the same command goes green once both recordings carry a revision containing the new rubric. No new test needed for criterion 3.
- **D7.** Mode is serial-solo: each wave below holds exactly one unit.

## Read-first

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — the rubric; only the `Text over photos` bullet changes.
- `issues/chart/satellite-scrim-rule/forks/scrim-rule.md` — binding Q1(b)/Q2 wording and exclusions.
- `.claude/skills/dev-render-satellite/templates/styles.ts` (`tokensToStylesheet`, `.hero-scrim` rule ~line 282).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (~lines 312/339: `hero-scrim` emission).
- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` (`isHeroScrimRgba`, scrim carve-out ~line 537).
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (`--kind rendered-review --case`, evidence copy) and `lib/context-acceptance-consumer.ts` (DirtyWorktreeError, CONSUMER_ROOT, flock).
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (`recording revisions pin the current rubric`, ~line 394).

## Interfaces used (all existing, no new exports)

- `tokensToStylesheet(tokens)` — `templates/styles.ts` export.
- `checkStylesheet(css, tokensYamlText, file)` — `scripts/check-colour-allowlist.ts` export.
- `parseTokensYaml` — `scripts/tokens-css.ts`; `generateSatelliteTokens` — `design-create-design-system/scripts/generate-satellite-tokens.ts` (feeds `TOKENS_YAML` in the agreement test).
- Recorder: `run-unit-outcome-proof.ts` CLI; replay: `check-unit-outcome-proof.test.ts` via bun:test.

## Waves (serial-solo)

| Wave | Unit | Owns | Lands first |
|---|---|---|---|
| 1 | U1 rubric rewrite | `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` | — |
| 2 | U2 stub re-record + commit | `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/` | U1 committed |
| 3 | U3 distinct-15 re-record + commit | `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/` | U2 committed |

Shared test resources: U2 and U3 share the trusted consumer `.temp/proof-34b/consumer` (flock-serialized) and grant G1's session budget; each also dirties the worktree, forcing the commit-ordering in D3. Docs affected: none — the rubric bullet is the product surface; no agent or human doc duplicates its clause list (checked: `Text over photos` appears only in the rubric and in fixture transcripts).

## Done-criterion proofs

- **C1 (rubric bullet carries clauses a–d).** Proven by the recordings in C3 — each recording's consumer checkout and transcript embed the rubric the reviewer judged by, and `recording revisions pin the current rubric` binds that revision to the committed bullet; mechanically supplemented by the agreement test's clause-shape tests (`rubric-scrim-agreement.test.ts`, describe "clause shape"). Observation: rubric file bytes at the recording revision equal current bytes (pin test) plus the reviewer child's recorded judgment under it. Command: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (replay) and `bun test ./.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts`. Size: seconds. Rerun trigger: any edit to the rubric file.
- **C2 (class/value agreement, single-side change fails).** Proven by `rubric-scrim-agreement.test.ts`: expected class and rgba are read from the rubric text, the stylesheet assertion binds rubric↔renderer, the probe pair binds rubric↔allowlist including the strict negative. Command: `bun test ./.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts` (also runs inside `bun run test:render-satellite`). Size: seconds. Rerun trigger: any edit to the rubric bullet, `templates/styles.ts`, or `check-colour-allowlist.ts`. Intended red, recorded at plan time (see below): 3 failing tests — `the bullet carries exactly one scrim clause` (`Expected length: 1, Received length: 0`), `the generated stylesheet paints the rubric class…` (`rubric scrim clause names a class — Received: undefined`), `the colour allowlist accepts the rubric pair…` (`not.toBeUndefined() — Received: undefined`); run-check `check rubric-scrim-agreement-red: 1`, log `implementation/check-rubric-scrim-agreement-red-1792849978141-1087069.log`.
- **C3 (fresh recordings, replay passes).** Proven by `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, which replays both recordings through the real evaluator and runs `recording revisions pin the current rubric` against each `evidence.json` `source_revision`. Observation the criterion locks: new `evidence.json`/`log.md`/transcript files at `source_revision` ≥ the rubric commit for both cases, replay green. Size: replay seconds; the two live recordings are minutes-scale paid launches under G1 (sonnet-5-5/low dispatcher + opus-5-5/medium child, `SESSION_TIMEOUT_MS` 30 min). Rerun trigger: rubric edit, or renderer/capture-input change altering a case's reviewed output. Model-facing inputs: the injected subroutine (this rubric) and the case capture set on disk; recordings committed as test input and replayed by `check-unit-outcome-proof.test.ts` under the standing-design recorded-output rule. The live runs are the outside stage: launch `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case <…>` once per case under the D3 commit ordering; failed attempt retry counts against D4's bound.

## Open limitations

- No committed case holds a `.hero-scrim` page, so the recordings prove the strict half and no regression, not the model's scrim pass itself (brief 3, design). A scrim-bearing case would be a new recording outside G1.

## Grant ledger (G1)

- Grant: G1 (operator-approved 2026-10-24). Operations covered: the two `--kind rendered-review --case …` recorder launches. Bound used at plan: 0 of 4 remaining sessions this leaf (charting call consumed 1 of 5); per-case bound ≤2 attempts. Identity: operator's Claude Code login, `ANTHROPIC_API_KEY` unset. No other live or paid operation planned.

## Plan-time check runs

- `check rubric-scrim-agreement-red: 1` — `implementation/check-rubric-scrim-agreement-red-1792849978141-1087069.log` (intended red, recorded above under C2).
- `check unit-outcome-proof-baseline: 1` — `implementation/check-unit-outcome-proof-baseline-1792849991614-1097686.log` (red only on `recording revisions pin the current rubric` for `distinct-15` at d8a1a877; the stale-recording condition this leaf fixes; all other 31 tests pass, replay machinery green).
