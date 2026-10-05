# Sub-brief 2: consumer builder revision + scratchAssets options

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/model-run-harness-u2

## 1. Goal

Plan.md D7: `createAcceptanceConsumer` builds from an arbitrary commit and can skip probe-skill scratch assets, backing done-criterion 5's rebuild half.

## 2. Acceptance criteria

1. `AcceptanceConsumerOptions` gains `revision?: string` and `scratchAssets?: boolean` (default true).
2. With `revision` set, the consumer contents equal `git archive <rev>` of the source repo, not HEAD. `AcceptanceConsumer.revision` records the resolved rev (input or resolved sha).
3. `scratchAssets: false` skips `materializeScratchAssets`: no `test-context-probe*` skills under consumer `.claude/skills`, no `.temp/context-acceptance/scratch-hook.ts`.
4. `DirtyWorktreeError` still throws for any build on a dirty source worktree (locked: kept for all revisions).
5. Trust check stays BEFORE folder deletion: untrusted `claudeJsonPath` fixture → `ConsumerTrustError`, consumer dir untouched.
6. Default options produce today's behavior exactly (HEAD archive, scratch assets present) — context-acceptance callers unchanged.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-rewrite-tooling/model-run-harness/plan.md` D7.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (the whole file; only file edited).
- `issues/chart/skill-rewrite-tooling/model-run-harness/design.md` leaf architecture section.
- This skill folder's `ponytail.md`.
- Lessons: `fs.mkdtempSync(os.tmpdir() + '/')` for scratch repos outside any git parent; run tests with `./` prefix.

## 4. Change list and interfaces

Owns:
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (edit)
- `.claude/hooks/tests/context-acceptance-consumer-rev.test.ts` (new)

Edits (smallest diff):
- `AcceptanceConsumerOptions` + `revision?: string`, `scratchAssets?: boolean`.
- `createAcceptanceConsumer`: `const revision = runGit(['rev-parse', options.revision ?? 'HEAD'], sourceRoot)`; archive `revision` not `HEAD`; tar name uses the resolved sha slice; `materializeScratchAssets` gated on `options.scratchAssets !== false`; returned `revision` = resolved sha.
- Keep dirty check, trust-before-delete, injector rewrite, `git init`, `bun install --frozen-lockfile` unchanged.

## 5. Do-not, reasons and exceptions

- Do NOT weaken `DirtyWorktreeError` for non-HEAD revs — locked decision kept (B conceded it is compliant).
- Do NOT write the trust store or touch `~/.claude.json` — read-only trust check stays.
- Do NOT change `CONSUMER_ROOT`, injector rewrite, env scrubbing, or install step.
- Interface/name conflicts or requirements needing other files are a mismatch: return evidence, do not change scope.

## 6. Ordered steps

1. Read the file; make the edits.
2. Test: build a scratch source repo in `mkdtempSync` (git init, commit A with `.claude/x.txt`=v1, commit B with v2; tiny `package.json` + `bun.lock` produced by one real `bun install` so `--frozen-lockfile` passes); fake trust `claudeJsonPath` fixture `{"projects":{<consumerRoot>:{"hasTrustDialogAccepted":true}}}`.
   - `revision: <A-sha>` → consumer has v1; `scratchAssets: false` → no probe skills.
   - default (no options beyond root/claudeJsonPath/consumerRoot) → HEAD contents + probe skills present (fixture skills exist at FIXTURE_ROOT; if the fixture repo's `.claude/skills` scratch assets require the framework FIXTURE_ROOT it still reads from the real framework dir — fine).
   - dirty source (uncommitted file) → `DirtyWorktreeError` for both HEAD and non-HEAD.
   - trust fixture missing/false → `ConsumerTrustError` and consumer dir not recreated.
3. Deliberate break evidence: archive HEAD when rev given → test red.
4. Run the changed-test command; keep red/green evidence.

Advisory size: ~2 files, under 40 turns. `bun install` on a 1-file fixture repo is seconds; do not copy framework's real package tree.

## 7. Commands

`AKROGON_BASE=e79e424daec082fc27a9aa2ea42dae0e704064d5 bun run test_changed` plus targeted `bun test ./.claude/hooks/tests/context-acceptance-consumer-rev.test.ts`.

## 8. Done-when, evidence and report

All criteria proven with pasted results. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
