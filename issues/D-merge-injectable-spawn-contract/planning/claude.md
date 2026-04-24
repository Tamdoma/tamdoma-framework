# Position

`Task` stays canonical. The right framing for this issue is **spawn-contract hardening**, not migration. The framework's deterministic-context promise rests on exactly one mechanism today — PreToolUse `updatedInput.prompt` on a `Task` spawn — and that mechanism has no equivalent on Claude Code's native `Skill` tool. Until a parity path is proven by tests, letting `Skill` act as a substitute for `Task` for framework skills silently weakens the contract.

The evidence is concrete, not speculative:

- `library-injection.ts` declares `appliesTo: { tools: ['Task'], phase: 'pre' as const }` and returns `result.updatedInput = { prompt: updatedPrompt }`. The whole deterministic loading design hinges on that return value.
- `pretool-task.ts` is the only consumer that lifts `updatedInput` into `writeHookSpecificOutput('PreToolUse', { permissionDecision: 'allow', updatedInput })`. That is what actually mutates the forked worker's starting prompt.
- `pretool-skill.ts` calls the same enforcement engine but does not forward `updatedInput`. Even if the rules were widened to include `Skill`, the Skill tool's hook contract does not currently expose a mutable prompt envelope for the forked skill instance the same way `Task` does.
- `spawn-gate.ts` also pins `tools: ['Task']`. A native `Skill` invocation of a framework skill would route through `pretool-skill.ts`, which does not consult `consumeIntentGate` / `issueIntentGate`, so user spawn authority would be silently bypassed.

So the `Skill` lane today is not a "mostly-there alternative runtime." It is observational infrastructure (validation, log handling, verification gates) wrapped around a primitive that cannot prove forced context injection or spawn-authority enforcement.

The orchestrator doc line "`Task` subagent (context: fork)" is the root of the ambiguity. It describes a `Task` property but can be misread as an instruction to prefer native `Skill` because Claude Code also uses the word "fork." That misreading is the only plausible path to a regression here, and the fix is docs + tests + a guard rail, not a migration.

# Recommended Direction

1. **Name the canonical lane in docs.** Edit `.claude/workflow/orchestrator.md` and `.claude/workflow/orchestrator/invoke-contract.md` to state explicitly that `Task` is the injectable worker envelope for framework skills and that `context: fork` refers to `Task`'s forked subagent context, not an endorsement of native `Skill`. Add a short "Why Task" note: `Task` + PreToolUse `updatedInput` is the only mechanism today that deterministically loads required libraries and principles into the forked worker before the skill's model sees its first turn.

2. **Pin the Task-lane behavior with regression tests.** Using the existing `.claude/hooks/tests/harness/fixtures/` fixture style, add fail-loudly tests for:
   - default-load library injection → `updatedInput.prompt` contains `BEGIN INJECTED LIBRARIES` and each required library's content.
   - `handoff.libraries.force_load[]` injection → force-loaded paths are merged, deduped against default_load, and tagged `(force_load)`.
   - principles injection for the skill's prefix → `## Domain Principles` section with `principles-<prefix>.md` content.
   - fail-closed when a required library file is missing → `pushBlock('library-injection-missing', …)`, no `updatedInput`.
   - fail-closed when `libraries.required` is declared without `default_load: true` → `pushBlock('library-default-load-required', …)`.
   - `spawn-gate` blocks a Task spawn without a consumed intent gate, even if the handoff has `user_confirmation.proceed: true`.
   - `spawn-gate` passes a Task spawn whose intent gate was consumed, and the one-shot `spawnOverride` still works.
   - `posttool-task.ts` sets `pending_log_read` from `handoff.outputs.log_path` and advances verification gates for the declared phase.
   - `posttool-task.ts` detects `HALT:` in task output and re-arms the spawn gate via `setSpawnGate(skill, 'halt')`.

3. **Guard the `Skill` lane until parity is proven.** Add a rule with `appliesTo: { tools: ['Skill'], phase: 'pre' }` (or inline it in `pretool-skill.ts`) that blocks native `Skill` invocation for any `skillName` resolved through the framework `skill-registry.ts`. The block message should cite `invoke-contract.md` and the parity requirements. Add a regression test that the guard fires for every registered framework skill prefix at least once (a representative sample per prefix is sufficient).

4. **Preserve `posttool-skill.ts` as observational infrastructure only.** Annotate its file header so a future contributor cannot read its presence as evidence of a canonical `Skill` lane. Do not delete it — its log-read, verification-gates, and halt-detection logic is valuable if parity is ever proven.

5. **Exit criteria for this issue:** docs say Task canonical + a regression suite that fails loudly if any of the pinned behaviors drift + a guard that refuses native `Skill` calls for framework skills.

# Risks

- **Silent widening of `appliesTo.tools`.** If a future refactor appends `'Skill'` to `library-injection.ts` or `spawn-gate.ts` because "it looked symmetric," the rules would run against `Skill` invocations but could not mutate the forked worker's loaded content — because the Skill tool has no documented `updatedInput.prompt` envelope for the spawned skill. The regression proof should assert on the resulting worker prompt, not just on the rule's `result` object, to catch that failure mode. If the test harness cannot capture the worker's starting prompt directly, at minimum assert that `appliesTo.tools` equals exactly `['Task']` for these two rules so the guard is self-enforcing.
- **`posttool-skill.ts` confusion.** The hook's existence implies a supported lane. Without a clear header annotation, a newcomer will reasonably infer parity exists. Mitigate with a short comment block and a cross-reference to the guard rule.
- **Guard too strict.** Blocking *all* native `Skill` invocations of framework-registered names is safe for skill spawning, but it must not block Claude Code's own user-facing `/skill-name` slash-command path if that path is considered distinct from programmatic framework orchestration. The guard should check registry membership and spawn context, not slash-command entry. If no such entry point exists in this repo yet, the guard can block all cases; document the rationale so a future contributor can loosen it with test coverage.
- **Test fixture drift.** `pretool-task-baseline.json` and `posttool-task-baseline.json` are the only fixtures pinned today. New fixtures need to load real skill frontmatter through `skill-registry.ts`. If the registry is stubbed incorrectly, tests will pass while reality fails. Prefer fixtures that point at real framework skills (e.g. `admin-project-status` for the no-principles case, a `design-*` skill for the with-principles case) rather than synthetic registry entries.
- **Principles ENOENT behavior.** `library-injection.ts:146` tolerates `ENOENT` for the principles file so `admin-*` skills pass. Any test must not accidentally pin behavior that breaks admin skills; the suite needs a dedicated case for skills without a principles file.
- **Ambiguity about "canonical."** If the framework eventually wants to migrate to `Skill`, the guard here becomes technical debt. This is acceptable: the guard is the cheapest form of migration insurance. It costs one rule + one test, and it is deleted as part of the migration, not in advance.

# Simpler Alternative

**Do only the docs + `appliesTo.tools` assertion tests and skip the active guard.** This is strictly less safe but cheaper: add one paragraph to `orchestrator.md`, one to `invoke-contract.md`, and a single test that asserts `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` each equal `['Task']`. Skip the new Skill-lane block rule. Skip the Task-lane behavior regression suite.

This alternative fails to catch: (a) a native `Skill` invocation of a framework skill at runtime — nothing stops it — and (b) a refactor that drops `updatedInput.prompt` inside `library-injection.ts` while keeping `appliesTo.tools` unchanged. I recommend against it unless the issue scope gets trimmed for time. The guard rule is 30–50 lines and the behavior tests are small; the full recommended direction remains proportionate to the risk the seed report describes.

# Checklist

- [ ] Update `.claude/workflow/orchestrator.md` to state `Task` is canonical and explain `context: fork` refers to Task's subagent fork.
- [ ] Update `.claude/workflow/orchestrator/invoke-contract.md` to forbid native `Skill` invocation of framework skills until parity is proven.
- [ ] Add "Why Task, not Skill" note cross-referenced from both docs.
- [ ] Add fixture-based regression tests under `.claude/hooks/tests/` covering: default-load libraries, force-load libraries, principles injection, missing-library fail-closed, missing-`default_load` fail-closed, intent-gate block/pass, `user_confirmation.proceed` bypass-protection, `spawnOverride` one-shot, `pending_log_read`, verification-gate progression, `HALT:` re-arm.
- [ ] Add an assertion test that `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` strictly equal `['Task']`.
- [ ] Add a new enforcement rule or pretool-skill guard that blocks native `Skill` invocation for any framework-registered skill name, with a message referencing `invoke-contract.md`.
- [ ] Add a regression test that the guard fires for every framework skill prefix at least once.
- [ ] Annotate `.claude/hooks/posttool/posttool-skill.ts` header to clarify it is observational infrastructure, not evidence of a canonical Skill lane.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`; both must pass.
- [ ] Manual smoke: spawn a framework skill through the orchestrator and inspect the captured Task prompt to confirm the injected block appears as expected.

## Rebuttal Addendum

Codex's independent position arrives at the same top-level decision I did: `Task` stays canonical, native `Skill` is non-canonical for registered framework skills until parity is proven by tests, and the fix is docs + Task-lane regression tests + a guard rule + a precise reframing of `posttool-skill.ts`. The evidence tables match — `library-injection.ts` returns `result.updatedInput.prompt`, `pretool-task.ts` is the only adapter that lifts that into `hookSpecificOutput`, `spawn-gate.ts` is Task-only, and `pretool-skill.ts` runs enforcement without a mutable prompt envelope. I accept that framing.

There is no real fork in direction. The productive disagreement is in four refinements where Codex sharpened details my position only implied. I concede them, and I hold two points of my own that Codex did not address.

**Concede — two-level test layering.** Codex's position that direct rule tests and `pretool-task.ts` adapter-level fixture tests are *both* required is sharper than mine. I argued this defensively under Risks ("assert on the resulting worker prompt, not just on the rule's `result` object"); Codex states it as a positive checklist commitment. A rule can correctly return `updatedInput` while the adapter silently drops it, so both levels are needed. Planning should adopt Codex's explicit split: one bullet for `library-injection` rule behavior, one bullet for `pretool-task.ts` fixture coverage proving `hookSpecificOutput.updatedInput.prompt` is actually emitted. Reference `test-library-default-load-enforcement.ts` and `test-enforcement-parity.ts` patterns that already exist, as Codex notes.

**Concede — dedicated rule over inline guard.** My position offered "a new rule or inline in `pretool-skill.ts`"; Codex's insistence on a dedicated enforcement rule is correct. The enforcement engine already centralizes tool/phase rules, the guard benefits from a named rule id and testable priority slot, and an inline check in `pretool-skill.ts` would sit off to the side of the rule registry where future contributors expect to find guard logic. Planning should commit to a dedicated `Skill`-scoped rule with `appliesTo: { tools: ['Skill'], phase: 'pre' }`.

**Concede — `RULE_PRIORITIES` ordering.** I did not address ordering, and Codex is right that the guard needs a deliberate priority slot. It must run early enough to stop a registered framework-skill `Skill` invocation from reaching any other rule that might mistake it for a valid framework flow, but it must not displace the pending-log, checkpoint, halt, user-phase, or verification-gate blocks that already arbitrate earlier conditions. Planning should add a test that pins the guard's priority and asserts it fires before any rule whose block would be less specific or less actionable for this failure mode.

**Concede — manual smoke is supplementary, not acceptance.** My checklist listed the manual orchestrator smoke alongside the automated regressions without qualifying its status. Codex is right to treat it as extra confidence only. Planning should mark manual smoke as "recommended, not required" and require the automated suite to carry the full regression burden.

**Hold — the slash-command / user-facing `Skill` carveout still needs a decision.** Codex's guard is described as "key off `getSkillByName()` registry membership." That matches my registry-based approach, but Codex does not address whether Claude Code's user-facing `/skill-name` slash-command path routes through the Skill tool and would therefore be blocked by a registry-membership guard. My position flagged this as a "Guard too strict" risk. The current `pretool-skill.ts` fails open (`exitAllow()`) for non-registered skills, but for *registered* framework skills it would now block every route — including any user-typed `/prefix-name` path that Claude Code itself spawns through Skill. Planning should explicitly decide one of: (a) block all registered-framework `Skill` invocations and accept that `/skill-name` slash-command entries are not an expected runtime path in this repo today; or (b) add a spawn-context discriminator so programmatic `Skill` calls are blocked while legitimate user-facing routes are not. Option (a) is simpler and matches the "don't add fallback behavior" constraint; I lean (a) for the initial synthesis with a documented rationale so a future contributor can loosen it with test coverage.

**Hold — the admin-`*` no-principles preservation case needs a named test.** Codex's checklist covers domain-principles injection as a positive case. My position also called out `library-injection.ts:146`'s ENOENT tolerance for skills whose prefix has no principles file (`admin-*`). Synthesis should keep a dedicated test case pinned for the "skill without principles file" path so that a future tightening of ENOENT handling cannot silently break admin skills. Codex's checklist is close but does not explicitly name this preservation case.

**Hold — the `appliesTo.tools` self-enforcing assertion is worth keeping.** Codex did not include my proposed test that `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` strictly equal `['Task']`. This is a cheap belt-and-suspenders guard against a future refactor that appends `'Skill'` to the tools array because "it looked symmetric" — the rule would fire but could not mutate the forked Skill worker's prompt. One line of test, one line of assertion. Synthesis should keep it alongside Codex's two-level behavior tests rather than in place of them.

**Net effect on the merged plan.** Direction is settled. Checklist refinements for synthesis:

1. Split the Task-lane regression bullets into explicit rule-level and adapter-level rows (Codex).
2. Commit to a dedicated `Skill`-scoped enforcement rule rather than an inline `pretool-skill.ts` guard (Codex).
3. Require a priority-ordering test for the new guard rule (Codex).
4. Mark manual smoke as supplementary; require automated coverage for every acceptance criterion (Codex).
5. Resolve the slash-command carveout question (Claude; lean "block all, document rationale").
6. Keep the admin-`*` no-principles test case named explicitly (Claude).
7. Keep the `appliesTo.tools === ['Task']` assertion test alongside the behavior tests (Claude).

## Addendum Log

- 2026-04-24 — Initial independent planning position written from `planning/plan.md` and live repo context (`library-injection.ts`, `spawn-gate.ts`, `pretool-task.ts`, `pretool-skill.ts`, `posttool-skill.ts`, `.claude/workflow/orchestrator.md`). Codex's position not consulted per the standard review sequence.
- 2026-04-24 — Rebuttal addendum written from `planning/plan.md` plus Codex's independent planning position only. Codex's rebuttal addendum not consulted. Four of Codex's sharper framings conceded (two-level testing, dedicated rule, priority ordering, manual-smoke status); three Claude-held points carried forward (slash-command carveout, admin-`*` preservation case, `appliesTo.tools` self-enforcing assertion). No real direction fork remains for synthesis.
