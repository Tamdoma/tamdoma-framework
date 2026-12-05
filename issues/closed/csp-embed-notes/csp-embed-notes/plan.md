# Plan: csp-embed-notes

Slot A plan.synthesis, 2026-12-03. Base commit `AKROGON_BASE` 7277b65be1. Design and brief agree; no conflict notes.

## Read-first paths

- `.claude/skills/_shared/libraries/csp/discovery.ts` — `discoverFontDeliveryNotes` is the discovery pattern (found by name inside the project, stable order); the header reserves embed discovery for this leaf.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `REMOVED_FLAGS` exit-2 refusal pattern, `embedContributions`/`urlOrigin` (rejects `data:` today), `collectContributions` input plumbing.
- `.claude/skills/_shared/libraries/csp/compile.ts` — `renderSource` quotes only `self`/`none`; `data:` renders bare, so `font-src data:` needs no compiler change.
- `.claude/skills/_shared/libraries/csp/directive-model.ts` — `REQUEST_KINDS`: script, stylesheet, image, font, fetch, iframe, form; `requestKindToDirective`.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` — `hasInputs` gate for the `no_recorded_csp` early exit; same `REMOVED_FLAGS` pattern.
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — `parseArgs` stores any `--flag` silently in `singles`; `halt('INVALID_INPUT', ...)` prints `HALT: <code>: <detail>` and exits 1; step 3 forwards `--analytics`/`--forms`/`--embed` to write-policy.
- `.claude/skills/dev-build-astro/verification-gates.json` — entry shape; `form-declarations` is the build-verify-only precedent.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — first-route-entry required inputs: `project_path`, `analytics_config_path`, `forms_path` all required, so the gate placeholders bind (proven by `gate-input-sources.test.ts` + the declared-types test in `gate-route-binding-live-list.test.ts`).
- `.claude/hooks/infrastructure/verification-gates.ts` — executor: `spawnSync(process.execPath, [scriptPath, ...args])` (bun runs the `.ts` script), `${dist_root}` binds through `.build-published.json` (`built_root` + `built_at` after dispatch `opened_at`), `GATE_INPUT_UNBOUND` otherwise.
- `.claude/hooks/tests/gate-route-binding-live-list.test.ts` — the temp-project harness pattern for executing the real registry: copy `SKILL.md`/`verification-gates.json`, symlink `subroutines`, write stub or real gate scripts, `executeVerificationGates` in-process.
- Buffalo walk diff `git diff stash@{0}^1 stash@{0}` in `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` — reference only; main drifted (headers-cache-region, font discovery), so the fix is rewritten on main, not applied.
- `learnings/LESSONS.md` — relevant: 2026-09-12 doc edits leave sibling claims stale (grep sibling docs for a corrected claim); 2026-09-13 `bun test <path>` needs the `./` prefix.

## Decisions

- D1 — Embed-note discovery lives in `discovery.ts` as `discoverEmbedNotes(project)`: every file directly in the project root matching `/^csp-embed-.+\.json$/`, sorted with the same `compareText` order as the walk (`sort()`), files only. `write-policy.ts` `collectContributions` reads them exactly where the `--embed` loop sat; `verify-csp-freshness.ts` `hasInputs` gains `discoverEmbedNotes(project).length > 0`, and the "no inputs and no recorded csp block" comment/logic flows from the same set. Open-for-the-plan answer: carry the walk's discovery tests (`csp-embed-*.json in the project root contributes without a flag; another name does not` plus the multiple-notes ordering coverage inside the byte-equal test); drop the walk's `--embed` refusal test in its walk form because on main `--embed` is a removed-flag exit 2 naming it, not `unknown argument`.
- D2 — `--embed` joins `REMOVED_FLAGS` in `write-policy.ts` and `verify-csp-freshness.ts` (exit 2 naming it); `build-entry.ts` `parseArgs` refuses it by name with `halt('INVALID_INPUT', ...)` before any step (exit 1, `HALT: INVALID_INPUT` naming `--embed`). The `embeds` input channel leaves `write-policy.ts` (`Args`, `ContributionInputs`, `collectContributions`, parse, usage strings) and `build-entry.ts` (interface, step-3 forwarding). Design's E1 pick, locked.
- D3 — `data:` source rule in `embedContributions`: when `source` starts with `data:` it is accepted only for kind `font` and contributed verbatim as `font-src data:`; any other kind fails naming the file. Every non-`data:` source keeps the `urlOrigin` path. `compile.ts` needs no change (`data:` is not in `QUOTED_KEYWORDS`). Locked by data-font.md.
- D4 — `verify-csp-freshness.ts` enters `dev-build-astro/verification-gates.json` on route `build-verify` only, `blocking: true`, script `scripts/verify-csp-freshness.ts`, args `["${project_path}", "--project", "${project_path}", "--dist-root", "${dist_root}", "--analytics", "${analytics_config_path}", "--forms", "${forms_path}"]` — correction: the script needs `--project` as a named flag, so args are `["--project", "${project_path}", "--dist-root", "${dist_root}", "--analytics", "${analytics_config_path}", "--forms", "${forms_path}"]`. `timeout_ms` 15000 (the script is a local recompute, same class as the other pure-file gates). `artifacts: []`. Position: directly after the `form-declarations` entry (the other build-verify-only gate). It joins `gate-route-binding-replay.test.ts`'s `deferred` set.
- D5 — Docs: `post-build-gate.md` loses the CSP evidence pre-check paragraph and its command block, the build-entry sample block loses the `[--embed <note.json>]...` line, and the `repeat --embed once per provider-embed note` prose loses its embed half. The `csp-freshness` report-checklist line in `post-build-gate.md` gains the build-verify scoping ("on the build-verify route, where the gate registry runs it"); the descriptive gate bullet stays (it documents the gate, names no command). `whole-skill-default.md` loses its `[--embed]` sample line, its `one --embed per provider-embed note` prose and its `csp-freshness` checklist line (the default route never runs the gate). `build-verify.md` loses the embed-passing sentence; notes are discovered. `setup.md` replaces `one --embed <note path> per provider-embed note` with the note-writing rule (`each provider-embed note is written as <project>/csp-embed-<provider>.json`, discovered by the compile), drops `[--embed <note path>]...` from the inline invocation text, and repoints the freshness sentence from `phases/post-build-gate` to the gate registry on the build-verify route. `csp-security-guide.md` states the same note rule, drops `--embed` from its sample invocation and its freshness command description.
- D6 — `one-gate-path.test.ts` criterion 6: remove the `verify-csp-freshness.ts` assertion and retitle the test to the variant parity step (the parity leaf owns the remaining assertion; whichever leaf lands second deletes the test).
- D7 — `csp-spine.test.ts` / `live-worker-proof.ts` embed plumbing rewrites to the walk's shape: notes written as `csp-embed-<n>.json` directly into the project root, no scratch embed dir, no flags.
- D8 — Plan-time demonstration edits are temporary only (violation demos), never committed.

Wave shape: see units below — wave 1 holds U1 alone, wave 2 holds U2+U3+U4. This is not serial-solo; implement-issue runs workers.

## Interface contracts the leaf produces

- `discoverEmbedNotes(project: string): string[]` exported from `discovery.ts` — sorted absolute paths of root-level `csp-embed-*.json` files.
- `collectContributions` in `write-policy.ts` drops the `embeds` input; embed contributions come from discovery only. `verify-csp-freshness.ts` consumes the same function, so compile and recompute can never diverge (existing design comment).
- Gate entry in `verification-gates.json` (D4).

## Units and waves

### Wave 1

- U1 — csp library + build-entry. Owns: `.claude/skills/_shared/libraries/csp/discovery.ts`, `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`, `.claude/skills/dev-build-astro/scripts/build-entry.ts`. Implements D1, D2, D3. No shared resource. Lands first: U3's gate registration runs a script whose CLI shape U1 changes.

### Wave 2 (after U1)

- U2 — gate registration + gate suites. Owns: `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/hooks/tests/gate-route-binding-replay.test.ts` (deferred entry), `.claude/hooks/tests/one-gate-path.test.ts` (D6), `.claude/hooks/tests/csp-freshness-gate.test.ts` (new, C4 proofs). Implements D4, D6. Prerequisite: U1 (the gate launches the post-D2 CLI; the runner test drives `write-policy`).
- U3 — subroutine docs. Owns: `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, `build-verify.md`, `post-build-gate.md`, `whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`. Implements D5. Prerequisite: U1's flag semantics (docs describe them) — content-wise independent of U2 but the post-build scan in `one-gate-path.test.ts` criterion 3 goes red the moment U2 registers the gate while the pre-check command block still exists, so U2 and U3 must land in one merge or sequence U3 before U2; A's implement pass owns the ordering inside one leaf, both in the same diff, no ordering constraint inside the leaf.
- U4 — spine and freshness suite rewrites. Owns: `.claude/hooks/tests/csp-compiler.test.ts`, `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`, `.claude/hooks/tests/csp-headers-freshness.test.ts`, `.claude/hooks/tests/csp-build-materialization.test.ts` (the `--embed` assertion). Implements D7 + the C1/C2/C3/C5-proof test bodies. Prerequisite: U1 (the rewritten tests target the post-leaf CLI).

Shared test resource note: `csp-spine.test.ts`'s fixture install (network-free, os.tmpdir) is internal to U4. No unit shares a live fixture, account or test site.

## Done-criterion proofs

### Criterion 1 — discovery compile

Behavior: a compile of a project holding `csp-embed-<name>.json`, run with no embed flag, grants that note's source in its directive; a JSON file with another name contributes nothing.

- Test: `csp-compiler.test.ts` — rewrite of `analytics-off still compiles forms, fonts and embeds` (embed note renamed to root `csp-embed-youtube.json`, no `--embed` input) plus new test `csp-embed-*.json in the project root contributes without a flag; another name does not` (asserts `frame-src https://www.youtube.com` present, `vimeo` absent, producer list exactly `['embed:csp-embed-youtube.json']`) and a multiple-notes sort case (two root notes contribute both origins; order-independent sha across reversed write order). Proof boundary: real `write-policy.ts` CLI over mkdtemp projects.
- Observation: the real product boundary — the compiled `_headers` CSP line and `csp-policy.json` of a real CLI run. Product failure caught: the #810 class — a compile that drops embed sources while exiting 0. Command: `akrogon run-check --name c1-compiler -- bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`. Size: seconds (~0.3 s per timings history). Rerun trigger: free local, rerun on any change to the csp library or the test inputs.
- Condition trace (violation cases): the negative half (`another name contributes nothing`) is vacuous-green before the leaf because nothing is discovered at all. Violation demo: temporary edit making discovery match `*.json` broadly — the test's `expect(csp).not.toContain('vimeo')` must fail. Red output recorded below before discard. The positive half is naturally red on main.

### Criterion 2 — `--embed` refusal and caller hygiene

Behavior: passing `--embed` to `write-policy.ts`, `verify-csp-freshness.ts` or `build-entry.ts` exits non-zero naming the flag; no doc, script or live test passes it outside refusal code/tests and recordings.

- Tests in `csp-compiler.test.ts`: `write-policy --embed` exits 2 naming `--embed`; `verify-csp-freshness --embed` exits 2 naming `--embed` (spawned CLI, mkdtemp project); `build-entry --embed` exits 1 with `HALT: INVALID_INPUT` naming `--embed` (spawned CLI against an mkdtemp project root); scan test `no caller passes --embed outside refusal code, its tests and recordings` — `rg --hidden -l -- '--embed'` over `.claude`, excluding `hooks/tests/csp-compiler.test.ts` (the refusal tests), `hooks/tests/fixtures/*/recordings/` transcripts, `libraries/csp/scripts/write-policy.ts` and `dev-build-astro/scripts/verify-csp-freshness.ts` (the refusal code, whose REMOVED_FLAGS error strings name the flag) and `dev-build-astro/scripts/build-entry.ts` (the refusal code). Expect zero offenders. Self-match avoided by assembling the pattern from parts, as the specimen scan in `one-gate-path.test.ts` does.
- Observation: the real CLI exit codes and stderr of the three entry points, plus the repo scan output. Product failure caught: a surviving `--embed` caller re-teaching the dropped-flag mistake class. Command: `akrogon run-check --name c2-compiler -- bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts` (same file). Size: seconds. Rerun: free local.
- Condition trace: both write-policy and verify-csp-freshness refusal tests are naturally red today (`--embed` is a live flag → exit 0). The scan test is naturally red today (docs and callers carry `--embed`). The build-entry refusal test is naturally red and discriminating: today's exit-1 text is write-policy's `unknown argument --embed` from the failing csp-compile step, not `HALT: INVALID_INPUT` — so asserting `INVALID_INPUT` fails on main and passes only with the named parse-time refusal; it also cannot go vacuously green because `--embed` must be refused even when every downstream step would succeed.

### Criterion 3 — `data:` rule

Behavior: `{"source": "data:", "kind": "font"}` compiles to a `font-src` holding `data:`; `data:` with kind `image` fails naming the file; a malformed note fails naming the file.

- Tests in `csp-compiler.test.ts`: positive — root `csp-embed-fonts.json` = `{"source":"data:","kind":"font"}` → exit 0, CSP line contains `font-src` with token `data:` (assert via regex on the font-src directive); negative — `{"source":"data:","kind":"image"}` → exit 1, stderr names `csp-embed-img.json`; malformed — `csp-embed-broken.json` = invalid JSON → exit 1 naming the file.
- Observation: the real CLI compile output and refusal stderr. Product failure caught: Buffalo's own `csp-embed-elfsight-fonts.json` breaking every compile of that site, or a silent `data:` widening into another directive. Command: same `c2-compiler`/`c1-compiler` file run. Size: seconds. Rerun: free local.
- Condition trace: positive naturally red today (notes are not discovered; even if they were, `urlOrigin` rejects `data:` — `new URL('data:')` throws). Negatives naturally red today (the file is never read, so exit is 0 — no failure). Discrimination: the negative assertions require both exit 1 and the file name in stderr, which discovery-only-without-the-D3-rule cannot produce — a missing `data:` guard fails them because `urlOrigin` itself throws for `data:` on every kind today, and the error names the file but the positive case would fail, so no partial implementation passes the triple.

### Criterion 4 — gate runner runs `csp-freshness` on build-verify

Behavior: the gate runner on route `build-verify` runs `csp-freshness`; it passes after a fresh build-entry compile and fails `CSP_STALE` when the compile left out a forms or analytics input named in the handoff that contributes at least one source.

- New test file `.claude/hooks/tests/csp-freshness-gate.test.ts`:
  - Static entry test: the shipped `verification-gates.json` carries `csp-freshness` with `blocking: true`, `routes: ['build-verify']` exactly, script `scripts/verify-csp-freshness.ts`, args binding `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`, `artifacts: []` (mirrors the form-declarations static test in `gate-route-binding-live-list.test.ts`).
  - Runner pass test: temp project root (live-list harness pattern: copy `SKILL.md` + shipped `verification-gates.json`, symlink `subroutines`, copy real `verify-csp-freshness.ts`, stub every other gate script to a no-op, copy the real `_shared/libraries/csp` tree, symlink repo `node_modules`). Fixture project with a contributing forms.yaml + analytics-config.yaml; `write-policy` compile with the exact args build-entry passes (`--project` + both inputs, no `--embed`); `dist/` prepared with `.build-origin.json` (`csp` block from `csp-policy.json`), copied `_headers`, and `.build-published.json` with `built_at` after dispatch `opened_at`. `executeVerificationGates` on handoff route `build-verify` carrying `project_path`/`analytics_config_path`/`forms_path` → `ran` contains `csp-freshness` and its recorded outcome is `passed`.
  - Runner fail test: same fixture but the compile omits `--forms` (the handoff still names `forms_path`, and forms contributes at least one source — the fixture forms.yaml's submit-form.com form-action) → the recorded `csp-freshness` outcome is `failed` and its output contains `CSP_STALE`. The compile-time omission models the #810 defect: build-entry silently dropped a flag.
- Observation: the real `executeVerificationGates` recording in hook state (`readHookState(true).gate_runs`), driven through the real registry JSON and the real freshness script at the real boundary. Product failure caught: a build-verify completion shipping a CSP whose compile dropped a contribution the handoff named — exactly the brief's why. Command: `akrogon run-check --name c4-freshness-gate -- bun test --isolate ./.claude/hooks/tests/csp-freshness-gate.test.ts`. Size: seconds (pure file IO plus a few bun script spawns). Rerun: free local; model-facing inputs: none (no model, no paid calls anywhere in this leaf).
- Condition trace: both runner tests are naturally red before D4/D2 — the registry has no `csp-freshness` entry, so `ran` never contains it, and the copied scratch script cannot exist (the file copy itself fails or the filtered registry lacks the id). Discrimination of the fail test: with the registry entry but without D2's input-counting the gate recompute would still include forms (the flag still exists) — the staleness verdict itself is pre-existing machinery; what this leaf adds is the launch path, so the discriminating assertions are `ran` containment plus outcome kind plus `CSP_STALE` in output, which a silently-unlaunched gate cannot produce. The pass test's violation (compile not represented) is excluded by construction: pass requires the sha match produced by the same-args compile.

### Criterion 5 — docs and suites

Behavior: `post-build-gate.md` holds no CSP freshness command; `setup.md` and `csp-security-guide.md` name the note file pattern; the CSP and gate-binding suites pass.

- Tests: `csp-build-materialization.test.ts` `names write-policy.ts with fixed outputs and no removed flags` gains `--embed` in its removed-flags loop (existing assertion extended — red today since setup.md still carries `--embed`). New assertions in the same file or the scan test: `setup.md` and `csp-security-guide.md` contain `csp-embed-`. `one-gate-path.test.ts` criterion 3's registry scan mechanically proves `post-build-gate.md` holds no `scripts/verify-csp-freshness.ts` line once the gate is registered (no new test needed — it scans live). Suite passes proven by running them.
- Observation and commands: `akrogon run-check --name c5-materialization -- bun test --isolate ./.claude/hooks/tests/csp-build-materialization.test.ts`, `akrogon run-check --name c5-one-gate-path -- bun test --isolate ./.claude/hooks/tests/one-gate-path.test.ts`, `akrogon run-check --name c5-replay -- bun test --isolate ./.claude/hooks/tests/gate-route-binding-replay.test.ts`, `akrogon run-check --name c5-live-list -- bun test --isolate ./.claude/hooks/tests/gate-route-binding-live-list.test.ts`, `akrogon run-check --name c5-input-sources -- bun test --isolate ./.claude/hooks/tests/gate-input-sources.test.ts`, `akrogon run-check --name c5-csp-spine -- bun test --isolate --timeout=300000 ./.claude/hooks/tests/csp-spine.test.ts` (minutes — timings history ~1-4 s for the file's cached-warm runs but the fixture install lane can run longer; size minutes), `akrogon run-check --name c5-headers-freshness -- bun test --isolate ./.claude/hooks/tests/csp-headers-freshness.test.ts`. All free local reruns.
- Note: no `merge_checks`/whole-suite requirement added; the brief names only the CSP and gate-binding suites.

## Red demonstrations at planning

All commands ran through `akrogon run-check` in the leaf worktree at AKROGON_BASE plus the plan-time test edits only.

- `check c1-compiler-red: 1 implementation/check-c1-compiler-red-1796332881982-3672970.log` — `bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`: 36 pass / 10 fail. Natural reds: analytics-off compile holds no youtube frame-src (discovery absent); root-note discovery contributes nothing; malformed-note order test exits 0 instead of 1 (file never read); `data:` font compiles nothing; `data:` image exits 0 instead of failing; malformed note exits 0; `write-policy --embed` exits 0 (the flag is live); `verify-csp-freshness --embed` exits 0; `build-entry --embed` fails only at the csp-compile step with write-policy's `unknown argument --embed`, never `INVALID_INPUT`.
- `check c2-scan-red: 1 implementation/check-c2-scan-red-1796332977570-3681778.log` — the `--embed` scan fails naming exactly the six live offenders: `subroutines/phases/whole-skill-default.md`, `setup.md`, `post-build-gate.md`, `build-verify.md`, `libraries/csp-security-guide.md` (plus `csp-build-materialization.test.ts` before its scan exclusion was added).
- `check c1-wrong-name-violation-demo: 1 implementation/check-c1-wrong-name-violation-demo-1796333012503-3686313.log` — violation demo for the negative half of criterion 1, which is vacuous-green pre-leaf: a temporary edit made discovery match any `embed-*.json`; the wrong-name test then fails because the compiled `frame-src` carries `https://player.vimeo.com` (`frame-src https://player.vimeo.com https://www.youtube.com` — positive substring and exclusion both discriminate). Temporary edit discarded after the run; `git diff` on write-policy.ts is empty.
- `check c4-freshness-gate-red2: 1 implementation/check-c4-freshness-gate-red2-1796333041356-3687926.log` — `csp-freshness-gate.test.ts`: 0 pass / 3 fail. The registry carries no `csp-freshness`, so the static entry test fails and both runner tests fail with `ran` listing only the 21 pre-existing gate ids. (The first attempt, `c4-freshness-gate-red`, failed inside test setup missing `scripts/lib/dist-dir.js` — test-authoring fix, added to the copy list.)
- `check c5-materialization-red: 1 implementation/check-c5-materialization-red-1796333046568-3688462.log` — 14 pass / 3 fail: setup.md still carries `--embed` (the removed-flags assertion) and neither setup.md nor csp-security-guide.md names `csp-embed-`.
- `check c1-headers-freshness-red: 1 implementation/check-c1-headers-freshness-red-1796333046627-3688464.log` — the note-only freshness case fails at its first positive assertion: the compiled policy holds no `https://www.youtube.com` (discovery absent, so nothing counts as an input).
- `check c5-csp-spine-red: 1 implementation/check-c5-csp-spine-red-1796333071221-3692704.log` — `csp-spine.test.ts` (full run, ~1 s warm): 15 pass / 5 fail, all five in the discovery surface — e.g. stage 7's drift test cannot drop `' https://www.youtube.com'` because the compiled policy never carried it.
- Green at planning as designed (they tighten mechanically at implementation): `check c5-one-gate-path: 0`, `check c5-replay-green: 0`, `check c5-live-list-green: 0`, `check c5-input-sources: 0`.
- `check plan-typecheck: 0` — `bun run hooks:typecheck` clean on the test-only diff.

## Credentials

None. The design names no env inputs; `akrogon status csp-embed-notes` shows no `Missing:` lines. No paid calls: pure local replay and CLI tests.

## Human/agent docs affected

- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — note-writing rule replaces the `--embed` line; freshness pointer moves to the gate registry (D5).
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — embed-passing prose removed (D5).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — pre-check paragraph + command block removed; build-entry sample loses `--embed` and its comment prose; checklist line scoped to build-verify (D5).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — `--embed` sample/prose and the `csp-freshness` checklist line removed (D5).
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — note-writing rule added, `--embed` removed from sample + freshness description (D5).
- No other agent or human doc carries `--embed` or the freshness command (repo scan in C2 proves it).

## Open limitation preserved

Per design Exclusions: on the `default` and `page-assembly-finalize` routes the freshness pre-check is gone and nothing replaces it there (forms_path is bound only on build-verify); a mistyped build-entry flag is still stored and ignored on those routes. Stated cut, locked — no test asserts a refusal there.

## Implementation notes

- 2026-12-03 (implement): U4 (spine/freshness/compiler/materialization test rewrites) and the one-gate-path/replay halves of U2 landed at plan time in the red-first test commit `a776d41ab1`; implementation itself writes and edits no test. U4 therefore holds no implementation work and gets no worker. Waves run as: wave 1 = U1 alone, wave 2 = U2 + U3 (a two-unit wave, so this is a delegated run, not serial-solo).
- 2026-12-03 (implement): inside one leaf, the cherry-pick order of wave 2 was U3 then U2 — the docs-only intermediate state is green beside U1, while the registry-only state trips `one-gate-path.test.ts` criterion 3's live scan. Both land in the same diff; no ordering constraint crosses the leaf boundary.
- 2026-12-03 (implement): after the implement-end rebase pulled tailwind-v4-guide's new dependency, `bun run hooks:typecheck` went red on `@tailwindcss/node` missing; running the config `setup` install and rerunning was the resolution — a stale install, not a leaf or base red.
