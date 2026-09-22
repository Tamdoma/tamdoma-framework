# Brief 2: skill docs (SKILL.md, subroutines, kit)

## 1. Goal

Write the `arch-discover-providers` skill docs: SKILL.md plus two subroutines plus kit quickref, wired to the brief-1 script. Plan D1, D2, D5.

## 2. Numbered acceptance criteria

1. `SKILL.md` frontmatter passes `bun run skills:scan`: name `arch-discover-providers`, semver version, description 200-600 chars of dense prose (no "Use when:", no keyword list), `argument-kind: handoff`, `allowed-tools: [Read, Write, Bash, WebSearch]`, `routes.default` listing `discovery/search-providers` then `finalize/build-providers-file`.
2. Frontmatter `inputs` declares required `network_config_path` (path), `output_path` (path); optional `min_providers` (integer, default 12), `operator_ranking` (object); `produces` declares `providers_path` and `observations_path` with `/seo/satellite-network/[network_id]/00-network/providers.json` and `/seo/satellite-network/[network_id]/00-network/provider-observations.json` patterns, no consumers.
3. SKILL.md has the single `!` injector line for `arch-discover-providers` on bare `$ARGUMENTS`, a `## Subroutines` catalog (id, purpose, use when, key inputs/outputs), mandatory exact-route Dispatch, numbered Process, Output, and Validation Checklist sections.
4. `subroutines/discovery/search-providers.md` owns: read config, collect distinct `target_city` of `review_or_comparison` sites, skip search and emit empty observations when none, else WebSearch `<client.industry> in <target_city>` per city gathering at least `min_providers` providers incl. the client, every fact carrying `source_url` + `observed_at`, write `provider-observations.json` to `output_path`.
5. `subroutines/finalize/build-providers-file.md` owns: run `bun scripts/build-providers.ts` with the handoff inputs, surface halts verbatim, verify `providers.json` exists and validates.
6. `kit/quickref.md` exists with 80/20 guidance (inputs, halts, search template, inactive path).

## 3. Read-first list

- `W/.claude/skills/arch-discover-page-schema/SKILL.md` (copy: handoff-first structure, `!` line, validation checklist)
- `W/.claude/skills/write-network-link-plan/SKILL.md` (copy: WebSearch tools line, routes block)
- `W/.claude/schemas/skill.schema.yaml` (description length, required fields)
- `W/.claude/workflow/skill-shape-contract.md` (Subroutines catalog, dispatch, lane annotation)
- `W/.claude/skills/arch-discover-providers/scripts/build-providers.ts` (brief-1 CLI flags to invoke exactly)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Create under `W/.claude/skills/arch-discover-providers/`: `SKILL.md`, `subroutines/discovery/search-providers.md`, `subroutines/finalize/build-providers-file.md`, `kit/quickref.md`. No other files.

Needed interfaces (from brief 1): CLI `bun scripts/build-providers.ts --network-config <path> --observations <path> --output-dir <path> [--min-providers N] [--operator-ranking <path>]`; halt codes `CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`, `PROVIDERS_SCHEMA_INVALID` printed as `HALT: <CODE>: <detail>`. Skill does no ranking math; it passes inputs through. Search query template: `<client.industry> in <target_city>`. Skill runs at network level once per network (not per site).

## 5. Do-not, reasons and exceptions

- Do not touch schemas, scripts, tests, blueprint, wrapper, AREA, or fixtures. Reason: other briefs own them. Exception: none.
- Do not invent inputs, outputs, routes, or halt codes beyond section 4. Reason: contract lock with briefs 1 and 3. Exception: a revised brief from B; anything else returns as mismatch with evidence.
- Do not use `Run`/`Invoke`/`Delegate`/`Dispatch`/`Spawn` + backticked skill name without the verbatim cross-skill lane sentence, and do not add cross-skill calls at all. Reason: scanner violation. Exception: none.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: four new doc files only; contract changes need B's revised brief; no cross-skill directives; no `issues/` writes.

## 6. Ordered steps

1. Subroutines: write both files first (criteria 4, 5).
2. Kit: write `kit/quickref.md` (criterion 6).
3. SKILL.md: write entrypoint with frontmatter, `!` line, catalog, dispatch, process, output, checklist (criteria 1-3).
4. Verify: `bun run skills:scan` green for the new skill; fix any finding in these four files only.
5. Run the section 7 command.

Advisory size: about 4 files, under 20 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit check: `bun run skills:scan` from `W`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `skills:scan` output plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
