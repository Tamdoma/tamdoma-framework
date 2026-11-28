# Brief 1 — U1: log-facts core (sidecar write/read)

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D5, D12 in `.claude/hooks/infrastructure/log-facts.ts`: the sidecar becomes the home of script outcome facts. Make the 7 red sidecar tests in `.claude/hooks/tests/log-facts.test.ts` pass without editing any test.

## 2. Numbered acceptance criteria

1. `writeLogFacts(logPath, facts, body, handoffId)` writes the log file as the free body only (no `---` frontmatter block) and writes `<resolvedLogPath>.facts.yaml` carrying `skill`, `result`, `coverage`, `units`, `inventory`, `local_plans`, optional `halt`, plus `handoff_id` stamped verbatim from the caller's argument.
2. `readLogFacts` reads the sidecar when it exists and never reads the log body for facts; when `context?.handoff_id` is set and differs from the stamped id it throws `UnresolvedLogFacts` naming BOTH ids; null context or missing context id means no comparison. A malformed sidecar is unresolved, never a fallthrough to the body. No sidecar → exactly today's frontmatter behavior.
3. The failing tests at `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "sidecar"` all pass (currently 7 fail, 1 passes — the pass is a control that must keep passing), and the full file passes EXCEPT the pre-existing writer-shape tests whose calls still use the old 3-arg signature — see criterion 4.
4. Migrate the existing `writeLogFacts` calls inside `log-facts.test.ts` itself (the 4 pre-existing writer-describe calls at ~lines 489/511/525/539) to the 4-arg form so the whole file compiles and passes. This mechanical migration is planned in plan.md D15, not new test authoring. Nothing else in the test file changes.
5. `.claude/skills/_shared/log-facts-contract.md` is regenerated from `renderLogFactsContract()` byte-identically to what the renderer outputs, so the criterion-9 contract sync test passes.
6. `bun run hooks:typecheck` shows no NEW errors beyond the already-red 4-arg-missing errors this unit REMOVES (after this unit, log-facts.ts is the new API and its own file's test compiles; other files' red type errors — callers not yet migrated — are other units' scope, do not fix them).

## 3. Read-first list

- `.claude/hooks/infrastructure/log-facts.ts` (whole file — the parse/write/render pipeline)
- `.claude/hooks/tests/log-facts.test.ts` (the sidecar describe block ~line 600-700 defines the exact expected shapes)
- `.claude/skills/_shared/log-facts-contract.md` (the committed rendering)
- `ponytail.md` in the implement-issue skill folder
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/plan.md` decisions D1-D5, D12 (copied key facts below)

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/infrastructure/log-facts.ts`
- `.claude/skills/_shared/log-facts-contract.md`
- `.claude/hooks/tests/log-facts.test.ts` (ONLY the 4-arg call migration, nothing else)

Chunks that must land first: none (wave 1). Consumed by: U2, U3, U4 — export exactly:
- `sidecarPathFor(logPath: string): string` — resolved log path + `.facts.yaml` suffix.
- `writeLogFacts(logPath: string, facts: LogFactsWrite, body: string, handoffId: string): Promise<void>` — required 4th parameter.
- `validSidecarFacts(logPath: string, context: LogFactsContext | null): LogFacts | null` — null when no sidecar file exists, the parsed facts when valid, throwing `UnresolvedLogFacts` when malformed or id-mismatched.
- `LogFactsContext` gains optional `handoff_id?: string`; `contextFromHandoff` populates it from `handoff.id` when that is a non-empty string.
- `readLogFacts` signature unchanged.

Implementation notes from plan.md (binding):
- D1: sidecar path = resolved log path + `.facts.yaml`; all consumers derive it through `sidecarPathFor`.
- D2: sidecar validation reuses the same fact-parse pipeline as frontmatter (same schema checks, contradiction rules, `UnresolvedLogFacts` vocabulary). Cleanest: extract the mapping-validation branch of `parseLogFacts` into a shared helper both paths call. Missing/empty/blank `handoff_id` in a sidecar is unresolved naming the `handoff_id` fact. The old-format/json fallbacks of `parseLogFacts` never apply to sidecars.
- D3: write order is log body first, sidecar second; validation of the rendered sidecar mapping happens BEFORE any write (a validation failure writes neither, as today); validate through the same parse path including the context via `logFactsContextForLogPath(logPath)`; assert the stamped id non-empty.
- D4: id-mismatch error example shape: `handoff_id is "<sidecar>" but the dispatch is "<context>"` — the test asserts both id strings appear in the message, exact wording is yours.
- D12: `renderLogFactsContract` keeps the agent frontmatter contract unchanged and gains one short section: a log written by a script carries its machine facts in a sidecar the script alone writes; the agent's notes for such a log go in the free body and must not add facts frontmatter. Then regenerate the committed md byte-identically — check how the sync test compares (read the criterion-9 test in log-facts.test.ts) and regenerate exactly that way.

Worker worktree creation commit: a654bbf18e49b4b661d09295ca63ebd09f0600a9
Shared test resources: none. Prerequisite edges: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test expectation or add/remove tests. The only test-file change allowed is adding the 4th argument to the 4 pre-existing `writeLogFacts` calls in the writer-describe block (planned migration, plan.md D15). If any planned sidecar test is wrong or stays red once your implementation is correct, return a mismatch with evidence — never fix the test. Exception: a revised brief from A authorizing the change.
- Do NOT change the agent-log (no-sidecar) behavior of `parseLogFacts`/`readLogFacts`/`writeLogFacts` semantics beyond the sidecar move — the frontmatter parse path must stay byte-identical for agent logs; the control test `a log without a sidecar parses exactly as before` pins this.
- Do NOT touch any other writeLogFacts caller (verify-network, batch-lane, hooks) — those are other units.
- Do NOT run `git stash` in any form — worktrees share one stash. To check base behavior use a second worktree of the base instead. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's single returned commit.
- Do not widen scope: no refactors of unrelated log-facts internals beyond what the sidecar pipeline extraction needs.

Restated: any deviation from the planned shapes is a mismatch return, not a local decision; the only authorized test edit is the mechanical 4-arg migration; agent-log behavior is frozen.

## 6. Ordered steps

1. Read log-facts.ts fully. Extract the fact-mapping validation from `parseLogFacts` into a shared helper (schema + contradictions + context checks) used by both the frontmatter path and the new sidecar path. (criterion 2)
2. Add `handoff_id?: string` to `LogFactsContext`; populate it in `contextFromHandoff` from `handoff.id` when a non-empty string. (criterion 2)
3. Add `sidecarPathFor`. Implement sidecar parsing (yaml load of `<log>.facts.yaml`, require non-empty `handoff_id` else unresolved naming `handoff_id`, run the shared validation, then the id comparison against `context?.handoff_id`). Wire it into `readLogFacts` as the preferred branch. Add `validSidecarFacts`. (criteria 1, 2)
4. Rework `writeLogFacts` to the 4-arg shape: validate the rendered mapping first (same pipeline incl. `logFactsContextForLogPath`), then write the body-only log, then write the sidecar yaml. Rendering: reuse `renderFactsYaml`-style yaml for the fact keys plus `handoff_id`. (criterion 1)
5. Update `renderLogFactsContract` per D12 and regenerate `.claude/skills/_shared/log-facts-contract.md` byte-identically. (criterion 5)
6. Migrate the 4 pre-existing `writeLogFacts` test calls to 4 args. Run the tests. (criteria 3, 4)

Advisory size: 2 source files + 1 doc + 1 test touch, under 30 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line:

- `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "sidecar"` — the red-to-green target.
- `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` — full file must pass.
- `bun run hooks:typecheck` — no new errors in your owned files (other files' pre-existing red type errors from the signature change are expected and not yours).

## 8. Done-when, evidence and report

Done when: the sidecar tests pass, the full log-facts test file passes, the contract doc regenerates byte-identically, work committed as ONE commit on the worker worktree branch. The commit message carries `Test-Change: .claude/hooks/tests/log-facts.test.ts migration — existing writeLogFacts calls gain the required handoff-id argument per the new writer signature (plan.md D15); no expectation changed` in the final trailer block (valid trailer keys only: alphanumeric plus hyphen, no underscores).

Report with these four lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
