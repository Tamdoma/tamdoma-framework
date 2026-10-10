# Sub-brief 3 — Hook gate runner route binding + tests (plan U3, decisions D1, D5-D7, D11, D12)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u3`

## 1. Goal

Make `runVerificationGates` in `.claude/hooks/posttool/skill-completion.ts` match gates by resolved route when an entry declares `routes`, validate every `${key}` arg before launch, resolve `${dist_root}` only from this dispatch's published build record, and refuse undeclared route names — with a new hook test proving each path.

## 2. Numbered acceptance criteria

1. Gate entry with `routes: [...]` runs iff the completion's resolved route is in that array. Resolution mirrors `buildContext` (`.claude/skills/_shared/scripts/context-build.ts` `resolveRouteName`): `handoff.blueprint` → `resolveHandoffPhaseDetailed(handoff, skillName)`; non-`resolved` → unresolved; resolved phase with no `route` while the skill declares routes → unresolved; otherwise `handoff.route` non-empty wins, else `phase.route`. No blueprint → `handoff.route` non-empty or unresolved.
2. Any `routes` name not a key of the skill's `routes:` frontmatter (`skill.routes` already on the registry object) → fail closed `GATE_ROUTE_UNDECLARED` in pending gate output, naming gate and route; nothing launches.
3. `routes` gate + unresolvable route → `GATE_ROUTE_UNRESOLVED` naming skill and resolution reason; nothing launches. A blueprint handoff whose phase can't resolve is unresolved even when `handoff.route` is set (buildContext parity).
4. Every `${key}` in `args` (and `evidence.path`) must bind: `handoff.inputs[key]`, `outputs.log_path`/`deliverable_dir`, or `dist_root`. Unbound or empty-resolved → `GATE_INPUT_UNBOUND` naming gate id, key, arg index; gate never launches. The `.filter(v => v !== '')` silent drop is deleted.
5. `${dist_root}` ignores `handoff.inputs.dist_root` entirely. Resolves via `readPublishedBuild(resolvedProjectPath)` from `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (load with `createRequire(import.meta.url)` at `resolveInRepo('.claude/skills/dev-build-astro/scripts/lib/dist-dir.js')`). `project_path` must resolve non-empty first (else `GATE_INPUT_UNBOUND` on `project_path`). `record === null`, missing/non-numeric `built_at`, `built_at < openedAt`, missing/empty `built_root`, or `openedAt === null` → `GATE_DIST_ROOT_FOREIGN_BUILD` naming gate, project_path, window. Otherwise the value is `record.built_root`. `openedAt` = `dispatch?.opened_at ?? ctx.opened_at` at the call site (`openedAt` is already computed at skill-completion.ts:94 — pass it in).
6. `enabled: false` entries never launch (skip before binding checks). Entries with `routes` AND `phases`/`phase` → `GATE_ROUTE_UNDECLARED` is wrong; use a distinct malformed-binding failure `GATE_BINDING_CONFLICT` naming the gate.
7. Legacy `phases`/`phase` matching, `blocking !== true` skip, evidence gates, fail-closed paths unchanged for other skills.
8. New test file `.claude/hooks/tests/gate-route-binding.test.ts` proves each of 1-6 on fixture skills (see §6) and all existing tests stay green (`verification-gates.test.ts` is edited by U1 in parallel — do not touch it).

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` — `runVerificationGates` (:521-726), `resolveTemplateValue` (:493-505), `failGate` (:508-518), call site (:159), `openedAt` (:94).
- `.claude/skills/_shared/scripts/context-build.ts` — `resolveRouteName` for the exact precedence to mirror.
- `.claude/hooks/infrastructure/handoff-route.ts` — `resolveHandoffPhaseDetailed(handoff, skillName)` signature/result union.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `readPublishedBuild(projectPath)` → record `{site, base, built_root, build_id, built_at, routes} | null`; CJS.
- `.claude/hooks/tests/dispatch-outcome.test.ts` — the harness to copy: `createTempProjectRoot` fixture skill + `global/` blueprint + seeded `state.md` + direct `completeDispatch(dispatch, ctx)` calls + `mutateHookStateStrict`/`openDeclaredOutputWindow` for dispatch records with controlled `opened_at`.
- `.claude/hooks/tests/verification-gates.test.ts` — pending-gate assertions via `getPendingVerificationGate`.
- `.claude/hooks/infrastructure/hook-state.ts` exports — `getPendingVerificationGate`, `setPendingVerificationGate`, `resetState`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

`skill-completion.ts` only for production code:
- Signature: `runVerificationGates(skill, skillName, handoff, currentPhase, openedAt: number | null)`; call site passes `openedAt`. The `skill` param type widens from `{ path: string }` to include `routes: Record<string, string[]> | null` (registry `SkillDef` — check `getSkillByName` return type and reuse it).
- Resolve the dispatch route once, lazily, only when a gate carrying `routes` is reached (blueprint resolution reads state.md — don't pay it for pure phase-bound files).
- New resolver for gate args: `resolveGateArg(template, { handoff, projectPath, openedAt })` returning `{ ok: true; value } | { ok: false; key }`. `dist_root` branch reads the published record through `createRequire`d `dist-dir.js`; `projectPath` comes from resolving `project_path` first (lazily, once per gate).
- New errors (strings in pending-gate `output`, grep-able codes first): `GATE_INPUT_UNBOUND`, `GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`, `GATE_BINDING_CONFLICT`, `GATE_DIST_ROOT_FOREIGN_BUILD`. All go through `failGate(...)` (records `pending_verification_gate`, returns true).
- Delete the empty-filter; args list is the fully-resolved array (all non-empty by construction).

Test file `.claude/hooks/tests/gate-route-binding.test.ts`:
- Temp project root (pattern from dispatch-outcome.test.ts): fixture skill `test-gate-worker` with `SKILL.md` carrying `routes: { build: [phases/build], source-only: [phases/edit] }`, a `verification-gates.json` with: `echo-a`/`echo-b` script gates bound to `routes: ["build"]`, one `enabled: false` gate, one `phases: ["*"]` legacy script gate, and per-test gate variants written by each case (write the file per test — simplest).
- Gate scripts: tiny TS writing `process.argv.slice(2).join(' ')` to a file under `process.env.GATE_MARK_DIR` (set before `completeDispatch`; spawnSync inherits env) and `process.exit(0)`. Marker absent proves "never launched".
- Blueprint fixture: `global` package manifest + `blueprints/test-bp.md` phase `build-phase` (skill `test-gate-worker`, `route: build`) + seeded `orchestrator/state.md` (`dispatch-outcome` `writeBlueprintState` pattern).
- Copy `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` into the fixture's `.claude` tree at the same relative path (the hook loads it from `resolveInRepo`).
- Dispatch records: seed via `openDeclaredOutputWindow`/state mutation with controlled `opened_at` (dispatch-outcome's `seedDispatch`), or pass `ctx.opened_at` for record-less completions.
- Cases: (1) blueprint phase → `build` route, echo gates ran in file order with bound argv; (2) direct handoff `route: build` same; (3) `route: source-only` → no markers; (4) `routes` gate + undeclared name → `GATE_ROUTE_UNDECLARED`; (5) direct handoff without `route` → `GATE_ROUTE_UNRESOLVED`; (6) `${missing}` arg → `GATE_INPUT_UNBOUND` + key + no marker; (7) `inputs.dist_root` set but no `.build-published.json` → `GATE_DIST_ROOT_FOREIGN_BUILD` (proves input ignored); (8) fabricated `.build-published.json` + `.build-origin.json` with `built_at ≥ opened_at` → argv carries `built_root`; (9) stale `built_at < opened_at` → foreign-build; (10) `enabled: false` → no marker; (11) legacy `phases: ["*"]` gate still runs on any completion.
- Each completion needs a written success log (`outputs.log_path` file on disk — see `writeSuccessLog` in subagent-stop-completion.test.ts).

Owned paths: `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/tests/gate-route-binding.test.ts`. Lands first: none (fixture skill supplies its own gates file). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `verification-gates.json`, `SKILL.md`, `contracts-verify.ts`, `post-build-gate.md`, `verification-gates.test.ts`, `dist-dir.js` — U1/U2/U4 or merged-leaf surfaces.
- Do not change `handoff.inputs.dist_root` semantics elsewhere or add a `dist_path` fallback — the record is the only source (criterion 10).
- Do not swallow resolution/read errors into a pass — everything fails closed through `failGate`; the outer catch already yields `runner-error`.
- Do not touch other skills' gate semantics; legacy matching byte-stable.
- A conflicting requirement is a mismatch report to A with evidence; the exception is a revised brief from A.

Reasons restated: parallel wave owns disjoint paths; fail-closed everywhere because the original bug was silent non-running gates; record-only `dist_root` is the locked binding rule.

## 6. Ordered steps

1. `bun install`.
2. Write the new test file with cases 1-11 (red — current code has no routes support).
3. Implement the hook changes.
4. `bun test ./.claude/hooks/tests/gate-route-binding.test.ts` green; `bun run hooks:typecheck` clean for the edited file.
5. Deliberate break: disable the `built_at >= openedAt` check (or swap `built_root` for `handoff.inputs.dist_root`), run case 8/9, observe red, revert. Paste both outputs.
6. Commit `feat(gate-route-binding): route-bound gates with record-sourced dist_root (U3)`; no test-file trailer needed (new file only). Return commit id.

Advisory size: 2 files (~700 lines total new test code), under ~45 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u3 && AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity && bun run contracts:verify`

Dev loop also: `bun test ./.claude/hooks/tests/gate-route-binding.test.ts` and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Criteria 1-8, new test file green, parity+contracts green, commit id returned, deliberate-break transcript pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
