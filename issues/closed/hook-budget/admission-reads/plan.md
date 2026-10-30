# Plan: admission-reads

Sources: `brief.md`, `design.md` (binding: Q2 = 2a + 2026-10-29 correction). Base code is the violating implementation for every new condition; red is shown by running the new tests against base, no temporary edits needed.

## Read-first

- `.claude/hooks/AREA.md` — test conventions (one file per module, spec sandbox preload, run from repo root).
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission`/`main` structure; transcript read sites.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `latestVersionStamp`, `readTranscriptEntries` (whole-file).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `sessionTranscriptEnded` (module-private, whole-file), `openDeclaredOutputWindow` reclaim path, `blueprintDispatchMode`.
- `.claude/hooks/infrastructure/skill-registry.ts` — `findSkillFiles` recursive walk, `buildSkillRegistry`.
- `.claude/hooks/infrastructure/hook-logger.ts` — `emit` format `[tamdoma][WARN][code] msg k=v` (meta values truncated at 80 chars; pass `stage_durations_ms` as a JSON string).
- `.claude/hooks/infrastructure/session-lease.ts` — `leaseNow` env-seam precedent (`TAMDOMA_TEST_NOW_MS`).
- `.claude/hooks/tests/pretool-skill.test.ts` — spawnSync CLI fixture pattern (`CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`, fixture skills, resume-state/state fixtures).
- `.claude/hooks/tests/effort-evidence.test.ts`, `skill-registry.test.ts`, `blueprint-resolution.test.ts` — in-process module tests, `createTempProjectRoot`, `spyOn(fs, ...)` precedent.
- `learnings/LESSONS.md` — no directly applicable lesson; env-pin pattern noted (fixture pins use `process.chdir`/env binding, consistent with the `CLAUDE_PROJECT_DIR` spawn pattern already used).
- Base C4 verdict (recorded at plan synthesis, worktree @ HEAD, `/tmp/scratch-479` fixture below): exit 0 allow, reclaim happened (old record in `attempt_records`, new record in `skill_dispatches`), guard decision `allow` recorded.

## Decisions

- D1 — Backward line reader lives in `effort-evidence.ts` as an exported `readLastLines` generator (`function*`, newest-complete-line-first): `fs.openSync`/`fstatSync`/`readSync`/`closeSync`, initial tail window, grows backward until a line is complete or file start is reached. Design's "a shared backward line reader" resolves to this generator; `latestVersionStamp` consumes it until the first non-empty `version` string; `sessionTranscriptEnded` takes its first non-blank line. No `\r` stripping (base `split('\n')` parity; `JSON.parse` tolerates `\r`). Non-object JSON lines are skipped (named exception); unparseable lines are skipped, matching base `readTranscriptEntries`.
- D2 — `sessionTranscriptEnded` in `hook-state-tracking.ts` reuses the D1 reader (import from `./effort-evidence`; check no import cycle at typecheck — `effort-evidence` imports `hook-state-core` only). Semantics unchanged: invalid arg/unreadable/no non-blank line/non-object last line → `false`; `type === 'cost-state'` → `true`.
- D3 — Catalog discovery: replace `findSkillFiles` recursion with a single `readdirSync({withFileTypes:true})` of `resolveInClaude('skills')`; for each entry that is a directory or a symlink to a directory, named `SKILL_NAME_PATTERN`, not `_template`, push `<dir>/SKILL.md` if it exists. Same `readdirSync` order ⇒ `skills[]` order and first-registration wins unchanged. `findSkillFiles` export deleted (no other callers). `_shared/libraries/**` SKILL.md files (5) were never collected (their dirs fail the name pattern); behavior unchanged.
- D4 — New `.claude/hooks/infrastructure/admission-timing.ts`: `ADMISSION_TIMEOUT_MS = 8000` (mirrors `.claude/settings.json` Pretool Skill `timeout: 8` — unchanged, per criterion), `WARN_FRACTION = 0.75`, `warnAdmissionTiming({startedAt, now, marks, emit})`: elapsed = now - startedAt; emits one `emit('WARN','admission-timing', ...)` with `duration_ms` and `stage_durations_ms` (JSON string of a `stage→ms` map computed as differences of consecutive marks — disjoint by construction, sum ≤ duration) iff `elapsed >= WARN_FRACTION * ADMISSION_TIMEOUT_MS`. `startedAt` source: a `nowMs()` helper reading `TAMDOMA_TEST_ADMISSION_STARTED_MS` when it parses finite, else `Date.now()` — same env-seam precedent as `leaseNow`.
- D5 — Wiring in `pretool-skill.ts`: `main()` captures `startedAt` at entry and a `marks` map (`stdin_parsed`, `registry`, `admission`); `runAdmission` unchanged signature except marks passed via `AdmissionInput` (or a module-level marks object — pick smallest diff). `warnAdmissionTiming` is called once, exactly before each `exitAllow()`/`exitBlock` in `main()`'s normal flow: after `outcome` (block), before `deliverCompletionNotices`/`exitAllow` (allow), and on the non-framework-skill early path. Not emitted: `toolName !== 'Skill'` (not an admission), `hook-input-invalid` exitBlock (stdin never parsed; no admission ran — host-cancel-adjacent, and `startedAt` is the only mark), and `main()`'s outer catch `pretool-skill-error`... 
  - Revision: emit on the outer catch too when it fires (elapsed is real) — simpler rule: every `main()` return path after stdin parse warns when crossed; `toolName !== 'Skill'` and invalid-stdin stay unwarned (not Skill admissions).
- D6 — C4 fixture (the `/tmp/scratch-479` shape, generated in-test): `tempRoot` = mkdtemp + `git init`; 120 generated skills with `scripts/`,`test/`,`data` body dirs + `_shared/libraries/<lib>/SKILL.md` + `_template`; copy `.claude/schemas`; `.spec/config.md`, root `state.md` (workspace: website), workspace `state.md` `workflow_state: ready`; prior blueprint-mode handoff file; seed `.hook-state.json` (~9MB: unfinished record at key `new-direct.json` with `handoff_path` → blueprint handoff + `caller_transcript_path` → the big transcript, plus 4000 pad records); transcript ~35MB: 60k assistant lines (`version:'2.1.289'`) + final `{"type":"cost-state"}` line. Spawn `pretool-skill.ts` via spawnSync with the stdin JSON below. Assert exit 0 (recorded base verdict) + reclaimed evidence (new record session_id, old in `attempt_records`, `allow` guard decision row) + no `admission-timing` stderr line.
- D7 — Boundary-observation contract for "reads only from the end": `spyOn(fs,'readFileSync')` must see zero calls with the transcript path; `spyOn(fs,'readSync')` calls on that fd must all satisfy `position >= fileSize - totalReadForFd` (windows only at the tail) and `totalRead < fileSize`. This is the decided implementation surface (fs open/read) and is asserted directly, per blueprint-resolution.test.ts precedent.
- D8 — `test-scratch` skills' frontmatter mirrors existing fixture skills (`model`, `effort`, `context: fork`, `argument-kind: handoff`, `output-type: log`) so the effort guard accepts without a worker-name slot path.

## Interface notes

- `readLastLines(path: string, opts?: { window?: number }): Generator<string>` — yields complete lines newest→oldest; final partial line at file start still yields (base parity: last line without `\n` counts).
- `emit('WARN','admission-timing','...', meta)` — meta `duration_ms` (number), `stage_durations_ms` (JSON string ≤80 chars: 3-4 short stage names).
- `AdmissionInput` gains `marks: Map<string,number>` (or module-level in pretool-skill); marks written at: stdin parse end, `getSkillByName` end, `runAdmission`/`leaseAdmission` return.
- `openDeclaredOutputWindow` is the real-boundary entry for `sessionTranscriptEnded` tests (it stays module-private; tests drive the reclaim path and its `attempt_records` + refusal observable).

## Checklist / waves

Wave 1 (3 units, disjoint owned paths):

- U1 — Owns `.claude/hooks/tests/admission-tail-reads.test.ts` + product `.claude/hooks/infrastructure/effort-evidence.ts`, `hook-state-tracking.ts`. Covers C1 (incl. exception case, all boundary/last-line-longer-than-window cases, refusal on unreadable).
- U2 — Owns `.claude/hooks/tests/admission-skill-catalog.test.ts` + product `.claude/hooks/infrastructure/skill-registry.ts`. Covers C2 (same-set vs walk replica, no-body-descend, `_template`, symlinked dir, dup order).
- U3 — Owns `.claude/hooks/tests/admission-timing.test.ts` + product `.claude/hooks/infrastructure/admission-timing.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/settings.json` (unchanged — asserted by test? no: criterion says timeout unchanged; the test asserts the module constant equals settings value via reading settings.json). Covers C3.

Wave 2 (1 unit):

- U4 — Owns `.claude/hooks/tests/admission-scratch-479.test.ts`. Depends on U1+U2 product code (parity test is meaningless before the change lands). Independent of U3 (fast admission → no warning; also asserts no `admission-timing` line, so keep in wave 2 after U3 too).

Docs: no agent or human doc claims any touched internal (searched `.claude/docs`, `.claude/README.md`, AREA files, `docs/`); one line: no doc affected.

## Criterion proofs

| C | Observation | Command (via akrogon run-check) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `openDeclaredOutputWindow` reclaim + `latestVersionStamp` return values and fs read positions on scratch transcripts in tmp | `bun test ./.claude/hooks/tests/admission-tail-reads.test.ts` from repo root | seconds | on any change to tail-read code or its tests |
| 2 | `buildSkillRegistry()` skills paths vs test-local recursive walk replica on a fixture tree + real tree | `bun test ./.claude/hooks/tests/admission-skill-catalog.test.ts` | seconds | on skill-registry changes |
| 3 | stderr lines of spawned `pretool-skill.ts` on fixture admissions with env-pinned start (≥75%: exactly one WARN with `duration_ms`+`stage_durations_ms`; <75%: none; slow block path: one) + module boundary unit via `-e` probe | `bun test ./.claude/hooks/tests/admission-timing.test.ts` | seconds | on pretool-skill/admission-timing changes |
| 4 | exit code, hook-state records and stderr of spawned base-vs-new admission over generated #479-shaped scratch | `bun test ./.claude/hooks/tests/admission-scratch-479.test.ts` | minutes (generates ~44MB once per run) | on any owned-surface change |

Proof-command correction (2026-10-29, review B F4): the original commands lacked the `./` prefix; Bun 1.4.4 treats a bare `bun test .claude/...` argument as a name filter that matches no files, so every criterion proof would silently find zero tests. Same test files and cases run; a deliberate product break (whole-file `readSync`) fails under the corrected commands, shown by `check-f3-deliberate-break` (5 fail). Old text replaced above; the green runs cited in `implementation/report.md` all used the explicit-path form.

`bun run hooks:typecheck` as a type gate before `implement` finishes; no whole-suite requirement (brief names none — `merge_checks.verify` at merge covers the rest).

## Checkable conditions → cases

- C1a "reads only from the end back to the needed boundary": `sessionTranscriptEnded` via `openDeclaredOutputWindow` reclaim (seeded blueprint record, transcript ends `cost-state`) — fs-spy asserts no `readFileSync` on the path, all `readSync` positions inside `[size-totalRead, size)`, totalRead ≪ 35MB file; `latestVersionStamp` same assertions. Base red: `readFileSync` called on the path.
- C1b "same results as base": reclaim succeeds on `cost-state` last line; reclaim refuses (throw `Blueprint dispatch admission refused`) when last line is an assistant entry — both match base semantics; unreadable `caller_transcript_path` → refused (base parity); undefined path → refused.
- C1c "last line longer than the first read window": last `cost-state` line ~100KB; read positions show the read grew backward until the full line was found (positions form a contiguous tail covering ≥ the line). Stamp: last line a ~100KB versioned assistant line.
- C1d exception: transcript with line `5` (parses non-object) *after* the last version line → `latestVersionStamp` returns the tail's stamp (base returned `null` — recorded red).
- C1e edge: all-blank file → `false`/`null`; `version` earlier than another's → the last stamp wins.
- C1f "needed boundary" for stamp: version line ~2MB from EOF of an 8MB file → totalRead < fileSize.
- C2a same set: test-local replica of base `findSkillFiles` (recursive, name check, `_template` skip, symlink-follow) run over the fixture tree AND over the real `.claude/skills`; compare `Set` of collected paths to `buildSkillRegistry()`'s parsed paths. On base this holds; after the change it must still hold.
- C2b no body descend: `spyOn(fs,'readdirSync')` — after `buildSkillRegistry()`, no call's path is a descendant of a skill dir (fixture has `scripts/`,`test/`,`data` inside each skill + `_shared/libraries`). Base red: 100+ body-dir reads.
- C2c `_template` skipped, symlinked skill dir followed (fixture symlink → `test-symlink-target` dir), duplicate-name first-wins preserved (existing `skill-registry.test.ts` covers; keep green).
- C3a ≥75% allow: env `TAMDOMA_TEST_ADMISSION_STARTED_MS = Date.now()-7000`, fast fixture admission exits 0, stderr has exactly one `admission-timing` line containing `duration_ms=` and `stage_durations_ms=`; parse and assert duration_ms ≥ 6000 and stage values non-overlapping (nonneg, sum ≤ duration).
- C3b <75%: same fixture without env pin → exit 0, zero `admission-timing` lines.
- C3c threshold edge (module probe, `bun -e`): `warnAdmissionTiming` at elapsed 5999 → silent; 6000 → warns.
- C3d block path: same pin + stdin for a session that blocks (e.g. host-version floor: transcript `version:'2.1.0'` last stamp) → exit 2 + exactly one warning line.
- C3e exactly-one: both slow cases assert count === 1 (fail-on-warn-path-wired-twice).
- C4a same verdict: exit 0 + allow evidence + reclaim evidence + zero `admission-timing` lines (fast on this machine). Verdict constant from recorded base run.

## Red outputs (recorded at plan.synthesis)

Run through `akrogon run-check`; logs under `issues/open/hook-budget/admission-reads/implementation/`.

- `tail-reads` on base (check-tail-reads-1793263208034): 9 fail / 6 pass — every fs-spy assertion caught `readFileSync must not touch the transcript` (received 1 call) and the named-exception case got `null` (base aborts the whole scan on a non-object line); refusal/no-transcript cases green on base (preserved semantics).
- `catalog` on base (check-catalog-1793263242229): 2 fail / 2 pass — `does not enter skill body directories` received 24 body `readdirSync` calls (test-alpha/scripts,test,data/... ×3 skills + _shared/libraries walk); fixture same-set failed with base registering `.claude/skills/_shared/libraries/dev-nested-lib/SKILL.md`. Real-tree same-set green on base (base walk and the depth filter agree there).
- `timing` on base (check-timing-1793263244594): 4 fail / 1 pass — no `admission-timing` line emitted in slow-allow and slow-block cases (0 lines); probes failed on missing `admission-timing.ts` (new module).
- `scratch-479` on base (check-scratch-479-1793263246894): 2 pass — parity test green on the base by construction (recorded base verdict: exit 0 allow, reclaim applied, allow guard decision).

## Post-implementation results

All four files green on the leaf (tail-reads 15/15, catalog 4/4, timing 5/5, scratch-479 2/2); adjacent suites effort-evidence + skill-registry + pretool-skill 89/89 green; `bun run hooks:typecheck` clean. Test-commit `63cf9d2` precedes product commit `152c6e3`; one assertion relaxed after first green run (tail-window total may equal file size when the last line spans the needed boundary — documented in `assertTailOnly`).

Deviation notes: the D5 wiring emits on every `main()` path that returns after stdin parse (slow non-framework admission, slow block, slow allow); invalid-stdin and `toolName !== 'Skill'` paths return before an admission exists and emit nothing. The `TAMDOMA_TEST_ADMISSION_STARTED_MS` seam mirrors `leaseNow`'s `TAMDOMA_TEST_NOW_MS` — deterministic timing proof without a 6-second wait; no production behavior changes when unset.

## Implementation notes

- 2026-10-29 check.repair B: Move the reclaim transcript observation outside `mutateHookStateStrict` and recheck the observed dispatch identity under the lock, as design.md Q2 requires “transcript reads outside mutateHookStateStrict” (review B F2).
