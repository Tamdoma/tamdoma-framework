# Review A: batch-log-contract

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811 (AKROGON_BASE)
Reviewed head: 4b6d954bcd1059043d73d1c7ad0a9afaebf1bdbb on `batch-log-contract`
Debate: no — no positions/rebuttals expected or present.

## Verification evidence

Rerun in worktree:

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 21 pass, 0 fail
- `bun test --isolate ./.claude/hooks/tests/posttool-read.test.ts` — 13 pass, 0 fail
- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — 22 pass, 0 fail
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 16 pass, 0 fail
- `bun run hooks:typecheck` — clean
- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings only)

## Decision-by-decision check

- D1: `log_basename` lowercases and collapses `[^a-z0-9]+` to `-`, prefixes `date +%F`, no trimming. Handoff id/filename unchanged; only `outputs.log_path` changes. Confirmed in both generators.
- D2: Both generators stage into `mktemp -d` with `trap` cleanup, run all validations (blueprint, dangling, duplicate `batch_id`, basename collision, lane check, repair `unit_id`), then publish via `cp` loop; repair writes `<repairs>.batches.yaml` in the publish stage. Failure exits 1 naming the offender before any publish. Item selection at the review_only/missing-path block is unchanged.
- D3: `lane_check` requires `specPathFamily === 'logs'` and `decideSpecPath().allowed` via `bun -e` on `validate-spec-path.ts` + `paths.ts`, matching the yaml2json pattern. Null `normalizePath` exits 1.
- D4: All three SKILL.md log sections carry the template frontmatter fields, `Route: whole-skill` before `## Summary`, `Coverage:` as last Summary line, and the reply contract gains `Coverage:` + `PARTIAL`/`FAILED`. No `subroutines/` dir exists under any of the three skills, so whole-skill is valid.
- D5: `posttool-read.ts` reads the file once; the same content feeds coverage and sha256; acknowledgment recording is silent, non-blocking, skips unchanged-hash writes; `readCoversLogFrontmatter` exported; `main()` guarded by `require.main === module`.
- D6: `read_acknowledgments?: Record<string, string>` on `HookStateData`; `recordReadAcknowledgment` and `setPendingLogReadUnlessAcknowledged` added; check+registration inside one `mutateHookStateStrict` (returns boolean); missing/unreadable file registers; facade re-exports and documents.
- D7: logDir moved to `.spec/testing/logs/test-batch-skill`; criterion cases added; three fixtures present; DONE-collision case added; single-mutation asserted via `writeFileSync` spy counting `.hook-state.json.tmp` writes.
- D8: `checksums.json` regenerated; diff also picked up stale entries (`browser-policy.ts` etc.) — inherent to regeneration, disclosed in the report.

## Criteria check

1. Covered: normalization cases for both generators, invalid log dir exits 1 with no handoffs (both), colliding basenames exit 1 naming both ids, duplicate batch ids exit 1 naming both, last-batch failure leaves nothing (batch), review_only/missing-path selection unchanged.
2. `expectLaneValid` runs `specPathFamily`/`decideSpecPath` on emitted `outputs.log_path`.
3. SKILL.md sections match template fields and semantics; fixtures pass `readCoversLogFrontmatter` for covering bounded reads and fail one line short; complete fixture rejected by DONE collision (exit 2, `log-collision`).
4. All acknowledgment cases present and passing, including single-mutation and never-blocks behavior.
5. Blocking checks pass; typecheck clean.

## Findings

None blocking. Observations (not findings):

- The basename-collision test uses `batch_id: 1` and `"1"` — distinct to `group_by` but identical ids, so the colliding pair is the same string twice. The collision code path (basename equality) is exercised; a case like `1_2` vs `1-2` would cover normalization-driven collision more strongly. The criterion is literally met.
- For the repair generator, a last-batch-only failure is structurally unreachable (sequential batch ids, uniform lane dir); its atomicity is covered by the missing-`unit_id` and invalid-log-dir cases asserting zero published files and no `batches.yaml`.
- `read_acknowledgments` records every covering read of any file, not only logs — per plan D5 and the design's open limitation on unbounded growth.

## Verdict

ready

## Merge evidence (slot A)

- Rebase: `819b4bc6f` -> `origin/main` `8336da1c8`, clean, no conflicts. Prior reviewed head `4b6d954bc`; rebased head `47d573dca`.
- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings only)
- `test_changed` (AKROGON_BASE=8336da1c8, parity + contracts) — pass
- `bun run hooks:selftest` — 1522 pass, 0 fail (101 files)
