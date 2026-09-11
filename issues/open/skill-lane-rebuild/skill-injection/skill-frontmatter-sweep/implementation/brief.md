# Implementation brief: skill-frontmatter-sweep

## 1. Goal

Bring every skill's frontmatter to the resolved defaults per plan D1-D8: drop `disable-model-invocation` everywhere, pin `claude-opus-4-8` where opus-5 was the default, set `lane: script` on the audited set, document `lane` and the batch allowed-tools rule, and add a blocking frontmatter check to `contracts:verify`. Executed as three sequential worker briefs (brief-1 sweep, brief-2 lane/docs, brief-3 check + fallout).

## 2. Numbered acceptance criteria

1. `grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md` returns nothing; no SKILL.md under `.claude/skills/` carries the flag.
2. `grep -rl 'claude-opus-5' .claude/` returns nothing; every skill pinning a model pins `claude-opus-4-8` or a leaf-log exception (11 `claude-fable-5-1` pins stay).
3. `lane: script` on exactly admin-factory-update, admin-fetchmerge, admin-select-extensions, admin-pre-update-check, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, dev-build-redirects; `lane` documented in `_template`, `skill-shape-contract.md`, and `skill.schema.yaml`.
4. `bun run contracts:verify` fails on unparseable SKILL.md frontmatter, the flag, invalid or unaudited `lane: script`, `libraries.required` without `context_loading.mode: conditional`, and `model` without `effort`; exits 0 on the swept tree.
5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
6. `implementation/leaf-log.md` (registered checkout) records the audit list and exceptions.

## 3. Read-first

- `issues/open/skill-lane-rebuild/skill-injection/skill-frontmatter-sweep/plan.md` (registered checkout; authoritative decisions)
- `.claude/skills/_template/SKILL.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/scan-context-loading.ts` (walk/parse pattern to copy)
- `.claude/workflow/skill-shape-contract.md`
- `.claude/schemas/skill.schema.yaml`
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Per plan D1-D8. `extractFrontmatter`/`isFrontmatterError` from `.claude/hooks/infrastructure/frontmatter-utils` are already imported in `contracts-verify.ts`. `lane` enum `[script, fork]`; absent means fork.

## 5. Do-not, reasons and exceptions

- Do not touch orchestrator docs (`orchestrator.md`, `invoke-contract.md`, `delegation.md`) — owned by sibling leaf `orchestrator-docs-skill-lane`; staleness is a recorded plan limitation.
- Do not change any skill's `allowed-tools` — the batch rule is template documentation for the batch-skills leaf.
- Do not add `context_loading` tables — all 20 skills with `libraries.required` already have them.
- Do not commit anything under `issues/` — issue artifacts live in the registered checkout only; `akrogon phase` refuses them on the branch.
- Do not weaken acceptance criteria; a conflicting requirement returns as a mismatch with evidence.

## 6. Ordered steps

brief-1 → brief-2 → brief-3, sequential in the leaf worktree. B then runs the full suite, writes the leaf log, commits.

## 7. Commands

Workers run: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`. brief-1 additionally runs the greps in section 2; brief-3 additionally runs `bun run test:satellite-network-blueprint` and `bun run hooks:selftest`.

## 8. Done-when, evidence and report

All criteria verified with pasted command output; leaf log written; branch committed clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
