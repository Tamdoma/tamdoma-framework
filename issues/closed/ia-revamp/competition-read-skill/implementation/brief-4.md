# Brief U4: competition phase in the three website blueprints

## 1. Goal

Add the phase `competition-research` (skill `arch-extract-competition-data`) directly after `keyword-research` and before `information-architecture` in all three website blueprints, with every body section the keyword phase has. Plan decision D14.

## 2. Acceptance criteria

1. The planned case `the competition-research phase sits after keyword-research and before information-architecture in all three website blueprints and validates (criterion 6)` in `.claude/hooks/tests/ia-spine.test.ts` passes. It checks, per blueprint: the phase index equals keyword-research's + 1 and is below information-architecture's; `{skill: 'arch-extract-competition-data', route, checkpoint: false}` with route `default` (local-business-website), `national-brand` (national-brand-website), `ecommerce` (ecommerce-website); the route exists in the skill's SKILL.md; and `validateYamlFrontmatter(file, content).allowed`. You never edit tests.
2. `bun run contracts:verify` passes.
3. The blueprint suite passes: `bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts`.

## 3. Read first

- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`: every place `keyword-research` or `arch-research-keywords` or `1k` appears (frontmatter phases, the diagram box near line 343, the Phase Index near line 557, the `### Phase 1k: Keyword Research` section, the Skill Assignments row, the `Phase 1r → Phase 1k` and `Phase 1k → Phase 2` handoffs, the Required Skills row). The keyword phase is the pattern to copy.
- `.claude/skills/arch-extract-competition-data/SKILL.md` (landed: inputs `phrases_path`, outputs `deliverable_dir`, `log_path`, produces `competition_report_path` at `/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml`, routes)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: the three blueprint files only. Prerequisite: U3 (the skill) has landed in your starting commit. No shared test resource.

Per blueprint:
- Frontmatter: after the `keyword-research` entry, `- name: competition-research` / `skill: arch-extract-competition-data` / `checkpoint: false` / `route: <route above>`.
- Phase code `1c`. A `### Phase 1c: Competition Research` section after Phase 1k, same fields as Phase 1k: YAML name; input `phrases_path` from Phase 1k; `outputs.deliverable_dir` `/.spec/workspaces/[workspace]/deliverables/architecture/competition/`; output `report.yaml` and `reads/` (one file per search, results 1-20 as host and path); prerequisite: the operator's Chrome open, signed in and connected to claude-in-chrome; it runs Google searches in that browser one at a time (they show in the operator's Google activity); a CAPTCHA stops searching, saved reads stay, the report lists skipped reads per page and the `targeted` route rereads only those, started by the operator. City reads only for the local blueprint; national and e-commerce read with no place.
- A diagram box, a Phase Index row and a Skill Assignments row for 1c in the same style as 1k's.
- Handoffs: rename `Phase 1k → Phase 2` to `Phase 1k → Phase 1c` (phrases.yaml feeds the reads) and add `Phase 1c → Phase 2` passing `competition_report_path` into the IA context with what 1k already passes.
- Required Skills: add `arch-extract-competition-data` beside `arch-research-keywords`.

## 5. Do-not, reasons and exceptions

- Do not change any other phase, checkpoint or route: blueprint tests guard checkpoint cadence and phase order.
- Do not edit tests, the skill, or other files: other units own them. A wrong planned test is a mismatch you return.
- Change no interface named here; return a mismatch with evidence and the smallest correction. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
2. Edit local-business-website, then national-brand-website, then ecommerce-website.
3. Run section 7 until green.
4. Commit only owned paths: `feat: add competition-research phase to website blueprints`.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u4-criterion6 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion 6"`
- `akrogon run-check --name u4-contracts -- bun run contracts:verify`
- `akrogon run-check --name u4-blueprints -- bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1-3 pass and one commit holds only the three blueprints. Paste each `check <label>: <exit> <path>` line with a short excerpt; read logs with `akrogon log <path>`. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
