# Worker brief 2 — rank-pagespeed LCP sample spread (U2)

## 1. Goal

Implement plan decisions D3, D4, D5, D6 of leaf `pagespeed-cause`: `rank-pagespeed.ts` reads `<run>/pagespeed-samples.json` when it exists and carries each measured lab slot's LCP sample low/high with their bands, plus the highest-LCP counted sample's opportunities when the bands differ. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/technical-seo-loop/pagespeed-cause/pagespeed-cause/plan.md` (read D3–D6 verbatim before editing).

## 2. Numbered acceptance criteria

1. `rankPagespeed` in `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` reads `pagespeed-samples.json` beside `pagespeed.json` when the file exists, parsed through the existing `parsePagespeedSamplesFile` from `integrations/pagespeed/shared` (a corrupt file halts the run naming the file, same as `pagespeed.json` today). A run folder without the file ranks exactly as today.
2. For every URL entry's lab slot with status `measured`, when `samples.lab[url][strategy].spread` holds `largest-contentful-paint`, the slot gains `lcp_spread: { low, low_band, high, high_band }` where the values are the spread's numbers (ms) and the bands come from the existing `bandFor(value, rules.metrics.LCP)`. `lcp_spread` carries no `source` key.
3. When `low_band` differs from `high_band`, the slot also gains `slowest_sample_opportunities`: a verbatim copy of the `opportunities` array of the attempt with the maximum `largest-contentful-paint` metric value among attempts with `counted` true and slot status `measured`. Uncounted and non-measured attempts never feed the pick. Nothing is copied verbatim beyond that array reference — no mutation.
4. Field slots, origin-field slots, and non-measured lab slots gain nothing. Existing banding behavior is unchanged.
5. The planned tests in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` describe `rank-pagespeed lcp sample spread` pass, with the file's other tests unchanged and passing.
6. No other file is edited — in particular not the test file, not `integrations/pagespeed/shared.ts` (another unit owns it), not `check-ingest-input-completeness.ts`.

The planned tests are already committed in this worktree and the first two spread cases are red before your implementation. You write and edit no test: if a planned test is wrong or stays red once your code is correct, return a mismatch, never a test fix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — the whole file (it is small); note `bandFor`, `bandLabSlot`, the mutation style (`banded` casts) and the atomic tmp+rename write.
- `integrations/pagespeed/shared.ts` — `parsePagespeedSamplesFile`, `LabSampleSlot`, `LabSampleAttempt`, `spreadOfSamples` (the counted semantics the pick mirrors), `LabSlotMeasured`. READ ONLY — another unit owns this file.
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — the three new tests in describe `rank-pagespeed lcp sample spread`; read them as the exact contract.
- `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml` — the LCP limits (good ≤2500, poor >4000 ms).

## 4. Change list and needed interfaces

- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — the only file you edit. Extend the existing import from `../../../../integrations/pagespeed/shared` with `parsePagespeedSamplesFile` and the types you need. Suggested shape (follow it unless a smaller one satisfies the tests):

  ```ts
  function attachLcpSpread(slot: LabSlot, sampleSlot: LabSampleSlot | undefined, rules: RulesFile): void
  ```

  called per URL entry and strategy after `bandLabSlot`, inside `rankPagespeed`, with `samples` read once before the loops. Note `LabSampleSlot` is already exported from shared; check the import list for what exists — `parsePagespeedSamplesFile` returns `PagespeedSamplesFile` whose `lab` is `Record<string, Record<string, LabSampleSlot>>`.

  Types: spreading onto the slot needs the same cast style the file already uses (`as unknown as`/intersection). `lcp_spread`'s bands are the `Band` type of the file.

- Chunks that must land first: none.
- Paths this unit owns: `rank-pagespeed.ts` only.
- Shared test resource: none.
- Consumed output of other units: none — the samples fixtures in the tests are self-contained JSON embedding the plan-locked shape (`urls` optional on opportunities); you never import U1's new type field.
- Commit A created this worktree at: `25d26013e948ca44bd2e9a299d3ab0809794f930`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked after planning; a red planned test on correct code is a mismatch return. Exception: a revised brief from A.
- Do not edit `integrations/pagespeed/shared.ts` or anything under `integrations/`: U1 owns it; the samples parser already exists and needs no change. Exception: a revised brief.
- Do not attach spread data to non-measured slots or field/origin slots, do not invent a `source` key, do not mutate the copied opportunities array: the criteria and plan forbid it. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 25d26013e948ca44bd2e9a299d3ab0809794f930` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Do not start other agents or subagents; do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other lanes' runs. Stop a run with `akrogon stop-run <run-id>` only.

Reasons and exceptions restated: the tests are A's contract, file ownership prevents cross-worker clobbering, stashes cross-contaminate sibling workers, and unattended execution is required because no human is present — each exception is a revised brief from A, none for the process rules.

## 6. Ordered steps

1. Read `ponytail.md`, plan D3–D6, and the three new tests (acceptance: you can state which sample feeds `slowest_sample_opportunities` in the two-band test and why the uncounted 9000 ms attempt never does).
2. Implement the samples read and `attachLcpSpread` in `rank-pagespeed.ts` (criteria 1–4).
3. Run the targeted test command below; all tests must pass (criterion 5). If red: repair within your file; if a test itself is wrong, return a mismatch.
4. Typecheck: `bunx tsc --noEmit -p tsconfig.skills.json` from the worktree root must exit clean — `rank-pagespeed.ts` is in the typechecked set, unlike the test files (criterion: no new diagnostics in your file; pre-existing ones elsewhere are not yours).
5. Commit your chunk as ONE commit with message starting `feat(test-audit-technical-seo)` or similar; include the commit ID in your report.

Advisory size: about 1 file and under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted tests (run in this worktree, cwd at its root):

```
akrogon run-check --name u2-rank-samples -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts
```

Cite the printed `check u2-rank-samples: <exit> <path>` line in your report. A runs criterion proof and `checks` separately; you run no other test command (the typecheck in step 4 is a compile check, not a test command).

## 8. Done-when, evidence and report

Done when: criteria 1–6 hold, the targeted command exits 0, the typecheck is clean for your file, and your one commit contains exactly `rank-pagespeed.ts`. Report back the commit ID, the `check u2-rank-samples:` citation, and pasted results. Your commit changes no test file, so no `Test-Change:` trailer applies; if you end up needing one, that is a mismatch instead.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
