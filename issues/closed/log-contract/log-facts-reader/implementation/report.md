# log-facts-reader — implementation report

Lane: `log-facts-reader` worktree, 9 commits on `09f8b8047`.
Mode: delegated (`implement: subagents`). Waves: U1 → {U2, U3, U4} → U5 → U6 (checksums ran last).

## Commits

| Commit | Unit | Content |
|---|---|---|
| 6fd4e48d2 | U1 | `infrastructure/log-facts.ts` (schema, `parseLogFacts`, `readLogFacts`, `logFactsContextForLogPath`, `contextFromHandoff`, `renderLogFactsContract`, old-format conversion boundary); deletes `log-coverage.ts`; 30-test suite; committed `log-facts-contract.md` generated from the renderer |
| 09ba5b450 | U2 | `validate-log-route.ts` rewritten onto the reader: context via `logFactsContextForLogPath` (null → `log-facts-context-missing`), schema parse then context-bound parse, `UnresolvedLogFacts` → `log-facts-unresolved` block; kept skill/path classification, subroutine existence, whole-skill rule; 19 spawned PreToolUse tests; 5 fixture logs |
| 0e474a08a | U3 | `skill-completion.ts` (`readLogFacts` + `contextFromHandoff`, unresolved → residue/failure class), `validate-phase-sequence.ts` done-scan on the reader, `batch-lane.ts` schema-only `parseLogFacts`; fixture updates so in-test logs carry facts or old-format bodies |
| 74dfa9995 | A fixup | `validation-profile.test.ts` warnings-first allowed opens a dispatched window under a temp spec root (gate now requires dispatched context) |
| be05d3ff5 | U4 | `buildContext` emits `## Log facts` (rendered verbatim, survives `--render`); `contracts-verify` freshness check; `invoke-contract.md`, `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`, `skill-shape-contract.md` (anchors kept), kit template, 12 batch SKILL.md, 3 impeccable phase subroutines, `test-context-probe-batch` fixture — all point at the contract instead of restating |
| 1ed3fad70 | A fixup | `contracts-verify.test.ts` fixture roots carry renderer bytes (freshness check treated missing doc as stale) |
| 5878686dd | U5 | `run-log-facts-proof.ts` driver + `check-log-facts-proof.test.ts` replay check + fixture evidence |
| 010df697c | check.fix | B F1 repair: new `test-context-probe-batch-sonnet` fixture (sonnet/high, matching slot-6), driver/replay/fixture evidence updated to `meta-batch-slot-6` + `claude-sonnet-5-5`/`high` |
| c99a9f1b8 | A fixup | evidence-dir override via `LOG_FACTS_PROOF_DIR` env (bun test drops trailing flags) |
| 731a27298 | U6 | `checksums.json` regenerated as last hook-tree write |

## Deviations

1. **U2**: schema-only `parseLogFacts(content, null)` runs before context-bound parse so the gate's `log-route-file-missing` check for `local_plans` precedes the reader's own context check. Same codes, facts parsed twice at worst.
2. **U3**: batch-lane parse sits after the HALT/status regexes — a halted gate log has no parseable facts and `GATE_LOG_HALTED` must still fire.
3. **U5 (A-approved, then corrected by B F1)**: first proof used `meta-batch-slot-1` (opus/medium). B's F1: brief criterion 7 names a Sonnet 5.5 child — a named outcome, not a free choice. check.fix added `test-context-probe-batch-sonnet` (sonnet/high pin matching slot-6's high pin) and re-ran the live proof through `meta-batch-slot-6`; evidence now records child `claude-sonnet-5-5`/`high`.

## Acceptance criteria

1. Reader module + old-module deletion: **verified** (`log-facts.ts`, `log-coverage.ts` gone; `git grep log-coverage` hits only recorded-transcript fixtures).
2. Write gate: **verified** — spawned Write/Edit tests prove pending-byte evaluation incl. residue-without-PARTIAL contradiction (19 tests).
3. Completion/phase consumers: **verified** — old-format fixtures convert, residue still registers; `posttool-read` pins converted to `parseLogFacts` round-trips.
4. Contract injection/de-restatement: **verified** — `log-facts-contract.test.ts` (buildContext section verbatim, doc byte-identity, tamper seam); no `Log format:` restatements remain in batch skills.
5. Reader tests: **verified** — 30 tests covering schema, context, conversion, path forms.
6. Selftest: **verified** — `bun run hooks:selftest` 2238/0; `bun run hooks:typecheck` clean; `AKROGON_BASE=… bun run hooks:parity` 17/0; `bun run contracts:verify` ok.
7. Live proof: **verified** — real `claude -p` 2.1.292 at the trusted consumer, `skipPermissions: false`, `meta-batch-slot-6` → `test-context-probe-batch-sonnet`, child `claude-sonnet-5-5`/`high` (session `7965b933-7c1c-49ec-b1df-ef48599609be`, 2026-10-07T19:15Z — re-recorded after the contract text added the ran-everything-but-failed rule; transcript carries the updated text), worker wrote facts-frontmatter log (coverage complete, unit-1 done), `logFactsContextForLogPath`-style context re-derived identically. Evidence copied to `proof-evidence/`; replay: `LOG_FACTS_PROOF_DIR=<leaf>/proof-evidence bun test …/check-log-facts-proof.test.ts` → 4/4.

## Open limitations

- Converted old-format logs skip new-format contradiction rules deliberately (`result: FAILED` + `Coverage: complete` was legal before).
- Batch skills' `Reply with exactly:` blocks still emit a `Coverage: <state>` line — kept per brief criterion (blocks unchanged); nothing reads it now.
- The proof evidence dir under the consumer is not durable (a later `createAcceptanceConsumer` run wipes it); the leaf-folder `proof-evidence/` copy is the durable record.
