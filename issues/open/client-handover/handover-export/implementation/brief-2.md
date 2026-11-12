# Brief 2: admin-client-handover SKILL.md + deploy-guide kit (U2)

## 1. Goal

Write the user-facing skill doc `.claude/skills/admin-client-handover/SKILL.md` and the deploy-guide template `.claude/skills/admin-client-handover/kit/deploy-guide.md` that the companion script fills into `DEPLOY.md`. Plan decisions D14, D15; precedent `admin-factory-update`.

## 2. Numbered acceptance criteria

1. `SKILL.md` frontmatter parses and carries exactly: `name: admin-client-handover`, `model: claude-opus-5-5`, a one-sentence description, `lane: script`, `user-invocable: true`, `argument-kind: positional`, `argument-hint: "<repo> preview|apply|write …"` (your phrasing inside the hint), `workspace: admin`. No `effort:` key.
2. Body states: the three calls (`preview <repo> --project <path> --commit <sha>`, `apply <repo> --answers <file>`, `write <repo>`) as `bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts …`; the gate questions (project path + commit, `SITE`, include `dist/` or not, per inventory-row owner and action, media copy yes/no, agency footer credit keep/remove); the repair loop — preview, write the answers file, edit only files the scan names inside `.temp/client-handover/run/work/`, rerun apply until `residue: none` and `unlisted differences: none`, present the final review and wait for the operator's go before `write`; what is excluded by construction (history, untracked files, working-tree edits, `.env*` files, symlinks) and what is not (a credential written literally into a tracked source file); the static-only CSP limit (header/meta policies and requests written in built HTML/CSS; requests made by scripts at runtime are not checked); and that account transfers, revocations, DNS and domain moves are human steps in the inventory, never script actions. State that `write` always writes and records remaining hits/differences in `export-report.md`.
3. `kit/deploy-guide.md` is the `DEPLOY.md` template with exactly these `{{…}}` placeholders, used once or more each: `{{build_command}}`, `{{site}}`, `{{runtime_versions}}`, `{{commit}}`, `{{date}}`, `{{placeholders}}`, `{{oversize_media}}`, `{{inventory}}`; the `{{placeholders}}` block sits before the deploy-steps section; deploy steps contain `bun install --frozen-lockfile` and `bun run build` with `SITE` set.
4. `bun run skills:scan` passes with the new file present.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.
- `.claude/skills/admin-factory-update/SKILL.md` — the precedent to mirror (frontmatter shape, brevity, command block).
- `.claude/workflow/skill-shape-contract.md` — durable SKILL.md contract.
- `.claude/schemas/skill.schema.yaml` — frontmatter fields.
- `.claude/hooks/tests/client-handover.test.ts` — the concrete run/answers layout the doc describes (`run/work/` path, `HANDOVER_NOW`, `REPLACE-WITH-YOUR-FORM-ID`, `.temp/client-handover/<commit>-<stamp>` packages).
- The leaf's `plan.md` D1-D14 (issues folder is not in this worktree; the sections above carry every binding fact).

## 4. Change list and interfaces

Owned paths: `.claude/skills/admin-client-handover/SKILL.md`, `.claude/skills/admin-client-handover/kit/deploy-guide.md` only. The `scripts/` tree belongs to another worker (U1, same wave); its behavior is fixed by section 2 above — do not create script files. Interface to U1: the `{{…}}` placeholder names in item 3 and the `run/` layout in item 2. No shared test resource; nothing must land first.

## 5. Do-not

- Do not edit `scripts/**`, `package.json`, registration lists, tests, or anything outside your two owned paths.
- Do not add handoff/`!`-line context (`argument-kind: positional` carries no injection).
- Do not over-explain the internals; mirror factory-update's brevity — the contract the agent must follow, not a tutorial.
- Do not claim the script reads `.env` values or calls external APIs; it never does.
- A scope conflict returns as a **mismatch** with evidence; the only exception is a revised brief from A.
- Restated: these exclusions stand for the reasons given; only a revised brief overrides them.

## 6. Ordered steps

1. Read factory-update's SKILL.md and the shape contract.
2. Write `kit/deploy-guide.md`.
3. Write `SKILL.md`.
4. Run `akrogon run-check --name u2-skills-scan -- bun run skills:scan` and fix any shape finding.
5. Commit your chunk only.

Advisory size: 2 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u2-skills-scan -- bun run skills:scan` (cite the `check u2-skills-scan:` line).

## 8. Done-when, evidence and report

Both files present, skills:scan green, one commit holding only your two paths. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
