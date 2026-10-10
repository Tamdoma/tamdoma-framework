# Sub-brief 4 — post-build-gate.md rewrite + recorded build-verify run + replay test (plan U4, decisions D8, D9, D10)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u4`
Lane HEAD (your base): `8edbc3485` — U1/U2/U3 already landed: `verification-gates.json` is routes-bound (`default`, `build-verify`, `page-assembly-finalize`; four gates `enabled: false`), `SKILL.md` maps `build-verify: [phases/build-verify, phases/post-build-gate]`, and `skill-completion.ts` resolves `${dist_root}` from the dispatch's published build record.

## 1. Goal

Replace `post-build-gate.md`'s hand-kept gate command list with a read of the one gate list (criterion 6), record one real `dev-build-astro` `build-verify` run following the changed doc (criterion 11), and add a blocking replay test in `bun run hooks:selftest`.

## 2. Numbered acceptance criteria

1. `post-build-gate.md` contains no hand-enumerated `verify-*.js` command list. Its Process section says (in plain doc language): read `.claude/skills/dev-build-astro/verification-gates.json`; for each gate where `enabled` is not `false` and the current route is in `routes`, run `bun <skill-root>/<script>` with `args` placeholders substituted — `${key}` from handoff inputs/outputs, `${dist_root}` from `<project_path>/.build-published.json` `built_root`; an unbound placeholder halts with the named input error (name `GATE_INPUT_UNBOUND` to match the hook). File order is run order.
2. The `## Hook-Enforced Gates` doc section is updated: `phases` array matching bullet replaced with the routes/`enabled`/`GATE_*` semantics; the bullet list that says `mockup-prefix` runs "in the registered development gate" is fixed (it is no longer a consumer gate).
3. `.claude/docs/validation.md` lines citing `dev-build-astro/verification-gates.json` (e.g. :46, :53 "Development gate enforced by…") are updated to say the gates bind the build-producing routes, not the `development` phase.
4. One recorded real run exists at `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` containing `meta.json` ({model, child_models, argv, captured_at, session_id, leaf_revision}), `session.json`, `child-transcript.jsonl`, `worker.log.md`, `commands.json` (ordered verify invocations extracted from the transcript), plus the `handoff.json` used. The run used `launchSkillSession` with `skipPermissions: false`, model `claude-sonnet-5-5`, consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`.
5. `.claude/hooks/tests/gate-route-binding-replay.test.ts` (new) reads the recording + live `verification-gates.json` and asserts: every recorded verify command's script path equals a gate's `script` (set equality, no command absent from the list, no list script skipped); recorded order equals the list's enabled order; `composition-coverage` precedes `architecture-compliance` whenever both run. Extraction derives from `child-transcript.jsonl`, not `commands.json` (commands.json is metadata).
6. A README or meta note in the recording dir documents the capture command so a future change to `post-build-gate.md` can re-record.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — the file being rewritten (commands block ~:156-227, report template, Hook-Enforced Gates section ~:250-295).
- `.claude/skills/dev-build-astro/verification-gates.json` — live bound file; enabled set = all entries minus the four `enabled: false`.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession` / `SkillLaunch` / `buildArgv` (`skipPermissions: false` ⇒ `--allowedTools Skill` only; the consumer's `.claude/settings.json` allows Read/Edit/Write/Bash).
- `.claude/hooks/tests/fixtures/composition-spine/recordings/` + `.claude/hooks/tests/composition-spine.test.ts` — recording layout + replay pattern to copy (session.json shape, transcript reading).
- `.claude/hooks/tests/fixtures/apply-change-routes/recordings/*/meta.json` — meta.json fields.
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — the real buildable fixture project (astro 7, `outDir: 'dist-mpa'`, build-origin integration publishing `.build-published.json`).
- `.claude/hooks/tests/fixtures/gate-route-binding/` — create it here.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**Doc rewrite** (`post-build-gate.md`): replace the `verify-*.js` lines inside `**Commands**` with the gate-list contract; keep `npx astro check` + `npm run build` lead-in lines and the manual `grep` checklist commands (they are checklist content, not list gates); keep `verify-metadata-boundary.js` and `verify-content-specimen.js` lines (not in the gate list — mark them clearly as subroutine checks, not list gates). Update "Hook-Enforced Gates" bullets: routes binding (skill routes), `enabled` flag, fail-closed named errors (`GATE_INPUT_UNBOUND`, `GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`, `GATE_DIST_ROOT_FOREIGN_BUILD`, `GATE_BINDING_CONFLICT`), `dist_root` sourced from the published build record. Keep the Failure Recovery table. Fix the `mockup-prefix` bullet.

**Recording** (this is a live `claude` launch — real cost):
- Put a record script at `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.mjs` (or `.ts`). Steps it performs:
  1. Sync the worktree's changed `.claude` surfaces into the consumer: `.claude/skills/dev-build-astro/**`, `.claude/hooks/**`, plus any other file this leaf changed (`contracts-verify.ts` is workflow tooling, not loaded by the consumer's hooks — copy `.claude/workflow/scripts/lib/session-trace.ts` anyway if you launch through it from inside the consumer context; simplest: `rsync -a` the leaf worktree's `.claude/skills/dev-build-astro` and `.claude/hooks` trees into `<consumer>/.claude/`). Do NOT `rsync --delete`.
  2. Stage the project: copy `test/mpa-navigation` (minus `node_modules`/dist) to `<consumer>/.temp/gate-route-binding/project/`, `bun install` inside it (fixture needs node_modules for `astro build`), run `bun run build` once to produce `dist-mpa/` + `.build-published.json` + `.build-origin.json`.
  3. Fabricate `<project>/.page-map.json`: array of `{route, data_file: null, template: null, sources: []}` from the `dist-mpa` HTML files (routeFromFile rule in `verify-page-map.js`: `index.html` → `/`, `x/index.html` → `/x/`, `x.html` → `/x.html` — read the script and match exactly, including 404 handling).
  4. Write the handoff `handoff.json` (committed into the recording dir): `{ $schema:'handoff-v1', mode:'direct', skill:'dev-build-astro', route:'build-verify', inputs: { project_path, composition_maps_path: '<proj>/composition-maps', component_library_path: '<proj>/component-library', analytics_config_path: '<proj>/analytics-config.yaml' }, outputs: { log_path: '<proj>/.spec/testing/logs/dev-build-astro/build-verify.md' } }`. **No `dist_root` input** — the record is the only source.
  5. `launchSkillSession({ consumer, model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false, prompt: 'Invoke the Skill tool with skill "dev-build-astro" and args "<abs handoff path>". Then stop.' })`.
  6. Persist `session.json` (SessionRecord), `child-transcript.jsonl` (copy from the session's dispatch `child_transcript_path`), `worker.log.md` (the child skill's log — find the log path the run wrote; if absent record the hook/emitted reason in meta), `meta.json`, `commands.json` (extracted ordered `verify-` script invocations with resolved argv), `handoff.json`.
- If a gate legitimately fails on the fixture (e.g. script-execution needs a browser), the recording still counts if the agent ran the full enabled list in order; capture the failure output into the recording dir as `gate-output.txt` and note it. Do not hand-patch recorded files.

**Replay test** `.claude/hooks/tests/gate-route-binding-replay.test.ts`: parse `child-transcript.jsonl`, extract Bash tool_use commands containing `scripts/verify-`, map each to the gate id by script basename, assert equality with the enabled list order from `verification-gates.json` (import/JSON-parse it), assert composition-coverage < architecture-compliance ordering when both appear. Read `commands.json` only to assert it matches the transcript-derived list.

Owned paths: `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `.claude/docs/validation.md`, `.claude/hooks/tests/gate-route-binding-replay.test.ts`, `.claude/hooks/tests/fixtures/gate-route-binding/**`. Lands after: wave 1 (already on lane). Shared resource: the trusted consumer checkout `.temp/proof-34b/consumer` (sync before launching; it is shared infrastructure — do not `git clean` or delete anything there; its git tree is intentionally uncommitted).

## 5. Do-not, reasons and exceptions

- Do not edit `verification-gates.json`, `SKILL.md` routes, `skill-completion.ts`, `contracts-verify.ts`, `dist-dir.js`, other skills, or other test files — U1-U3 own them or out of scope.
- Do not hand-patch or regenerate recordings; a bad run is deleted and re-recorded whole.
- Do not invent a `dist_root` handoff input — it must come from `.build-published.json` (criterion 8).
- Do not add `node_modules`, `dist-mpa`, or the staged project copy into the committed fixture — recordings only.
- A conflicting requirement is a mismatch report to A with evidence; the exception is a revised brief from A.

Reasons restated: parallel-wave path discipline; recordings are evidence and must be verbatim; the record-only rule is the locked binding contract.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Rewrite `post-build-gate.md` + `validation.md` (criteria 1-3).
3. Write `record-build-verify.mjs` and run it end-to-end (steps 4-6 of §4). The `claude` binary is at `~/.local/bin/claude`. Time-box: `launchSkillSession` self-times-out at 30 min; if the first launch fails before dispatch, fix and rerun — do not patch recordings. If deps install or `npm run build` fails inside the fixture, fix the seed, never the recording.
4. Write the replay test; run `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` green against the committed recording.
5. Deliberate break: point the expected-order assertion at a shuffled list, observe red, revert.
6. Commit `feat(gate-route-binding): post-build-gate reads gate list; recorded build-verify proof (U4)` with trailer `Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/** new recorded-run fixture for criterion 11 replay`. Return commit id.

Advisory size: ~5 files + recording artifacts, under ~50 turns (the live run is the long pole).

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u4 && AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity && bun run contracts:verify`

Dev loop: `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts`.

## 8. Done-when, evidence and report

Criteria 1-6, replay green, recording committed, commit id returned. Report names the recording session id and the extracted command order.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
