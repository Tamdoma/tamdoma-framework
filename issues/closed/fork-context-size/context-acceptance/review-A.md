# Review A: context-acceptance

- Base: `63829b3293997a97649cc8df207fde97d30265df` (AKROGON_BASE)
- Reviewed head: `614f91b4e4468d9dedb7f68527c74a1557ca8bdd` (37 commits, clean worktree)
- Debate artifacts: none (`debate: no`; none expected)
- Live evidence: `.temp/context-acceptance/38af4c4/` (full evidence root, HEAD 38af4c4) and `.temp/context-acceptance/4a26624/` (2.1.280 floor runs), plus `SUMMARY.md` at each root.

## Verification evidence

- `bun run hooks:selftest` — 2180 pass, 0 fail (rerun of implementer result; includes `session-trace-argv.test.ts` 7/7 and `context-delivery-recordings.test.ts` 11/11).
- `AKROGON_BASE=63829b3 bun run hooks:parity && bun run contracts:verify` — parity pass, contracts ok with pre-existing warnings only (implementer-rerun, confirmed in report).
- `bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir .temp/context-acceptance/38af4c4` — 10/10 PASS, exit 0; `--record` exported all 10 cases under `.claude/hooks/tests/fixtures/context-delivery/recordings/` and refreshed `recordings.json` (rerun inspected via committed recordings + implementer log).
- `bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir .temp/context-acceptance/4a26624` — 2/2 PASS on 2.1.280 floor (near-limit transcript/ok, page-failure skill-failure).
- Evidence inspection: `near-limit` meta.json shows `build_chars: 275,530` inside [270000, 279900], `fact_found: true`, child transcript `isMeta: true` first prompt (the real host shape that motivated the context-delivery fix); `page-failure` scratch-hook log shows `authority-open` 04:03:00.580Z then `fixture-grown` 04:03:12.105Z, `slot_released: true`; `new-site` meta.json shows scaffold/tailwind/collections/shared_data plus `_content-batch-assignments.yaml` published under `.spec/workspaces/website/context/development/dr-fresh-site/`; `combined` meta.json shows `dispatches: 2` both verdict `ok`; `heaviest-route` worker answered the verbatim `headingLevel` union.
- argv contract: `evidence.argv` carries `--allowedTools Skill` and no `--dangerously-skip-permissions`; checker `argvError` enforces both directions.
- Test-Change trailers present on both commits touching pre-existing test files (`fe9806ed7` context-delivery.test.ts, `e042a1b38` context-delivery-recordings.test.ts).
- No stray helper scripts or temp files in the diff; `git status` clean.

## Judgment against plan/design

- D1 — `SkillLaunch.skipPermissions?: boolean` added; `buildArgv` omits the skip flag and appends `--allowedTools Skill` when `skipPermissions === false`; `SessionRecord.argv` recorded. Unit-tested by `session-trace-argv.test.ts`; live-tested by all ten cases.
- D2 — `test-context-probe` (+ batch sibling) and `scratch-hook.ts` shipped under `.claude/hooks/tests/fixtures/context-acceptance/`; materialized into the rebuilt consumer only. Six scripted cases named and implemented in `CASE_ORDER`.
- D3 — `context-acceptance-consumer.ts` refuses a dirty source tree (`DirtyWorktreeError`), checks trust read-only (`ConsumerTrustError` names the operator action, never writes the trust store), rebuilds via `git archive HEAD` + `tar`, materializes scratch assets, rewrites injector paths, `bun install --frozen-lockfile`.
- D4 — `run-context-acceptance.ts` launches every case through `launchSkillSession` with `skipPermissions:false`; `--print-plan` prints the case table without building the consumer.
- D5 — `check-context-acceptance.ts` validates the evidence schema, re-derives verdicts by calling the real `checkContextDelivery` on transcripts and `classifyFailureEvidence` on failure text, applies per-case extras (build_length band, fact_found, slot_released, authority-open ordering), and `--record` exports passing artifacts only when every case passes.
- D6 — consumer carries the shipped hook surface plus scratch probe skills; settings edits land only in `.claude/settings.local.json` (gitignored in the consumer init).
- D7 — all ten cases run: six scripted (near-limit ok + fact, over-limit context-over-limit refusal without a fork, page-failure with authority-first ordering + released slot, oversize-handoff ok + tail token, shell-disabled, persisted) and four hand runs (heaviest-route `data-extraction-prep` ~122K five pages with late-page verbatim answer, batch-slot 70,921-char render, combined sequential two dispatches both ok, new-site with scaffold checks + declared HALT satisfying assignments).
- D8 — canonical state for blueprint dispatches (root sentinel + workspace-scoped `enter-blueprint`, qualified blueprint names, `skipped_phases` from `readEffectivePhases`); D&R deliverables copied read-only, `CREDENTIAL_RE` scanned; batch-lane logs under `.spec/development/logs/dev-extract-batch` per `PREFIX_TO_CATEGORY`.
- D9 — checker validates `observed.verdict` as a bare reason word; driver stores normalized words; `unrecognized_model` recorded as observation (floor runs confirmed `claude-sonnet-5-5` recognized on 2.1.280).
- `context-delivery.ts` repair: real host marks the skill-injected first prompt `isMeta: true`; dropping the `isMeta` exclusion in `isPromptCandidate` and the `firstPrompt` loop restores verdict derivation. Fixture updated to the recorded shape (fail-first: sibling tests for `isCompactSummary`/`tool_result` exclusions unchanged and still green). In scope per repair grants: no decision or acceptance rule changed, fix verified by live runs and unit test.
- Checker contract fields (`agent_id`, `build_length`, `fact_found`, `slot_released`, `hook_log_path`) added; authority-open tie admissible (strict inversion `opened.at > grown.at` fails); `verdict-mismatch` compares derived vs recorded.
- Design foreclosures respected: no trust writes, no `--dangerously-skip-permissions`, no credential copies (scan + `.env*` exclusion), no source-tree scratch assets, `unrecognized_model` not a hard fail.

## Findings

### Fix

None.

### Nits

- N1 — `run-context-acceptance.ts` `dbg()` still appends breadcrumbs to `.temp/ctx-acc-debug.log` unconditionally on every hand run. Debug leftover; harmless (writes under `.temp`, not in evidence) but should be removed or gated.
- N2 — `evaluateCase` `new-site` branch defines `publishBlocked` / `publish_blocked=spec-path-drift` for a state that shipped hooks made unreachable (the assignments publish path was fixed before the final-HEAD run). Dead diagnostic path; cosmetic.
- N3 — `runCase` appends run rows under its own `SUMMARY.md` header; the evidence-root `SUMMARY.md` I wrote summarizes all 10 cases instead, so per-run rows from the `--all`/`--hand` sessions are not preserved in the final summary file. `evidence.json` per case remains the authoritative record; summary completeness only.
- N4 — `launchCase` documents `evidence.argv` as "the documented D4 shape" rather than the verbatim live argv when a launch fails before session-trace returns its record; live `record.argv` is used whenever available. Noted in `meta.json.argv_note`; acceptable.

## Verdict

`nits` — implementation matches the binding design and every acceptance criterion; the live acceptance evidence is complete at final HEAD on both host versions; findings are cosmetic or already-accepted limitations.
