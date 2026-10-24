# Worker brief R2 — re-record the pilot-trials snapshot on the repaired head (F3)

## 1. Goal

Re-run the planned live recording on the repaired implementation and refresh the committed snapshot so C7 proves a session running the *repaired* instructions (floor applies with `--publisher`, empty facts are uncovered, fact ids carry the judgments index). Readiness grant: max 3 `trial --record-snapshot` recording attempts, operator's local claude login; 2 attempts are used — this is attempt 3, the last one. Plan contract: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md`; findings: `…/topic-facts-research/review-B.md` (F3).

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-r2` (your cwd, detached HEAD at lane `2ee1aa616`).

## 2. Acceptance criteria

1. Exactly ONE recording attempt: `PI_SESSION_DIR=.temp/pilot-trials bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --seed fixture-network --record-snapshot`. If it fails for any reason, STOP and report — do not retry, do not re-record.
2. `bun test ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` green after constants update.
3. `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` and `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` still pass.

## 3. Read-first

- `review-B.md` F3 section
- `plan.md` D10 + Verification
- `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` (REVIEWED constants + assertions)
- `implementation/report.md` U3 section (how the prior successful recording was run: env var, commit shape, evidence kept)
- skills/implement-issue `ponytail.md`

## 4. Change list

1. Run the recording once with `PI_SESSION_DIR=.temp/pilot-trials` (timeout ≥ 900s — the prior run took ~8 min). Note the new manifest `revision`, `captured_at`, `command` and session dir.
2. Update the three `REVIEWED_*` constants in `topic-facts-snapshot.test.ts` strictly from the new recording — pick one answering excerpt and one off-topic title the same way U3 did (prefer a page whose facts show the new indexed id formula). Never invent or hand-patch recorded output; constants are filled only from the recorded session's `topic-facts.json`.
3. Commit A (snapshot): every changed file under `.claude/workflow/scripts/fixtures/pilot-trials/` (snapshot files + manifest) in one commit, trailer: `Test-Change: <each changed test-path file or a summary line per file> re-recorded pilot-trials snapshot on the repaired finalize contract (review F3)`. List each file on its own trailer line as prior commits did.
4. Commit B (constants): the REVIEWED_* update, trailer `Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts review F3: REVIEWED constants refilled from the re-recorded session`.
5. Keep evidence in your report: `.temp/pilot-trials/<new-dir>` path, session id, duration, cost if reported, whether the new `topic-facts.json` still shows colliding fact ids, and whether any page's captures were unusable/empty-facts under the repaired rules. Then `rm -rf .temp/pilot-trials/<new-dir>` after the commit — the .temp dir is untracked and only evidence.
6. Run §8 checks.

## 5. Do-not

- Do not retry a failed recording (grant exhausted at 3; report the failure instead).
- Do not hand-patch any file under `fixtures/pilot-trials/` — the snapshot must be recorder output only.
- Do not touch `topic-facts.ts`, `build-pools.ts`, fixtures outside `pilot-trials`, or any other test file.
- Do not edit `plan.md`/`design.md`/`review-*.md`.
- Reasons: grant limit + recording integrity. Exceptions: none.

## 6. Ordered steps

Read → record once → inspect new `topic-facts.json` → fill constants → commit A → commit B → checks → report.

Advisory: ~2 files edited, ~15 turns (recording dominates).

## 7. Commands

- Recording: `PI_SESSION_DIR=.temp/pilot-trials timeout 900 bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --seed fixture-network --record-snapshot`
- `akrogon run-check --name r2-rec-snapshot -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts`
- `akrogon run-check --name r2-rec-fixture -- bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`
- `akrogon run-check --name r2-rec-cases -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`

Install deps first if node_modules absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. `akrogon run-check` needs `--leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research`. Cite each `check <label>: <exit> <path>` line.

## 8. Done-when, evidence, report

Recording committed unmodified, constants refilled, checks green. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Plus: recording evidence (dir, session id, duration, cost), collision check result, unusable-capture count in the new recording.
