# Worker brief 4 (unit U5) — live stage captures under `recordings/coverage-unavailable-guard/`

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard-u5
Skill: test-audit-backlink-portfolio
Leaf: coverage-unavailable-guard

## 1. Goal

Build the capture driver `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` (adapting the pull-rebuild driver) and record one real `claude -p` session per changed stage (plan D10/D11): `service-page-coverage`, `diff-vs-prior-run`, `render-team-report`, `render-client-report`, `whole-skill-analysis`. Commit the driver+README first, then the five recordings.

## 2. Acceptance criteria

- `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` runs the full capture: builds a replay consumer from committed HEAD (`createReplayConsumer`, refuses dirty tree — so driver commit must land before sessions), seeds each stage's run folder, launches `claude -p` via `launchSkillSession` (`model: claude-sonnet-5-5`, `effort: medium`, `skipPermissions: false`, prompt invokes the Skill tool with the stage handoff), and writes per stage: `input/` `handoff.json` `session.json` `transcript-child.jsonl` `captures/` `output/` `meta.json` (source, revision_hint, captured_at, command).
- Stage seeds:
  - `service-page-coverage` (route `service-page-coverage`): pull-slice run + rebuild entry outputs + `--shared-pack-root` pointing at a consumer copy of `kit/fixtures/coverage/no-inventory-pack/`. Transcript must contain `service-page-coverage.ts`. Output must contain `analysis/coverage-findings.json`.
  - `diff-vs-prior-run` (route `diff-vs-prior-run`): same seeded run + a prior pack at consumer `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site_slug>/` (use fixture `10-unavailable-coverage`'s prior-pack files, or copy the pattern). Handoff binds `current_run_artifacts` as the run root path + the four artifact paths and `site_slug`. Output must contain `analysis/diff.json`; transcript must contain `unavailable`.
  - `render-team-report` and `render-client-report` (matching routes): seeded run from the coverage stage (coverage-findings.json present, all-unavailable) + `findings.json` assembled with `coverage_findings` from the coverage output + minimal but complete `link_grade_summary`, `link_grade_findings`, `toxic_links_summary`, `patent_findings` (one `us-6285999`-cited patent finding), `competitor_benchmark`, `disavow_summary`, `raw/toxic-links.csv`, `manifest.disavow_justification`, and `run_diff` bound inline (baseline sentinel is fine, or reuse the diff stage output). Output must contain the report file; report content must include the unavailable reason and none of the six `recommendation_seed` phrase ids.
  - `whole-skill-analysis` (route `analysis`): seeded pull-slice run + shared-pack-root as for the coverage stage. The stage runs as far as it honestly gets (downstream leaves may not complete; agent-authored artifacts are evidence, not required outputs). Transcript must contain `service-page-coverage.ts`; output must contain `analysis/coverage-findings.json`.
- `kit/fixtures/recordings/coverage-unavailable-guard/README.md` mirrors the pull-rebuild README: consumer description, launch params, per-stage table.
- After capture, run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — every `coverage-unavailable-guard recordings` test must pass; paste the output.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts` (copy this file's structure wholesale; change stage table + seeds)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/README.md`
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` (the replay assertions your recordings must satisfy)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/render-client-report/01-baseline-clean/input.json` (report input shape)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, trust key cleanup)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` + `render-client-report.md` (required inputs)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / interfaces

Owns: `kit/fixtures/recordings/coverage-unavailable-guard/` (capture.ts, README.md, five stage dirs).

Interfaces: routes `service-page-coverage`, `diff-vs-prior-run`, `render-team-report`, `render-client-report`, `analysis` must exist in SKILL.md (landed by U4 — verify before capture). The seeding env `state.md` needs `workspace: seo` and stale `session-lease.json` must be cleared between sessions (the template shows both).

## 5. Do-not

- Do not hand-patch any recorded output — recordings are real-session evidence only.
- Do not run paid Ahrefs calls or use `AHREFS_API_KEY`.
- Do not edit `pull-rebuild-scripts` recordings or other leaves' files.
- Do not commit recordings before the driver commit (consumer archives HEAD).
- If a stage's doc doesn't match reality or a session fails for a structural reason, return a mismatch with the transcript — do not fake the recording.

Reasons: the standing-design pre-spine rule (one real claude -p call per changed stage, replayed by the leaf's own check). Exceptions need a revised brief from A.

## 6. Ordered steps

1. Copy the pull-rebuild capture driver, rename paths/stages, adapt seeding (pack copy, prior pack, report inputs, findings.json assembly).
2. Commit driver + README only.
3. `bun <driver>` — run all five sessions (each may take ~1-2 min).
4. Verify each recording satisfies the test's expectations; commit the five stage dirs.
5. Run the leaf test file; paste results.

~3 files created + 5 recordings, ≤40 turns.

## 7. Commands

Your changed-test command:
```
AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```
Also: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts`.

## 8. Done-when, evidence, report

Five recordings committed; recordings tests green; driver+README committed. Return commit IDs plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
