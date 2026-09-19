# Implementation report: batch-log-contract

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811 (AKROGON_BASE)
Head: 4b6d954bcd1059043d73d1c7ad0a9afaebf1bdbb on branch `batch-log-contract`

Three delegated units (briefs 1-3 under `implementation/`), executed sequentially in the leaf worktree.

## Changed files and reasons

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — dated normalized log basename (`YYYY-MM-DD`- + id lowercased, `[^a-z0-9]+`→`-`), preflight-then-publish via `mktemp` staging, duplicate `batch_id` check, basename collision check, per-path logs-lane check through `validate-spec-path.ts` (`specPathFamily` + `decideSpecPath` via `bun -e`).
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — same restructure; repair entries require `unit_id`; `<repairs>.batches.yaml` written in the publish stage.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `read_acknowledgments?: Record<string, string>` on `HookStateData`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordReadAcknowledgment` (skips write on unchanged hash) and `setPendingLogReadUnlessAcknowledged` (hash check + registration in one `mutateHookStateStrict`, returns registered boolean).
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports and doc line.
- `.claude/hooks/posttool/posttool-read.ts` — exported `readCoversLogFrontmatter`, single disk read feeding coverage + sha256, silent acknowledgment on covering reads, `require.main === module` guard.
- `.claude/hooks/posttool/skill-completion.ts` — `recordSkillLog` uses the new helper; NOTICE only on registration; INFO `pending-log-acknowledged` when suppressed.
- `.claude/skills/{write-batch,arch-template-build-batch,design-compose-batch}/SKILL.md` — log sections use `skill-log-template.md` frontmatter fields and result/status semantics; `Route: whole-skill` before `## Summary`; `Coverage:` last line of Summary; reply contract gains `Coverage:` and `PARTIAL`/`FAILED`.
- `.claude/hooks/tests/fixtures/batch-logs/{complete,partial,failed}.md` — contract fixtures.
- `.claude/hooks/tests/batch-scripts.test.ts` — logDir moved to `.spec/testing/logs/test-batch-skill`; 10 new cases (normalization, lane failure, collisions, duplicate ids, last-batch atomicity, lane validation, review_only/no-path).
- `.claude/hooks/tests/posttool-read.test.ts` — acknowledgment recording cases + fixture contract checks.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — completion-side cases incl. single-mutation spy count.
- `.claude/hooks/tests/pretool-skill.test.ts` — complete-fixture DONE-collision case.
- `.claude/hooks/checksums.json` — regenerated last (also picked up a stale missing `browser-policy.ts` entry).

## Commands run

- `bun test --isolate ./.claude/hooks/tests/posttool-read.test.ts` — 13 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — 22 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 21 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 16 pass, 0 fail.
- `bun run hooks:selftest` — 1520 pass, 0 fail (101 files).
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing `test-audit-backlink-portfolio` `outputs_written` warnings only).
- `bun run hooks:typecheck` — clean.
- `bash -n` on both generators — clean.

## Known limitations

- `read_acknowledgments` grows by one entry per distinct covering-read path; no TTL/reset/prune per the locked design (recorded as the plan's open limitation).
- Acknowledgment hashes the disk bytes the hook reads; a rewrite between the tool returning and the hook firing is not a tested case (held disagreement, A's form shipped per design).

## Unverified criteria

None.
