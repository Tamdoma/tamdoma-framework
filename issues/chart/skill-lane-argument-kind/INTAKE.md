# Intake: skill-lane-argument-kind

## Scope
Destination: a user-invocable skill invoked with a positional name or no argument reaches its body and receives that argument; a handoff dispatch still loads and enforces its handoff. One completion owner (#11, the systemic report) with #6 and #10 as manifestations of the same root; one template-level contract inherited by all skills.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#11
- GitHub: Tamdoma/tamdoma-framework#6
- GitHub: Tamdoma/tamdoma-framework#10
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#11
# Injected ! context-loading blocks break user-invocable skills whose argument is not a handoff path (systemic since e4c2ee9e)

Source: Tamdoma/tamdoma-framework#11
URL: https://github.com/Tamdoma/tamdoma-framework/issues/11

Unverified intake.

## Observation
The two injected `!` context-loading blocks added to skill `SKILL.md` files feed raw `$ARGUMENTS` to `inject-context.ts` as a handoff-path. This is wrong for every user-invocable skill whose argument is NOT a handoff path:

- No-arg skills (empty `$ARGUMENTS`) -> `inject-context: usage: ...` (exit 2).
- Name/positional-arg skills -> `inject-context: handoff file missing: <root>/<arg>` (exit 1).

Observed directly:
- `/admin-project-init` (no arg) -> usage error.
- `/admin-activate-workspace website` -> `handoff file missing: /home/ivan/Work/personal/Stopsol/website` (arg is a workspace name, not a handoff).

Introduced by commit `e4c2ee9e` (feat(skill-lane): inject-context script, routes frontmatter, injected ! blocks). Yes, systemic since that update.

## Location
`.claude/skills/*/SKILL.md` — the two injected `!` blocks (the `cat "$ROOT/${ARGUMENTS#/}"` line and the `bun .../inject-context.ts <skill> "$ARGUMENTS"` line).

Survey of user-invocable skills passing raw `$ARGUMENTS` to inject-context (24 total). Only `admin-factory-update` and `admin-project-init` carry the `[ -z "$ARGUMENTS" ]` guard, and that guard only covers the empty-arg case — not name/positional args. Skills whose argument is a name/positional value (not a handoff), e.g. `admin-activate-workspace` (workspace name), `admin-select-blueprint` (blueprint name), `admin-schema-sync` (`<pre_sha> <post_sha>`), `admin-pre-update-check` (`[upstream_ref]`), and the `admin-satellite-*` family, remain broken.

## Reproduction
Invoke any affected user-invocable skill from its command entrypoint:
- No-arg: `/admin-project-init` (before its guard was added).
- Name-arg: `/admin-activate-workspace website`. Fails every time.

## Expected behavior
The injected context blocks should run only when `$ARGUMENTS` actually resolves to an existing handoff file (forked invocation), and no-op cleanly (exit 0) for direct no-arg and name/positional-arg invocation. The `[ -z "$ARGUMENTS" ]`-only guard is insufficient because it does not cover name-arg skills. A file-existence guard covers all three cases:

```
!`r="$(git rev-parse --show-toplevel)"; [ -n "$ARGUMENTS" ] && [ -f "$r/${ARGUMENTS#/}" ] && cat "$r/${ARGUMENTS#/}" || true`
!`r="$(git rev-parse --show-toplevel)"; if [ -n "$ARGUMENTS" ] && [ -f "$r/${ARGUMENTS#/}" ]; then bun "$r/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS"; fi`
```

Fix belongs in the skill-lane template/generator so all skills get the correct guard, not per-skill patches.

## Urgency
Blocks user-invocable admin/control-plane commands across the framework whenever their argument is not a handoff path. Workaround: replace the `[ -z ]` guard (or the unguarded lines) with the file-existence guard above. Applied locally to `admin-project-init` (no-arg) and `admin-activate-workspace` (name-arg).

## Source: Tamdoma/tamdoma-framework#6
# 77 SKILL.md cat lines use ${ARGUMENTS#/}, which Skill ! lines do not substitute

Source: Tamdoma/tamdoma-framework#6
URL: https://github.com/Tamdoma/tamdoma-framework/issues/6

Unverified intake.

## Observation
Invoking arch-create-wireframe through the Skill tool fails before the skill body loads:

`Shell command failed for pattern "!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`": cat: <repo root>/: Is a directory`

Skill `!` lines substitute bare `$ARGUMENTS` but not braced forms. 77 SKILL.md files use `${ARGUMENTS#/}`. arch-create-ia uses bare `$ARGUMENTS` and runs. `learnings/LESSONS.md:27` recorded this on 2026-09-13. `.claude/workflow/orchestrator/invoke-contract.md:124` documents the braced form.

## Location
`.claude/skills/*/SKILL.md` (77 files), `invoke-contract.md:124`. Claude Code 2.1.270, consumer project north-fork-radiance at d500d823.

## Reproduction
Invoke any affected skill through the Skill tool with a handoff path argument. Fails every time.

## Expected behavior
The `cat` line loads the handoff passed as the Skill argument.

## Urgency
Every affected skill fails at startup when dispatched through the Skill lane. Workaround: local replacement with bare `$ARGUMENTS` on consumer branch wireframe-default-route-producers (not upstream).

## Source: Tamdoma/tamdoma-framework#10
# admin-project-init SKILL.md fails on argument-less invocation (unguarded ! shell lines)

Source: Tamdoma/tamdoma-framework#10
URL: https://github.com/Tamdoma/tamdoma-framework/issues/10

Unverified intake.

## Observation
Running `/admin-project-init` with no arguments fails. The skill's two `!` shell lines (the `cat` line and the `inject-context.ts` line) are unguarded and run with an empty `$ARGUMENTS`. `inject-context.ts` then receives an empty handoff-path and exits with its usage error:

```
inject-context: usage: inject-context.ts <skill-name> <handoff-path> [route-name]
```

## Location
`.claude/skills/admin-project-init/SKILL.md` — the two `!` context-injection shell lines at the top of the file.

## Reproduction
Invoke `/admin-project-init` with no arguments (the normal control-plane usage). Fails every time.

## Expected behavior
The skill takes no handoff path, so the `!` lines should no-op when `$ARGUMENTS` is empty and the skill should proceed to initialize the project. Same bug class was already fixed for `admin-factory-update` in commit 4ee6287a by guarding both lines with `[ -z "$ARGUMENTS" ] ||`.

## Urgency
Blocks project initialization via the command entrypoint. Workaround: guard both lines with `[ -z "$ARGUMENTS" ] ||` (applied locally).

## Agent findings
Inspected at HEAD. Root: commit e4c2ee9e added only the two injected `!` blocks (8 insertions to admin-activate-workspace) and made the whole lane assume `$ARGUMENTS` is a handoff-JSON path. No code under `.claude/hooks/` consults `user-invocable`. Layers: L0 template `_template/SKILL.md:137,140` and generator body template `meta-create-skill/kit/skill-template.md:123-135` (halts on empty args at :128); L1 the blocks in 80 SKILL.md files using `${ARGUMENTS#/}`, with `inject-context.ts:14-16` exit 2 on empty and `:67` exit 1 on a name; L2 `enforcement/normalize.ts:66` assigns args to handoffPath (ownership prep at :71 before parse), `rules/handoff-schema.ts:35` blocks handoff-missing and `:43` handoff-invalid for every registered skill (registry at normalize.ts:106); L3 `posttool-skill.ts:480/487/489` parse args as a handoff and close a window under that name (log absence only warns at :62); L4 the raw argument never reaches the body: across all 25 user-invocable skills `$ARGUMENTS` appears only in the two `!` lines. admin-activate-workspace is always invoked with a name (orchestrator startup.md:20, blueprint-call.md:42, invoke-contract.md:56) despite `context: fork` (:17), so the argument kind is a static per-skill property, not an invocation-origin guess. Drift: #6's discriminator (arch-create-ia uses bare $ARGUMENTS) is false at HEAD (:183 braced); 80 files not 77; #11's local guard edits are consumer-side. Live substitution behavior on the Skill dispatch lane is reported, not reproduced. Design consensus (A + codex): declare `argument-kind: positional | handoff` once at the registry boundary (`skill-registry.ts:177`, SkillInfo :17); positional skills get no handoff blocks and read `$ARGUMENTS` in the body; handoff skills collapse the two blocks into one strict inject-context call on bare `$ARGUMENTS`; the hook classifies before assigning handoffPath; no file-existence guess, no `|| true`, no third shell line. Operator applied local per-skill guards in the consumer and is fixing live; a handoff from this chart must not duplicate that fix.
