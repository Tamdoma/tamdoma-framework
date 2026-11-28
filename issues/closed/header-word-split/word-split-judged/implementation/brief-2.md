# Brief 2: U2 — judge chain, capture stubs, fixture literals (wave 1)

## 1. Goal

Implement plan decisions D4, D5, D11 of the word-split-judged leaf: the header judge in `measured-state-failures.ts` judges `broken_labels` zero at every width; the phone capture stub shapes gain `broken_labels: 0`; hand-written phone `header_fit` literals in `run-fixtures.ts` gain `broken_labels: 0` so each case still reaches the gate it names.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` green — including its committed new cases: `phone header broken label at 360` and `at 390` each produce a failure naming `broken_labels`, and the missing-`broken_labels` phone case reports `missing field: broken_labels` (a recapture). These tests are committed and red at base; you write and edit NO test.
2. `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` green — its exact `toEqual` phone pin already carries `broken_labels: 0` (committed at planning).
3. `bun run test:audit-satellite-network:fixtures` green — the hand-written fixture literals carry the new field so cases reach their named gates.
4. `measured-state-failures.ts`: the `zero(measured.broken_labels, "broken_labels")` line is judged at every header width (moved out of the width>=1024 desktop branch), and a missing `broken_labels` is `missing field: broken_labels` at every width. Phone-branch failure order is free — the tests assert per-field presence, not order.
5. One deliberate-break demonstration: temporarily revert the judge hoist (broken_labels judged only >=1024), run the verify test through run-check, observe the phone broken-label cases go red (`expected a failure naming broken_labels`), restore, cite the `check` line.

## 3. Read-first list

- `.claude/skills/_shared/libraries/measured-state-failures.ts` — whole file is small; the `zero` helper, the width-polymorphic `header` branch, the missing-field enumeration.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `PHONE_HEADER_STUB` (~line 305) and `STUB_STATE_MEASURE.header`'s phone shape.
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` lines 192-260 — `PASSING_PHONE_HEADER`, `MEASURED_CASES` with the committed new cases.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` lines 5640-5740 — hand-written phone `header_fit` literals: the three phone-contract shapes (~line 5642-44), the `REVIEW_MEASURED_UNJUDGED` case (~line 5665), the judged-fail case (~line 5726).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/plan.md` decisions D4, D5, D11.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave): `.claude/skills/_shared/libraries/measured-state-failures.ts`, `.claude/skills/_shared/libraries/satellite-site-capture.ts` (stub shapes only — no capture logic), `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (the literal edits only).

Chunks that must land first: none — wave 1. Shared test resources: none. Commit A created your worktree at: 1df4cd04edb69ead3619c8ebc39187e266ba492a.

Interface facts:

- `broken_labels` in the phone shape is a number counting shown header texts (brand + controls) whose words split across lines or straddle the right viewport edge. The judge rule: it must be zero at every width; missing is a recapture.
- The desktop pre-contract shape in run-fixtures (`{rows, overflow_px}`) is UNTOUCHED — it fails on `form` regardless.
- Phone-contract case 3 of run-fixtures (`{rows, overflow_px}` → brand_clipped) also gains `broken_labels: 0` per plan D11.
- Staged review networks capture through `captureSite(null)`, so non-overwritten captures follow `PHONE_HEADER_STUB` automatically once you add the field there.

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts` file. The pin additions in `satellite-site-capture.test.ts` and the new MEASURED_CASES are already committed by the planner. A red planned test is a mismatch back to A. Exception: none.
- Do not touch `page-measure.mjs`, the rubric, `site-design.ts`, or anything under `.claude/hooks/tests/fixtures/unit-outcome/` — sibling units own those.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 1df4cd04edb69ead3619c8ebc39187e266ba492a` and make the unit's one returned commit.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. The fixtures lane can take over 10 minutes — set the tool timeout well above that. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. These exclusions exist because no human answers your commands and other workers run beside you; the only exception is what A revises in writing.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
2. Edit `measured-state-failures.ts` per D5: move the `broken_labels` zero line out of the desktop-only branch so it is judged at every width; confirm a missing `broken_labels` reports `missing field: broken_labels` at every width (the width>=1024 missing-field enumeration may already list it — check how missingness is decided per width and extend the phone side).
3. Edit `satellite-site-capture.ts`: `PHONE_HEADER_STUB` and the `STUB_STATE_MEASURE.header` phone shape gain `broken_labels: 0`.
4. Edit `run-fixtures.ts`: the hand-written phone `header_fit` literals (three phone-contract shapes, `REVIEW_MEASURED_UNJUDGED` phone case, judged-fail phone case) gain `broken_labels: 0`. The desktop pre-contract shape stays untouched.
5. Run the three targeted commands in §7 in order (verify test first — fastest failure signal), iterating on red. The fixtures lane is long: one foreground run, generous timeout.
6. Deliberate-break demonstration per acceptance criterion 5; restore exactly.
7. Commit once: all three files in a single commit, message like `feat(word-split-judged): judge phone header word splits at every width`. `run-fixtures.ts` is a test-support file — check whether it matches the repo's test-file path rule (`/home/ivan/Work/infra/akrogon/src/test-files.ts` holds the rule; read it). If it matches, your commit message must end with `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts field added to phone header_fit literals so cases reach their gates; no expectation changed` — ONE single line, in the final trailer block. If in doubt about matching, include the trailer: it is required for fixture paths and harmless only if truly unneeded — no, scratch that: include it ONLY if the path rule matches, per the rule.

Advisory size: 3 files, under 25 turns.

## 7. Commands

```
akrogon run-check --name u2-verify --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
akrogon run-check --name u2-capture --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
akrogon run-check --name u2-fixtures --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun run test:audit-satellite-network:fixtures
```

Deliberate-break run: `--name u2-violation-unhoisted`. Read a cited log with `akrogon log <path>`. Paste only short excerpts.

## 8. Done-when, evidence and report

Done when: all three commands exit 0 cited through their `check <label>: <exit> <path>` lines, the deliberate-break red is cited, one commit holds the complete change, working tree clean. Report links each acceptance criterion to its evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
