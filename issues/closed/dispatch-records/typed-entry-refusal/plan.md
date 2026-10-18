# Plan: typed-entry-refusal

Block typed slash commands that resolve, by name or alias, to a registered skill whose `argument-kind` is `handoff`, at UserPromptExpansion, before the skill expands. `debate: no`; this synthesis uses the brief and design directly.

## Read first

Paths relative to the worktree unless marked authoritative.

- Authoritative `issues/open/dispatch-records/typed-entry-refusal/brief.md` and `design.md` under `/home/ivan/Work/infra/tamdoma/framework`: scope, locked decision Q1, exclusions.
- `issues/chart/dispatch-records/forks/typed-skill-entry.md` (authoritative checkout): the recorded lock and its probe citations.
- `issues/chart/dispatch-records/probes/EVIDENCE.md` H1 and `hook-logs/p1-typed.log`, `p2-typed-block.out.json` (authoritative checkout): the exact UserPromptExpansion stdin shape (`command_name`, `command_args`, `command_source`, `expansion_type: slash_command`) and the observed host effect of `{"decision":"block","reason":…}` (`num_turns: 0`).
- `issues/chart/dispatch-records/probes/project/settings.json`: the `UserPromptExpansion` registration shape (no `matcher` key).
- `.claude/hooks/infrastructure/skill-registry.ts`: `getSkillByExactName`, `resolveSkillAlias`, `SkillInfo.argumentKind` (`handoff` | `positional` | `null`).
- `.claude/hooks/infrastructure/hook-logger.ts`: `readHookStdinJsonResult` (raw stdin fields arrive under `data.raw`), `emit`, `exitAllow`.
- `.claude/hooks/userprompt/userprompt-controls.ts`: the one existing userprompt hook's entry pattern (stdin read, `emit`, `exitAllow`).
- `.claude/settings.json` `hooks` object and `.claude/hooks/tests/hook-syntax.test.ts` (`CRITICAL_HOOKS`, `ENTRYPOINT_HOOKS`, `testConfiguredHookScripts`): the two registration surfaces.
- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` and `.claude/hooks/AREA.md` (`bunfig.toml` spec-sandbox preload): child-spawn test conventions; `bun test` paths need the `./` prefix (lesson 2026-09-13).

## Decisions

- **D1 — Hook file name: `.claude/hooks/userprompt/typed-entry.ts`.** Answers the design's open question. The sibling file is `userprompt-controls.ts`, which prefixes the event; the new file names its own refusal class, matching the leaf slug.
- **D2 — Block through the recorded protocol, not `exitBlock`.** A refusal writes `{"decision":"block","reason":"<text>"}` as the single stdout line and exits 0. `exitBlock` (stderr + exit 2) is the PreToolUse protocol and cannot carry the expansion block. The hook writes no hook state, dispatch record or output window (locked exclusion), so `exitBlock`'s ledger write is not reused. Diagnostics go through `emit('BLOCK','typed-entry', reason)` to stderr.
- **D3 — Resolution is name → alias → argument kind, two registry calls.** `resolveSkillAlias(command_name.replace(/^\//,''))` then `getSkillByExactName(canonical)`; block when the resolved `SkillInfo.argumentKind === 'handoff'`. `getSkillByExactName` (not `getSkillByName`) is used so the code reads exactly like the design's two lookups. `command_args` is never read; any typed handoff skill entry is refused whatever the args.
- **D4 — Pass cases.** A `command_name` that resolves to a skill with `argumentKind === 'positional'`, `argumentKind === null` (missing or invalid frontmatter), or to no registered skill exits 0 with no stdout output. No `command_source` or `expansion_type` check is added: the refusal depends only on what the typed name resolves to, which is what the lock states.
- **D5 — Refusal reason text.** `"Typed /{name} resolves to skill {skill}, whose argument kind is handoff. Have the agent dispatch it through the Skill tool instead of typing it as a command."` Names the skill so a typed alias still identifies the target; satisfies the criterion's "dispatch it through the Skill tool" wording.
- **D6 — Registration.** New `UserPromptExpansion` key in `.claude/settings.json` `hooks`, no `matcher` (probe settings and `UserPromptSubmit` shape), command `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/userprompt/typed-entry.ts"`. Add `userprompt/typed-entry.ts` to `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS` in `hook-syntax.test.ts` so it gets syntax + spawned-entrypoint checks, and the existing `testConfiguredHookScripts` resolves the new command.
- **D7 — Error posture.** On stdin that fails `readHookStdinJsonResult`, warn via `emit` and `exitAllow()` (never refuse on unreadable input). Registry-scan errors propagate; a hook that crashes exits non-zero, which the host treats as an error, not a silent allow — same posture as `userprompt-controls`' reportHookError wrapper, kept simple because a broken registry already fails every Skill dispatch.

## Checklist — one unit, serial-solo

Every planned wave holds one unit, so the run is serial-solo: A implements, no workers.

- [ ] `.claude/hooks/userprompt/typed-entry.ts` — new hook per D2/D3/D4/D5/D7. Owned: the file itself.
- [ ] `.claude/settings.json` — `UserPromptExpansion` registration per D6. Owned: the `hooks` key.
- [ ] `.claude/hooks/tests/hook-syntax.test.ts` — `CRITICAL_HOOKS` + `ENTRYPOINT_HOOKS` entries per D6. Owned: the two arrays. Commit carries a `Test-Change:` trailer naming the added list entries.
- [ ] `.claude/hooks/tests/typed-entry.test.ts` — new test file proving DC1 and DC2 (planned below; committed at plan.synthesis before product code, with a `Test-Change:` trailer).

Docs: no agent or human doc lists individual hooks by name (`.claude/hooks/AREA.md` and `README.md` stay accurate); one line, nothing to edit.

## Verification — criterion → observation mapping

- **DC1** (typed handoff skill, name or alias, refused before expansion): real boundary is the spawned hook against the repo's real skill registry (no fixture skill copies, per the standing interpretation). Observed: stdout parses to `{decision:'block', reason}` with the skill name and "Skill tool", exit 0, stderr `[tamdoma][BLOCK]`; block reply implies no model turn (p2 evidence: `num_turns: 0`) and the hook's writeless dispatch implies no record or window. Command: `bun test ./.claude/hooks/tests/typed-entry.test.ts`. Size: seconds. Rerun trigger: any change to `typed-entry.ts`, `skill-registry.ts` or the test.
- **DC2** (positional / no-kind / unregistered names expand as before): same spawn; observed exit 0 and stdout empty of a `decision` block — the only refusal channel, so expansion proceeds. Same command, seconds, same trigger.
- Registration correctness is proven by the existing `hook-syntax.test.ts` suites (`testConfiguredHookScripts` resolves every settings command; entrypoint spawn exits 0 on the generic payload). Command: `bun test ./.claude/hooks/tests/hook-syntax.test.ts` after the hook lands. Size: seconds.
- Configured `checks` (cheap: install + own-modules + `framework:verify:cheap`) run at implement per the lifecycle; nothing in the brief names a whole run.

## Planned tests (new file `.claude/hooks/tests/typed-entry.test.ts`)

Spawn `bun .claude/hooks/userprompt/typed-entry.ts` via `spawnSync` with `cwd` = repo root and `env` adding `CLAUDE_PROJECT_DIR` = repo root, `TAMDOMA_TEST_SPEC_ROOT` = inherited sandbox, feeding recorded-shape stdin (`hook_event_name: 'UserPromptExpansion'`, `command_name`, `command_args`, `command_source: 'projectSettings'`, `expansion_type: 'slash_command'`, `session_id`, `prompt`). Skill names are picked from the live registry imported in-process (satisfies "the test reads it rather than a copied list"): a handoff-kind name, a handoff alias, a positional name, the no-kind skill `admin-fetchmerge`, and a name no registry knows.

- DC1: `/skill-name` and one handoff alias, each with a handoff-path-shaped `command_args` — stdout `decision:'block'`, reason names the skill and the Skill tool, exit 0.
- DC2: positional name, a kindless fixture skill on a one-skill scratch root (the real registry has no kindless skill today; the `argumentKind: null` parse surface is what the hook must pass), and an unregistered name — exit 0, stdout has no `"decision":"block"`.

Red recorded at plan.synthesis (`check typed-entry: 1`, log `implementation/check-typed-entry-1792267122847-393130.log`): all five tests fail on `Module not found ".../.claude/hooks/userprompt/typed-entry.ts"` — the hook does not exist yet.
