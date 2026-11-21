# Brief: scan-kind-warning

## What

Remove the `registry-argument-kind-invalid` WARN emit from `skillInfoFromFrontmatter` in `.claude/hooks/infrastructure/skill-registry.ts`. The folder stays registered with `argumentKind: null`, so `enforcement/rules/handoff-schema.ts` still refuses a Skill dispatch of it by name and `bun .claude/hooks/infrastructure/skill-registry.ts selftest` (`runSelfTest`, `argument_kind_coverage`) still reports it on request. (A,B,D) Observable outcome: a Skill dispatch of an unrelated skill and a `handoff-resolver.ts draft` print no line about skill folders that lack a valid `argument-kind`.

## Why

In a consumer that crossed from a pre-release framework copy, 23 old skill folders without `argument-kind` stay on disk (the updater neither owns nor retires them, by Q37 and the #255 rule). Every hook process builds the registry and prints one WARN per folder, so every Skill call and every resolver draft carries 23 irrelevant lines (#783). The point-of-use refusal already names the skill when someone selects it, and the self-test names every invalid entry on request, so the scan-time line adds nothing. (A,B)

Not delivered by this leaf, and said in the #783 completion: the dead folders and the host's slash entries stay in place. After this leaf they no longer appear on unrelated dispatches or resolver runs; a dispatch of one is still refused by name, `selftest` still names them, and `framework:update --check` still previews the two historically shipped entry paths as `unresolved-retired`. Removing or listing them is off route (chart forks/dead-folders.md). (A,B)

## Done-criteria

1. In a temporary project root holding a copy of the repo's skills tree plus two added folders, one SKILL.md with no `argument-kind` key and one with an invalid `argument-kind` value, a fresh hook process that dispatches a valid skill through `pretool/pretool-skill.ts` is allowed and prints no `registry-argument-kind-invalid` line, and a fresh `infrastructure/handoff-resolver.ts draft` run for a valid skill succeeds, returns its draft and prints none. Proof: the leaf's own test under `.claude/hooks/tests/`, red before the change and green after. (A,B,D)
2. Over the same tree, a Skill dispatch of the folder with no `argument-kind` key is still refused with `argument-kind-invalid` naming that skill. Proof: the leaf's own test under `.claude/hooks/tests/`. (A,D)
3. Over the same tree, `bun .claude/hooks/infrastructure/skill-registry.ts selftest` still reports `argument_kind_coverage` as failed and names both added folders. Proof: the leaf's own test under `.claude/hooks/tests/`. (A,B,D)
