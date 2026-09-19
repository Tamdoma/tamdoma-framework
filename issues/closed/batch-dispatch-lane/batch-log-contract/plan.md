# Plan: batch-log-contract

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: both generators stream-write with `log="$l_rel/$id.md"` and no lane check; the three batch SKILL.md files emit plain-Markdown logs; `posttool-read.ts` clears only pending-matched reads; `skill-completion.ts:130` registers unconditionally.

## Decisions

- D1: Log basename is `<YYYY-MM-DD>-<normalized-id>.md` where normalized-id is the handoff id lowercased with every run of `[^a-z0-9]` collapsed to one hyphen (`tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\+/-/g'`, no trimming). Date comes from `date +%F` at generation. Handoff `id` and handoff filename are unchanged; only `outputs.log_path` changes.
- D2: Both generators restructure to preflight-then-publish: compute every handoff object into a `mktemp -d` staging dir, run all validations (existing blueprint/dangling checks, duplicate `batch_id` in the assignments array, basename collisions across the whole run, lane check per `outputs.log_path`, repair entries require `unit_id`), then copy all staged files into `handoff-dir` and write `<repairs>.batches.yaml` (repair generator only) only after every check passes. Any failure exits 1 naming the offending path or colliding pair before any file is published. The review_only/missing-path item selection at `make-batch-handoffs.sh:84-86` is unchanged.
- D3: Lane check runs `specPathFamily` and `decideSpecPath` from `.claude/hooks/validation/validate-spec-path.ts` via a `bun -e` require, same pattern as the existing `yaml2json` helper: `specPathFamily(normalizePath(p), activeWorkspace()) === 'logs' && decideSpecPath(normalizePath(p), activeWorkspace()).allowed`. This mirrors the Write hook's lane decision without widening it.
- D4: The three batch SKILL.md log sections adopt the `skill-log-template.md:2-10` frontmatter (`skill`, `task`, `started`, `completed`, `status`, `result`, `written`, `failed`, `warnings`) and its semantics: `status: success|partial|failed`, `result: DONE|PARTIAL|FAILED`, residue Coverage implies partial/PARTIAL. Body gains `## Summary` ending with `Coverage: complete` or `Coverage: residue: <obligation>` as its last line (validate-log-route.ts requires this on every lane log write) and keeps `Route: whole-skill` before `## Summary` (all three skills have no `subroutines/` dir, so whole-skill is valid). Reply contract gains the `Coverage:` line and `PARTIAL`/`FAILED` results per `_template/SKILL.md:300-307`.
- D5: `posttool-read.ts` records `read_acknowledgments[normalizeRepoRelative(filePath)] = sha256(content)` for every Read satisfying the coverage rule, hashing the same disk bytes the coverage check reads (held disagreement resolved to A's form; hook input carries no full content for bounded reads). Recording is silent, never blocks, never resets or expires anything, and skips the state write when the stored hash already matches. `readCoversLogFrontmatter` is exported for tests and `main()` is wrapped in `require.main === module` (hook-syntax tests only spawn it as an entrypoint).
- D6: `hook-state-core.ts` gains `read_acknowledgments?: Record<string, string>` on `HookStateData`; `hook-state-tracking.ts` gains `recordReadAcknowledgment(path, hash)` and `setPendingLogReadUnlessAcknowledged(logPath): boolean`, which inside one `mutateHookStateStrict` hashes the current file bytes and registers the pending entry only when the hash differs from the stored acknowledgment (missing/unreadable file registers). `skill-completion.ts` `recordSkillLog` calls the new helper and emits the pending-log notice only when it registered, plus an INFO `pending-log-acknowledged` when suppressed. Facade `hook-state.ts` re-exports both helpers and documents the field.
- D7: Tests: `batch-scripts.test.ts` moves `logDir` to the root logs lane `.spec/testing/logs/test-batch-skill` (spawned scripts inherit `TAMDOMA_TEST_SPEC_ROOT` from the bunfig preload, so `.spec` resolves into the sandbox) and adds the criterion-1/2 cases; `posttool-read.test.ts` adds acknowledgment cases and the three fixture logs under `.claude/hooks/tests/fixtures/batch-logs/`; `pretool-skill.test.ts` adds the complete-fixture DONE-collision case beside the existing log-collision tests; `subagent-stop-completion.test.ts` adds the completion-side cases, asserting the single mutation by counting `.hook-state.json.tmp` `fs.writeFileSync` calls via `spyOn(fs, 'writeFileSync')` around an in-process `setPendingLogReadUnlessAcknowledged` call.
- D8: After all hook-tree edits, regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree (checksums-after-edits lesson).

## Read-first

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` (streaming loop lines 80-112, selection at 84-86)
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` (chunk build 75-82, write loop 97-112)
- `.claude/hooks/validation/validate-spec-path.ts` (`specPathFamily`, `decideSpecPath`, `normalizePath`, logs patterns)
- `.claude/hooks/posttool/posttool-read.ts` (coverage rule lines 34-57)
- `.claude/hooks/posttool/skill-completion.ts` (`recordSkillLog` line 129)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`setPendingLogRead` line 378, `findMatchingPendingLogPath` line 429)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`HookStateData` line ~120, `mutateHookStateStrict` line 443)
- `.claude/hooks/pretool/pretool-skill.ts` (DONE collision check lines 65-80)
- `.claude/workflow/templates/skill-log-template.md` (frontmatter lines 2-10)
- `.claude/hooks/validation/validate-log-route.ts` (Route/Coverage write-time contract)
- `.claude/hooks/tests/batch-scripts.test.ts`, `posttool-read.test.ts`, `pretool-skill.test.ts`, `subagent-stop-completion.test.ts` (fixture and spawn conventions)
- `.claude/skills/{write-batch,arch-template-build-batch,design-compose-batch}/SKILL.md` (log sections)

## Interfaces

- `read_acknowledgments: Record<normalizedRepoRelativePath, sha256hex>` in workspace hook state; written only by posttool-read, read only inside the pending-registration mutation, overwritten per path, never enumerated for enforcement.
- `recordReadAcknowledgment(filePath: string, contentHash: string): void` — hook-state-tracking.
- `setPendingLogReadUnlessAcknowledged(logPath: string): boolean` — hook-state-tracking; true when a pending entry was registered.
- `readCoversLogFrontmatter(filePath: string, readInput: { offset?: number; limit?: number }): boolean` — exported from posttool-read.ts.
- Generator stderr contract: `make-batch-handoffs: <reason>: <path-or-ids>` on exit 1 (existing prefix style).

## Ordered checklist

1. `hook-state-core.ts`: add `read_acknowledgments` field; `hook-state-tracking.ts`: add `recordReadAcknowledgment` and `setPendingLogReadUnlessAcknowledged`; `hook-state.ts`: re-export and document.
2. `posttool-read.ts`: export `readCoversLogFrontmatter`, hash covering reads, record acknowledgment, keep pending-clear behavior, guard `main()`.
3. `skill-completion.ts`: `recordSkillLog` calls `setPendingLogReadUnlessAcknowledged`, notice only on registration.
4. `make-batch-handoffs.sh`: normalize+log-basename build, preflight validations, staged publish.
5. `make-repair-handoffs.sh`: same restructure plus `unit_id` presence check; `batches.yaml` written in publish stage.
6. Three SKILL.md log sections: template frontmatter, `## Summary` + `Coverage:` last line, reply contract update.
7. Fixture logs `complete.md`, `partial.md`, `failed.md` under `.claude/hooks/tests/fixtures/batch-logs/`.
8. Test edits per D7.
9. `generate-checksums.ts` last, then verification.

## Acceptance criteria

1. `bun test --isolate .claude/hooks/tests/batch-scripts.test.ts` covers for both generators: uppercase/underscore/no-date id-prefix produces a lane-valid basename; invalid log dir exits 1 before any handoff file exists; two ids normalizing to the same basename exit 1 naming both; duplicate batch ids exit 1 naming both (batch generator; repair generates its own sequential ids); last-batch failure leaves no earlier handoff file; review_only/missing-path selection unchanged.
2. A test runs `specPathFamily`/`decideSpecPath` on each emitted `outputs.log_path` and gets the logs lane.
3. The three SKILL.md log sections use the template field names and result/status semantics; the three fixture logs pass `readCoversLogFrontmatter` for a covering bounded read; the complete fixture is rejected by the DONE collision check (exit 2, `log-collision`).
4. `posttool-read.test.ts` and `subagent-stop-completion.test.ts` show: covering Read records the hash; offset>1, short limit, and unreadable file record nothing; identical-bytes completion registers nothing; changed-log completion registers; completion before any Read registers and a later covering Read clears; check+registration in one `mutateHookStateStrict`; acknowledgment never blocks/resets/expires.
5. `bun run hooks:parity`, `bun run hooks:selftest`, `bun run contracts:verify` pass; `bun run hooks:typecheck` clean.

## Verification

```text
bun test --isolate .claude/hooks/tests/batch-scripts.test.ts
bun test --isolate .claude/hooks/tests/posttool-read.test.ts
bun test --isolate .claude/hooks/tests/subagent-stop-completion.test.ts
bun test --isolate .claude/hooks/tests/pretool-skill.test.ts
bun run hooks:typecheck
bun run hooks:parity && bun run hooks:selftest && bun run contracts:verify
```

## Open limitation

`read_acknowledgments` grows by one entry per distinct covering-read path and is never pruned — the design forecloses TTL/reset/drop. State file size grows with use; acceptable per the locked mechanism.

## Dependencies

None. `batch-read-inputs` is blocked by this leaf and will add its item validation to the preflight stage introduced here.

## Operator actions

None — the design names no credentials or `.env` keys.

## Implementation notes

2026-09-18, B at implement:

- N1 (refines D5): `posttool-read.ts` reads the file once per invocation; the same `content` string feeds both the coverage check and the sha256. No second `readFileSync`.
- N2 (refines D3): the lane-check `bun -e` resolves `specPathFamily`, `decideSpecPath`, `normalizePath` from `.claude/hooks/validation/validate-spec-path.ts` and `activeWorkspace` from `.claude/hooks/infrastructure/paths.ts`, both by absolute repo path. A null `normalizePath` result (non-.spec path) is a lane failure.
- N3 (refines D2): staging uses `mktemp -d` with a `trap` cleanup; publish is a move/copy loop that runs only after every validation passes. `mkdir -p "$h_abs"` may stay early — creating the directory is not a file write. The repair generator's `<repairs>.batches.yaml` is written in the publish stage, not before validation.
- N4 (refines D7): the `pretool-skill.test.ts` collision case reuses `writeHandoffWithDeliverableDir` + `writeResumeState` and copies the complete fixture into the temp root's logs lane at the handoff's declared `log_path`.
- N5 (refines D7): fixture bounded-read limits are computed from each fixture's actual frontmatter line count, never hardcoded.
- N6 (refines D4): `task:` in batch log frontmatter is `batch <batch_id>`; `started`/`completed` are ISO8601 written by the worker; `warnings` counts warning lines (0 when none).
