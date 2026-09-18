# Brief: argument-kind-frontmatter

## What
Every SKILL.md declares `argument-kind: positional | handoff`. The registry parses it once. Positional skills drop both `!` handoff blocks and read `$ARGUMENTS` in their body. Handoff skills collapse to one strict inject-context call on bare `$ARGUMENTS`, and inject-context prints the handoff text it already reads. Injection, normalization and PostToolUse use the parsed kind instead of guessing from file existence.

## Why
The Skill lane never substitutes `${ARGUMENTS#/}`, so every injected `!cat` line fails at startup on that lane (GitHub Tamdoma/tamdoma-framework#6). Positional skills such as admin-activate-workspace carry handoff blocks they cannot satisfy (#10). The proposed `|| true` guard hides real failures (#11). One static fact removes the guessing.

## Done-criteria
1. `SkillInfo` (`skill-registry.ts:17`) carries `argumentKind`, parsed at `skillInfoFromFrontmatter` (:177); a missing or invalid value is a registry error listing the skill.
2. All 80 SKILL.md files using `${ARGUMENTS#/}` are rewritten: positional skills keep no `!` block and reference `$ARGUMENTS` in body text; handoff skills have exactly one `!` line calling inject-context with bare `$ARGUMENTS`, and `_template/SKILL.md:137-140` matches.
3. `inject-context.ts` emits the handoff text it reads (:68) ahead of context, so no separate `cat` line exists. A missing or malformed handoff is a non-zero exit with the path in the message; no `|| true` anywhere.
4. `enforcement/normalize.ts:64-74`, `enforcement/rules/handoff-schema.ts:33-46` and `posttool-skill.ts:480-489` branch on the parsed kind, not on file existence or capability flags; a positional skill passes the Skill lane without a handoff and a handoff skill without one is blocked (B).
5. Live acceptance on both lanes, `/command` and Skill tool, with: empty positional input, a name input, a valid repo-relative handoff, a marker-rooted handoff, a missing intended handoff, a malformed existing file. Results recorded as test evidence; a helper-script test alone does not satisfy this criterion.
6. `bun run hooks:parity && bun run contracts:verify && bun run hooks:typecheck` pass; the registry allowlist tests cover the new field.
