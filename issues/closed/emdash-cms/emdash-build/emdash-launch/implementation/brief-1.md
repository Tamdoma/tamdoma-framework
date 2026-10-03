# Brief U1: extension manifest, blueprints, skill routes, subroutine docs, selection-flow cases

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u1` (all paths below are relative to it).

## 1. Goal

Land the `emdash-cms` extension registration and its prose: manifest, doc, four blueprint attach points, eight skill routes with subroutine docs, `.env.example` templates, and per-blueprint splice cases. Plan D1, D2, D3, D12; criteria C1, C2.

## 2. Numbered acceptance criteria

1. `.claude/extensions/emdash-cms/extension.yaml` holds exactly the six phases in D1 order, each `skill: dev-build-emdash` with its `route:`, checkpoint per design (preflight true, convert true, launch false, first-boot true, acceptance true, go-live-ready true), `contributions: []`, zero `inputs:` keys on any phase.
2. `.claude/extensions/emdash-cms/extension.md` has `## Phase Contracts` and a `### Coverage` table chaining the six phases; `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` passes including "production extension registry and blueprint attach points verify cleanly".
3. `local-business-website.md` lists `emdash-cms` after `site-client-review`; `ecommerce-website.md`, `national-brand-website.md`, `advertising-landing-page.md` list it after `analytics-apply-execute`; advertising gains its first `extension_points` block. Each blueprint's prose and Phase Index name the extension, `go-live-checks` right after `deployment-go-live`, and `client-acceptance` after the client gets access; website blueprints say "before `seo-audit-offer`", advertising does not (it has no such phase).
4. `dev-build-emdash/SKILL.md` routes map gains `launch-preflight`, `launch`, `first-boot`, `acceptance`, `go-live-ready`, `gate-close-recovery`, `go-live-checks`, `client-acceptance`, each mapping to `launch/<id>`; Routes and Subroutines tables extended; `bun run skills:scan` passes.
5. Eight files exist under `.claude/skills/dev-build-emdash/subroutines/launch/` (`launch-preflight`, `launch`, `gate-close-recovery`, `first-boot`, `acceptance`, `go-live-ready`, `go-live-checks`, `client-acceptance`), each with valid frontmatter and the script call plus evidence file for its route.
6. `.env.example` gains `TAMDOMA_EMDASH_ADMIN_EMAIL` and `TAMDOMA_EMDASH_FOOTER_LABEL` template entries with comments.
7. `extension-selection-flow.test.ts` gains four cases (one per blueprint: attach phase exists, attach index is before `deployment-go-live`, extension phases splice in D1 order right after the attach point, every phase `route:` exists in the skill routes map and its subroutine file exists) plus one not-selected case (empty selection leaves the phase list byte-identical); the file passes.

## 3. Read-first list

- This brief (it is the contract; plan D1/D2/D3/D12 are copied into sections 2 and 4).
- `.claude/schemas/extension.schema.yaml` (route field), `.claude/extensions/redirect-continuity/extension.yaml` (manifest shape to copy), `.claude/extensions/journey-strategy-buildout/extension.md` (Coverage table shape to copy).
- `.claude/skills/dev-build-emdash/SKILL.md` (routes map + tables), `.claude/skills/dev-build-emdash/subroutines/convert.md` (frontmatter + body pattern to copy).
- The four blueprint files around their attach points and Phase Index; `.claude/hooks/tests/extension-verify-gates.test.ts` (frontmatter/registry helpers to reuse in criterion 7); `learnings/LESSONS.md` is not input.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (nothing else): `.claude/extensions/emdash-cms/extension.yaml`, `.claude/extensions/emdash-cms/extension.md`, the four blueprint `.md` files, `.claude/skills/dev-build-emdash/SKILL.md`, `.claude/skills/dev-build-emdash/subroutines/launch/*.md` (8 new), `.env.example`, `.claude/hooks/tests/extension-selection-flow.test.ts`.
Lands first: none. Consumed outputs: none. Shared test resources: none.

Manifest (exact phases):
`emdash-launch-preflight` route `launch-preflight` checkpoint true; `emdash-convert` route `convert` checkpoint true; `emdash-launch` route `launch` checkpoint false; `emdash-first-boot` route `first-boot` checkpoint true; `emdash-acceptance` route `acceptance` checkpoint true; `emdash-go-live-ready` route `go-live-ready` checkpoint true. Header: `id: emdash-cms`, `version: "1.0.0"`, one-line `description`, `activation_mode: insert-or-skip`, `nesting: forbidden`.

Subroutine frontmatter keys: `name`, `parent_skill: dev-build-emdash`, `version: "1.0.0"`, `description`, `inputs:` (required/optional key/type/description), `outputs:` (key/type). Each body states its script (`scripts/launch-core.ts` preflight/launch/recovery, `scripts/verify-first-boot.ts`, `scripts/run-acceptance.ts`, `scripts/verify-go-live.ts`, `scripts/verify-client-acceptance.ts`), its evidence JSON name (`preflight`, `launch`, `first-boot`, `acceptance`, `go-live-checks`, `client-acceptance` under `.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/`), and that secrets print as names only.

Verify-gate rules this unit must satisfy: `after_phase` must exist in blueprint phases; no duplicate `after_phase` per blueprint; every listed id must be registered; every phase `route:` must exist in the skill routes map. There is no mechanical "no runtime input" check; satisfy it by writing no `inputs:` at all.

## 5. Do-not, reasons and exceptions

- Do not add `inputs:` to any extension phase (criterion 1 bans the `runtime` input; absence is the proof). No exception.
- Do not list L11/L12 phases (`emdash-fleet-register`, `emdash-restore-drill`, `emdash-alert-test`); sibling leaves own them. No exception.
- Do not mention `seo-audit-offer` in advertising prose (that phase does not exist there; a dangling reference breaks review). No exception.
- Do not touch scripts, tests, or blueprints outside the owned paths; other units own them. Exception: none, return a mismatch instead.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: phase inputs would reintroduce the banned runtime path; sibling phases would collide at merge; a dangling phase name is a doc defect; cross-unit edits cause cherry-pick conflicts. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write `extension.yaml` + `extension.md` (AC 1, 2); run the verify-gates test, expect the production case green.
2. Edit the four blueprints (AC 3); grep each for `emdash-cms`, `go-live-checks`, `client-acceptance`; rerun verify-gates.
3. Extend SKILL.md routes + tables and write the eight subroutine files (AC 4, 5); run `bun run skills:scan` and verify-gates.
4. Edit `.env.example` (AC 6).
5. Add the five selection-flow cases (AC 7); run that test file. Reuse `extractFrontmatter`/`readExtensionRegistry`/`getSkillByName` from `.claude/hooks/infrastructure/` instead of new YAML parsing.
6. Run section 7 command; commit only owned paths on the detached HEAD with message `emdash-launch U1: extension registration, blueprints, routes, splice cases`; return the commit id.

Advisory size: about 17 files, under 70 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-7 hold with pasted green runs of `extension-verify-gates.test.ts`, `extension-selection-flow.test.ts`, and `skills:scan`, plus the section 7 output and the commit id. No end-to-end artifact is required; static verification is the proof.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
