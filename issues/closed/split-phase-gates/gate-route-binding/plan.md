# Plan: gate-route-binding

Debate is off (`debate: "no"`); synthesized directly from brief.md and design.md. Brief/design agree; no conflicts to note.

Dependency check: `offer-prep-route`, `apply-change-routes` and `dist-root-binding` are merged and present at this worktree's base (286235e6e). Live surface confirmed: `dev-build-astro/SKILL.md:255` declares `offer-data-extraction-prep`, the mixed `targeted` route is gone (`targeted/` is a subroutine directory, not a route), and `dist-dir.js` already exports `readPublishedBuild(projectPath)` over `<project>/.build-published.json` ({site, base, built_root, build_id, built_at, routes}).

## Decisions

- **D1 — Gate key shape.** A gate entry carries exactly one binding key: `routes: [<dev-build-astro route name>, ...]` or the legacy `phases`/`phase`. Both keys on one entry is malformed. Route-bound matching requires a resolved route; when the gate file carries `routes` entries and the completion resolves no route, the run fails closed with `GATE_ROUTE_UNRESOLVED` naming the gate list, the resolution reason and the skill. Route resolution mirrors `buildContext`: `handoff.route` when non-empty, else the blueprint phase's `route` from `resolveHandoffPhaseDetailed(handoff, skillName)`. A resumed build re-dispatches the same phase, so the original route name covers it — there is no `resume` route key (verified: none exists in `SKILL.md routes:`).

- **D2 — Route binding of every build-producing route.** `default`, `build-verify`, `page-assembly-finalize` bind every gate in `.claude/skills/dev-build-astro/verification-gates.json`. `data-extraction-prep`, `offer-data-extraction-prep`, `component-build`, `data-extraction-finalize`, `page-assembly-prep`, `finalize/forms-declaration`, `apply-change`, `site-annotations`, `analytics` get no post-build gate entry. `apply-change` is source-only by contract from apply-change-routes; nothing else enforces that.

- **D3 — `enabled` flag.** Gate entries carry `enabled` (default true). `architecture-compliance`, `sitemap-shape`, `consent-lifecycle`, `schema-conformance` ship `enabled: false` (their Round 23 fixes belong to deferred-gates-enable). Disabled entries are not selected and not validated beyond file-shape (no script-existence check, no arg resolution). File order is gate order: `composition-coverage` stays listed before `architecture-compliance`, so when deferred-gates-enable flips it the order criterion holds without reordering.

- **D4 — `mockup-prefix` leaves the list.** The entry is removed from `verification-gates.json`. `build-mockup.md:66,74` and `mpa-navigation/run.js` already invoke `verify-mockup-prefix.js` directly; no replacement needed.

- **D5 — Pre-launch input validation.** The `.filter(value => value !== '')` silent drop in `runVerificationGates` goes. After resolution, any `${key}` that was unbound (no `handoff.inputs[key]`, not `log_path`/`deliverable_dir` outputs, not `dist_root`) or resolves to an empty string fails closed pre-launch as `GATE_INPUT_UNBOUND` in the gate record output, naming the gate id, the input key and the arg index. The same check applies to `evidence.path` on evidence gates. Known consequence (note for review): `analytics-id-presence` and `script-execution` stay enabled and carry `${analytics_config_path}`; a build-verify dispatch with no analytics config must still carry `inputs.analytics_config_path` or the completion stops before launch. This is the intended strict reading of "no empty arguments" (criterion 4).

- **D6 — `dist_root` resolves through the published record only.** `${dist_root}` in a gate arg never reads `handoff.inputs.dist_root` (preloaded or stale input must not stand in for the record — criterion 10). Resolution: resolve `${project_path}` from `handoff.inputs` (unbound → `GATE_INPUT_UNBOUND`), then `readPublishedBuild(resolvedProjectPath)` from `dev-build-astro/scripts/lib/dist-dir.js` via `createRequire` (the reader stays CJS; the hook imports it, it never re-implements the file). Parse `record.built_at` (ISO → ms). `record === null`, missing/non-numeric `built_at`, or `built_at < opened_at` → fail closed as `GATE_DIST_ROOT_FOREIGN_BUILD` naming the gate, the project_path and the expected window. `opened_at` is `dispatch?.opened_at ?? ctx.opened_at`; when neither exists the record cannot be bound to this dispatch → same error. No upper bound on `built_at` (build records are written inside the dispatch by construction). `built_root` must be a non-empty string. Non-dev-build-astro skills are unaffected — they only use `${dist_root}` if they declare it, in which case the same rule applies.

- **D7 — Undeclared route is a named error at hook load and at contracts:verify.** In `runVerificationGates`, before matching, every `routes` name must be a key in `skill.routes` (from `getSkillByName`); otherwise fail closed `GATE_ROUTE_UNDECLARED` naming the gate and the route. The same rule lands as a static check in `contracts-verify.ts` (new check alongside `checkSkillFrontmatter`, walking every skill's `verification-gates.json` and asserting `routes ⊂ routes: keys` plus the D1 exclusivity rule) so a rename fails at check time, not only at runtime.

- **D8 — `post-build-gate.md` reads the one list.** The hand-kept `**Commands**` block (`post-build-gate.md:159-196` verify-* invocations) is replaced by a gate-list contract section: read `verification-gates.json`, run every enabled entry whose `routes` contains the current route, in file order, substituting `${key}` placeholders from handoff inputs and `dist_root` from `<project_path>/.build-published.json` `built_root`, halting with the named input error on an unbound placeholder. The manual `grep` checks in the same block stay (they are checklist content, not gate scripts). Hook-Enforced Gates doc section updates to describe route binding and `enabled`. The `dist_root` input row is already declared (dist-root-binding landed it).

- **D9 — `build-verify` route gains `phases/post-build-gate`.** The recorded build-verify run (criterion 11) must follow the changed `post-build-gate.md`, which is only injected when the route map includes it. `SKILL.md` routes map gains `phases/post-build-gate` under `build-verify` after `phases/build-verify`. `whole-skill-default` is a single-subroutine route and stays unchanged — its in-body Gate 3 section continues to describe the same gate list; the SKILL.md "Final Verification" sentence is updated to name the `build-verify` route carrying `phases/post-build-gate` too.

- **D10 — Real recorded run + replay selftest.** One `launchSkillSession` run (`skipPermissions: false`, Sonnet 5.5 child, consumer `.temp/proof-34b/consumer`) dispatches a direct-mode `dev-build-astro` `build-verify` handoff on the consumer's own `test/mpa-navigation` project (buildable Astro fixture with build-origin integration and `.build-published.json`). Recording lands at `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` (`meta.json` = {model, child_models, argv, captured_at, session_id, leaf_revision}, `session.json`, `child-transcript.jsonl`, `worker.log.md`, `commands.json` = ordered extracted verify-* invocations). A blocking replay test (`.claude/hooks/tests/gate-route-binding-replay.test.ts`) re-extracts the verify commands from the transcript and asserts they equal the enabled gate list in file order, with no verify-* command absent from the list. A `post-build-gate.md` edit changes nothing mechanically, so the replay only guards the recording's fidelity to the list; criterion 6 is structurally enforced by D8 + D7.

- **D11 — Hook unit tests use a seeded fixture skill.** New `.claude/hooks/tests/gate-route-binding.test.ts` spawns `posttool-skill.ts` against a `createTempProjectRoot` fixture (`test-gate-worker` skill, `routes: {build: [...], source-only: [...]}`, echo/fail gate scripts, own `verification-gates.json` with `routes:`) plus a seeded `global/` blueprint whose phase names `route: build` — the `dispatch-outcome.test.ts` pattern. Cases: build-route completion runs enabled gates (argv logged by echo scripts, ordered); source-only route runs none; handoff `route` override selects; `GATE_INPUT_UNBOUND`, `GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`; `dist_root` resolves only from a fabricated `.build-published.json` whose `built_at ≥ opened_at`, refuses stale `built_at` and absent pointer; `enabled: false` entries never launch. The existing `verification-gates.test.ts` phases-array assertion at :345 is rewritten to the D1 shape (routes XOR phases; dev-build-astro carries routes). Other skills' phase-bound gates keep `phases` untouched (criterion 7) — `runDesignSystemGatePhase` cases must stay green.

- **D12 — Failure codes.** Named errors introduced: `GATE_INPUT_UNBOUND` (gate + key + arg index), `GATE_ROUTE_UNDECLARED` (gate + route + skill), `GATE_ROUTE_UNRESOLVED` (skill + reason), `GATE_DIST_ROOT_FOREIGN_BUILD` (gate + project_path + window). All set `pending_verification_gate` via the existing `failGate` path (same-skill retry lane unchanged).

## Read-first list

- `docs/reference-index.md` → `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`.
- `.claude/hooks/posttool/skill-completion.ts` — `runVerificationGates` (:521-726), `resolveTemplateValue` (:493-505), call site (:159), `failGate` (:508-518).
- `.claude/hooks/infrastructure/handoff-route.ts` — `resolveHandoffPhaseDetailed`; `resolveRouteEntries` override order (`handoff-route.ts:188`).
- `.claude/hooks/infrastructure/subroutine-registry.ts:155-165` — `resolveRouteEntries`.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `readPublishedBuild(projectPath)` shared reader (dist-root-binding).
- `.claude/skills/dev-build-astro/verification-gates.json` — the file being rebound.
- `.claude/skills/dev-build-astro/SKILL.md:255-302` — live route map.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:159-196` — hand-kept command list to replace; Hook-Enforced Gates section (~:255-290).
- `.claude/hooks/tests/verification-gates.test.ts` (:345-355 phases-array test to rewrite; `runDesignSystemGatePhase` harness pattern) and `.claude/hooks/tests/dispatch-outcome.test.ts` (:40-78 temp-project + blueprint seed pattern).
- `.claude/hooks/tests/harness/{temp-project-root,spec-sandbox-preload,state-fixtures}.ts` — test scaffolding.
- `.claude/workflow/scripts/contracts-verify.ts` — `checkSkillFrontmatter` (:290) pattern and the `skillFrontmatter` findings channel.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SkillLaunch.skipPermissions`.
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — real buildable fixture (outDir `dist-mpa`, build-origin integration).
- `learnings/LESSONS.md` — 2026-09-13 leaf-artifacts-authoritative-checkout (write artifacts to the registered checkout); 2026-09-13 bun-test-path-needs-dot-slash; 2026-09-18 as-unknown-cast-test-fixtures (typed fixtures, `satisfies`).

## Interfaces

- Gate entry: `{ id, routes?: string[], phases?: string[], phase?: string, enabled?: boolean, blocking: true, type?: 'script'|'evidence', script, args: string[], timeout_ms }` — `routes` XOR (`phases`|`phase`); `enabled` absent means true.
- Hook signature change: `runVerificationGates(skill, skillName, handoff, currentPhase, openedAt: number | null)`.
- `readPublishedBuild(projectPath: string)` → `{ site, base, built_root, build_id, built_at, routes } | null` (existing, dist-dir.js).
- New errors: `GATE_INPUT_UNBOUND`, `GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`, `GATE_DIST_ROOT_FOREIGN_BUILD`.

## File checklist by wave

### Wave 1 — binding contract + hook + static check (parallel, 3 units)

**U1 · Gate file + route map.** Owns `.claude/skills/dev-build-astro/verification-gates.json` (routes binding per D2/D4, `enabled` per D3 — `enabled: false` on `architecture-compliance`, `sitemap-shape`, `consent-lifecycle`, `schema-conformance`), `.claude/skills/dev-build-astro/SKILL.md` (route map `build-verify` + `phases/post-build-gate` per D9, "Final Verification" wording at :456), `.claude/hooks/tests/verification-gates.test.ts` (rewrite the :345 phases-array assertion to D1 shape; all other tests in this file keep their phase-binding assertions for the other skills). No deps.

**U2 · contracts:verify check.** Owns `.claude/workflow/scripts/contracts-verify.ts` only: new check asserting every `routes` name in a skill's `verification-gates.json` is declared in that SKILL.md `routes:` map and no entry carries both binding kinds; findings ride the existing skill findings channel and exit nonzero. No deps.

**U3 · Hook + behavioral tests.** Owns `.claude/hooks/posttool/skill-completion.ts` (D1 route resolution via `resolveHandoffPhaseDetailed` + `handoff.route` precedence, D5 pre-launch validation, D6 record resolution with `createRequire` on dist-dir.js, D7 undeclared-route refusal, `opened_at` plumbed from the call site) and new `.claude/hooks/tests/gate-route-binding.test.ts` with fixture skill/blueprint/scripts (D11). Uses `createTempProjectRoot`, seed dispatch records via `mutateHookStateStrict` where `opened_at` control is needed. No deps on U1 (fixture skill supplies its own gates file); its run at `bun run hooks:parity` covers interaction. Shared resource: none beyond the seeded `global/` blueprint fixture it owns.

### Wave 2 — docs + recorded proof (needs U1 route map for the run)

**U4 · post-build-gate.md + recording + replay test.** Owns `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (D8 rewrite of :159-196 and the Hook-Enforced Gates doc section), `.claude/hooks/tests/fixtures/gate-route-binding/` recording + `commands.json`, `.claude/hooks/tests/gate-route-binding-replay.test.ts` (D10), `.claude/docs/validation.md` line updates naming route binding where it cites the dev-build-astro gate file. Depends on U1: the recorded run must exercise the changed `post-build-gate.md` over the `build-verify` route that includes it.

Recording is a live `claude` launch inside U4 — restart boundary: if the launch fails or the transcript is unusable, delete the partial recording dir and re-run `launchSkillSession`; recordings are never hand-patched. If the consumer checkout `.temp/proof-34b/consumer` lacks this leaf's worktree `.claude` changes, U4 syncs the changed files there before recording.

## Done-criteria → proof mapping

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | split blueprint run completing `page-assembly-finalize` runs enabled gates; prep/component-build/extraction/assembly-prep run none | `bun test ./.claude/hooks/tests/gate-route-binding.test.ts` (blueprint phase → `route: page-assembly-finalize` seeded state; prep-route phase case) | route resolution broken, source-only routes running gates | seconds | U1/U3 |
| 2 | direct `default`, `build-verify`, resumed build run same enabled gates | same test (direct handoffs with `route:` each name; resumed = re-dispatch of blueprint phase asserting same set) | direct-mode dispatch resolving nothing, route override ignored | seconds | U1/U3 |
| 3 | `apply-change` runs no post-build gate, following build runs them | same test (route: apply-change case + build route case) | apply-change accidentally bound | seconds | U1/U3 |
| 4 | unbound required input stops pre-launch with named gate+input; no empty arg | same test (`GATE_INPUT_UNBOUND` cases: absent input, empty-string input, `dist_root` without record) | silent `.filter('' !== )` regression | seconds | U3 |
| 5 | gate list naming undeclared route refused | `bun run contracts:verify` with a fixture gates file in test (U3 in-test mutation of temp fixture, not the real file) + `GATE_ROUTE_UNDECLARED` runtime case | route rename drifting from SKILL.md | seconds | U2/U3 |
| 6 | hook and post-build-gate.md run same set from one list; composition before architecture | `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` (recorded commands equal enabled list, file order) | doc drift from JSON, wrong order | seconds | U4 or gates file change |
| 7 | other skills' phase binding unchanged | `bun test ./.claude/hooks/tests/verification-gates.test.ts` (satellite/design-system cases) | hook regression breaking `phases`/`phase` matching | seconds | U3 |
| 8 | fresh project's first build; enabled gates read this build's published root; no dist_root in handoff | `bun test ./.claude/hooks/tests/gate-route-binding.test.ts` (real built dist dir + `.build-published.json` fabricated post-build; handoff omits `dist_root`; echo gate argv carries record's `built_root`) | handoff-input substitution, record ignored | seconds | U3 |
| 9 | changed output dir (`dist-mpa`) | same (fixture with nondefault `built_root`); `bun run test:mpa-navigation` for the real-build end-to-end | conventional `dist/` join surviving | minutes | U3 or dist-dir.js |
| 10 | completion with no record from this dispatch stops with named error (no build, prior dispatch's record, preloaded input) | same test (absent pointer, `built_at < opened_at`, `inputs.dist_root` present-but-ignored → error) | stale/preloaded substitution | seconds | U3 |
| 11 | recorded real `build-verify` run replays in selftest | `bun run hooks:selftest` (includes the replay test) + committed `recordings/build-verify/` carrying model/date/revision/argv | recording absent, commands diverge from list | seconds (replay); minutes (record) | U4 |

Aggregate leaf checks: `bun run hooks:parity && bun run contracts:verify` (the configured `test` check) after the last wave, plus `bun run hooks:typecheck`. `bun run test:mpa-navigation` is the one heavy proof (real astro build, minutes; `run.js` already wipes `.astro`/dist so it reruns clean).

## Doc-affected checklist

- `.claude/skills/dev-build-astro/SKILL.md` — route map + Final Verification wording.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — commands section, Hook-Enforced Gates section, validation list.
- `.claude/docs/validation.md` — gate-binding wording where it cites `dev-build-astro/verification-gates.json`.
- No other doc affected; blueprint files and other skills' gate docs are out of scope.

## Notes for review

- `GATE_ROUTE_UNRESOLVED` (fail-closed on a routed gate file with no resolvable route) is a judgment call: the alternative is silently running nothing, which re-creates the original bug class. Chosen fail-closed.
- The D5 strictness means `analytics_config_path`, `schema_recommendations_path`, `composition_maps_path`, `component_library_path` must be carried on `default`/`build-verify`/`page-assembly-finalize` handoffs that run those gates; a bare `build-verify` repair handoff without them now stops with `GATE_INPUT_UNBOUND` rather than silently skipping the arg. That is the criterion-4 reading; flag if upstream handoff emitters need updating (check `whole-skill-default` output writers during implementation).
- The `opened_at` window check uses only the lower bound: a `built_at` after `opened_at` always passes; no record timestamped in the future is distinguished. Tampering with `built_at` is the same accepted limitation dist-root-binding already documented (records are not hash-verified).
- No credential or `.env` dependency: `akrogon status` shows no `Missing:` lines; the recording uses the local `claude` binary.
