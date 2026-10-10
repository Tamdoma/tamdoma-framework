# Brief 4 — finished-site-review U4: recording + replay test

## 1. Goal

Implement plan D9/D10: one real recorded `test-verify` rendered-review run over the `unacceptable` fixture, replayed deterministically in `hooks:selftest`, plus capture-layer checks over both committed fixtures. This is the leaf's proof unit — every prior unit (U1 capture library + CLI + fixtures, U2 subroutine doc + SKILL.md routes + blueprint inputs, U3 `rendered_review` kind + repair docs) is already committed in your worktree at HEAD `85fbc0401`.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` records one real `claude -p` session through `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, parent model `claude-sonnet-5-5`, effort `medium`, `--allowedTools Skill`, into a lane-dedicated trusted consumer dir `.temp/proof-34b/consumer-site-review` created under the **registered repo** `/home/ivan/Work/infra/tamdoma/framework/.temp/` (mirror `fixtures/composition-spine/scripts/capture.ts`: `acceptConsumerTrust`, rsync `.claude`, `integrations`, `shared` plus `package.json`/`bun.lock` into the consumer, strip `ANTHROPIC_API_KEY`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL` from env).
2. The recorded session dispatches `Skill: test-verify` with a `handoff.json` whose `inputs` carry `phase_handoff_path` + `previous_phase_handoff_path` (a producer-shaped handoff pointing at the `unacceptable` fixture's project root), `dist_root` = repo-absolute path to `.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist`, `route: 'render'` is NOT set — instead the handoff's `route` field names the subroutine-level dispatch the same way sibling recorded sessions do it (check `session-trace`/`inject-context` for how a single-subroutine handoff resolves; the simplest correct form is `handoff.route: 'render'` with `handoff.subroutine` forbidden per the dispatch contract, so use `handoff.objective` + route `render` and accept that the earlier render subroutines run too — OR the documented minimal alternative `handoff` with `route: 'render-minimal'`; pick what the inject-context contract actually supports and say which in the report). `outputs.log_path` points under the session tmp dir. The session runs to completion (up to the 30-minute `SESSION_TIMEOUT_MS`).
3. Recording output lands under `.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/` mirroring composition-spine layout: `handoff.json`, `session.json`, `transcript-child.jsonl`, `captures/` (hook captures), `output/` (the emitted `site-review/` dir contents: `site-review.json`, `findings.json`, `repairs.json`, capture manifest + PNG/JSON), `log.md` (the gate log), `meta.json` `{source, revision, captured_at, capture_command}` — revision is the worktree HEAD sha, source is the session's model+effort, capture_command is the bun command line.
4. The recorded run's `findings.json` contains the three seeded defects (`colors` on the wrong surface color, `missing-action` on the service page's contact action, `shape-fit` on the flattened price list) each naming its route and a `producer` — the recording proves the review's judgment layer end to end. If the real run misses one seeded defect, re-record once after checking the subroutine doc's judgment text is unambiguous; if it still misses, return a mismatch naming the missing judgment and the recorded findings verbatim.
5. `.claude/hooks/tests/finished-site-review.test.ts` passes and proves:
   a. the recording exists with `meta.json` source/revision/date/capture_command filled, `session.json` carrying exactly one `test-verify` dispatch and `checkChildTier` passing for `{model: test-verify's pinned child model, effort: its pinned effort}`;
   b. replay: the recorded `findings.json` through `bun .claude/skills/_shared/scripts/gate-repairs.ts emit` produces `repairs.json` with `kind: rendered_review` entries and `producer` passthrough; then `bun .claude/skills/_shared/scripts/batch-lane.ts repair` against a producer-filtered derived envelope (per the new `parallel.md` recipe) stages handoffs whose units carry `repair.kind: rendered_review` (assert via a `design-compose-batch` or `dev-assemble-batch` group present in the recording — if the recording produced only `operator` findings, return a mismatch instead of weakening);
   c. `assertSiteDistRoot`/`readBuildOriginRoutes` imported from the library over both committed fixtures: all `.build-origin.json` routes enumerate on both, every `DIST_ROOT_*` negative (absent input, missing dir, file-not-dir, empty dir, foreign build — two populated builds where `.build-origin.json` `build_id` differs from `project/.build-published.json`) returns its code;
   d. `run-site-capture.ts` with `SITE_REVIEW_CAPTURE_STUB=1` over `acceptable/` writes `capture-manifest.json` with 4 routes × 2 widths.
6. `bun test ./.claude/hooks/tests/finished-site-review.test.ts` green. Tests write only under `os.tmpdir()`, spawn only real CLIs, never a browser, never `claude`.
7. `fixtures/finished-site-review/README.md` documents the recording layout, the consumer path, the recapture command (`bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts`) and that recordings are never hand-patched.
8. Do NOT regenerate `.claude/hooks/checksums.json` in your commit — A regenerates it as the lane's last hook-tree write after your pick lands (lesson 2026-10-07). Do NOT touch files under `issues/`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/finished-site-review/plan.md` D9/D10, verification section
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` and `.claude/hooks/tests/composition-spine.test.ts` — the recording + replay pattern to copy wholesale
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `SkillLaunch`), `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`acceptConsumerTrust`)
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (the contract under test — read its inputs/outputs/judgment table)
- `.claude/skills/test-verify/scripts/run-site-capture.ts`, `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `.claude/skills/test-verify/kit/fixtures/finished-site-review/` (U1 surfaces)
- `.claude/skills/_shared/scripts/gate-repairs.ts`, `batch-lane.ts` repair CLI, `.claude/workflow/orchestrator/parallel.md` producer-filtered recipe (U3 surfaces)
- `.claude/skills/test-verify/SKILL.md` frontmatter (pinned model/effort for `checkChildTier`)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — real-CLI test conventions (`TAMDOMA_TEST_SPEC_ROOT` + `/.spec/...` log paths)

## 4. Change list and needed interfaces

Owned paths:

- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` (new)
- `.claude/hooks/tests/fixtures/finished-site-review/recordings/**` (new, generated artifacts committed)
- `.claude/hooks/tests/fixtures/finished-site-review/README.md` (new)
- `.claude/hooks/tests/finished-site-review.test.ts` (new)

Interfaces consumed (landed): `assertSiteDistRoot`, `readBuildOriginRoutes`, `captureFinishedSite`, `SITE_REVIEW_WIDTHS`, `SiteCaptureHalt` from `site-capture.ts`; `run-site-capture.ts --handoff --out`; `gate-repairs.ts emit`; `batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>`; the `rendered_review` kind in `ROUTE_KINDS['development-render-verify']`; `parallel.md`'s filtered-envelope recipe.

Shared test resource: the trusted consumer dir `.temp/proof-34b/consumer-site-review` — yours alone; the capture script may create it under the **registered repo** root, never inside the worktree's `.git` reach (it is gitignored under `.temp/`).

## 5. Do-not, reasons and exceptions

- Do not weaken a criterion: if the real recorded run's findings miss a seeded defect, follow criterion 4's re-record path, then mismatch — never shape the test around a weak run.
- Do not hand-edit any recording file after capture; re-record instead.
- Do not put a live `claude` call, a browser, or network in the test file — replay only.
- Do not modify U1–U3 surfaces (subroutine doc, capture lib, gate-repairs, batch skills, blueprints); a needed change is a mismatch return, exception a revised brief from A. Exception: an outright defect in U1/U2/U3 code that blocks the proof and needs no interface change may be fixed in your commit with the file named in the report.
- Do not run `generate-checksums`, do not touch `checksums.json`, do not write under `issues/`.
- The session is a real `claude` run: if `claude` on PATH fails auth, that is a mismatch to return (name the error verbatim); do not fake the recording.

Reasons restated: proof integrity (recording is the criterion-5 evidence), wave ownership, and the checksum regen ordering lesson.

## 6. Ordered steps

1. Read read-first files; write `capture.ts` mirroring composition-spine's driver (sync consumer, build a producer-shaped `handoff.json` for `test-verify` over the unacceptable fixture, `launchSkillSession`, collect captures/outputs into `recordings/review-unacceptable/`).
2. Run it for real; inspect the emitted `site-review.json`/`findings.json`/`repairs.json` for the three seeded findings and `unproven` array.
3. Write `finished-site-review.test.ts` (replay + dist-root negatives + stub capture census), run until green.
4. Write the fixture `README.md`.
5. Run `bun test ./.claude/hooks/tests/finished-site-review.test.ts`, `bun test ./.claude/skills/test-verify/test/site-capture.test.ts`, `bun run hooks:parity`, `bun run contracts:verify`; paste results.
6. Commit owned paths only: `U4: finished-site-review recording + replay test`.

Advisory size: ~4 new files plus recording artifacts; the live run dominates. Budget ~40 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus targeted: `bun test ./.claude/hooks/tests/finished-site-review.test.ts` and the capture script itself. `bun install` first if needed.

## 8. Done-when, evidence and report

All criteria green with pasted outputs, the recording committed verbatim, the test green. New test files need no trailer.

Changed files and reasons:
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — capture driver; syncs a consumer, fabricates producer outputs (assembly manifest/assignments/unit-specs, design inputs, writer content, stub project) under `.temp/proof-34b/site-review/`, prefights run-site-capture, then launches one real `claude -p` Skill:test-verify session over the unacceptable fixture and records under `recordings/review-unacceptable/`.
- `.claude/hooks/tests/fixtures/finished-site-review/README.md` — fixture/recording layout and recapture recipe.
- `.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/**` — the real-run recording: meta, handoff, session.json, transcript-child.jsonl, hook captures, committed inputs/ snapshot, and output/ (findings.json, repairs.json, site-review.json + 8 PNG/8 JSON captures, test-verify.log.md).
- `.claude/hooks/tests/finished-site-review.test.ts` — 12 tests: recording shape and tier pin, three seeded defects, emit replay into a rendered_review envelope, per-producer batch-lane repair staging + validate-handoff, and capture-layer checks (route enumeration, every DIST_ROOT_* code, stub capture census).
- `.claude/skills/_shared/scripts/batch-lane.ts` — real defect the proof exposed: a rendered review emits several findings for one unit_id, and repair() tripped the partition rule splitting them across batches. Now coalesces same-{producer, unit_id, kind} entries into one repair unit carrying all items.
- `.claude/workflow/orchestrator/parallel.md` — documents that coalescing under the per-producer recipe.

Live run outcome: verdict FAIL; 4 rendered_review findings (colors on `/` and `/services/drain-clearing`, missing-action and shape-fit on `/services/drain-clearing`), all producer=dev-assemble-batch; emit wrote 4 repairs; replay staged them into one dev-assemble-batch handoff after the merge fix.

Tests run: `bun test ./.claude/hooks/tests/finished-site-review.test.ts` — 12 pass 0 fail; `bun test ./.claude/skills/test-verify/test/site-capture.test.ts` — 12 pass 0 fail; `bun run hooks:parity` — 23 pass 0 fail; `bun run contracts:verify` — ok (pre-existing warnings only); `bun run hooks:typecheck` — clean; `bun run hooks:selftest` — 2279 pass, 2 fail, both pre-existing at lane HEAD 85fbc0401 (verified by stashing: shipped unit-execution catalog count 90-vs-88, T-LIVE shape findings 3-vs-0 — U3-era catalog drift, not this unit).

Known limitations: the fabricated producer tree lives only inside the recording's inputs/ snapshot; the replay test rematerializes it under a tmp repo via path-prefix rewriting. The handoff carries blueprint: null (context-build refuses blueprint on mode:direct); the model records blueprint/route into findings.json per the objective, as the recorded run did.

Unverified criteria: none.
