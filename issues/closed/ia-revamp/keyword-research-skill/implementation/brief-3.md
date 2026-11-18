# Brief 3: U3 keyword-research phase in the three website blueprints

## 1. Goal

Add the `keyword-research` phase (skill `arch-research-keywords`) to the three website blueprints, directly after `info-gathering-research` and before `information-architecture`, with matching body text. Plan decision D13 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/plan.md`.

## 2. Acceptance criteria

1. In each of `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md` and `ecommerce-website.md`, the frontmatter `phases` list has, directly after the `info-gathering-research` entry:
   ```yaml
   - name: keyword-research
     skill: arch-research-keywords
     checkpoint: false
     route: <default | national-brand | ecommerce>
   ```
   Route values: local `default`, national `national-brand`, e-commerce `ecommerce`. Add no `outputs.business_paths` line. `research-route.test.ts` scans those lines with a regex.
2. Body edits per blueprint:
   - a Phase Index row
   - the workflow diagram box between Phase 1r and Phase 2
   - a `### Phase 1k: Keyword Research` section after Phase 1r: YAML `keyword-research`, skill, route, inputs (business folder `/.spec/shared/business/`, saved location lists `/.spec/shared/dataforseo/locations-us.json` and `locations-ads-us.json`), `outputs.deliverable_dir` `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/`, output `phrases.yaml` (search phrases per service and place, homepage term, town phrases, page queries), and the DataForSEO cost note
   - a Skill Assignments row
   - the handoff text, with `Phase 1r → Phase 1k` and `Phase 1k → Phase 2` replacing `Phase 1r → Phase 2`, keeping the existing 1r→2 content where it still applies

   Follow each file's existing wording style for its sections. The extension note stays `after_phase: info-gathering-research`. Say in that note that the extension runs between `info-gathering-research` and `keyword-research`.
3. The planned case `the keyword-research phase sits after info-gathering-research ...` in `.claude/hooks/tests/ia-spine.test.ts` passes.
4. `bun run contracts:verify` passes.
5. The existing blueprint suite passes: `blueprint-phase-split`, `blueprint-checkpoint-cadence`, `research-route`, `producer-consumer-bindings`, `manual-phase-close`, `business-write-process`, `validate-video-intake` tests.

## 3. Read first

- The three blueprint files: frontmatter `phases`, `## Workflow Diagram`, `### Phase Index`, the extension note, `### Phase 1r`, `## Skill Assignments`, `## Handoffs`
- `.claude/skills/arch-research-keywords/SKILL.md` (landed in wave 1; its inputs, outputs and routes)
- The seven test files named in criterion 5, read for what they pin about phase order and checkpoints
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: the three blueprint files only. Prerequisite: U2 (SKILL.md with routes) has landed in this worktree's base. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures. Tests are locked after planning. A suite red caused by a pin that contradicts D13 goes back to A as a mismatch with the output.
- Do not set `checkpoint: true`. `blueprint-checkpoint-cadence` pins the stop count, and design S19 puts the one operator stop at the end of IA.
- Do not touch other blueprints, extension files, skills or orchestrator docs. They are out of this unit's scope.
- Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the frontmatter in all three files (criterion 1), then run the criterion 3 command.
3. Make the body edits (criterion 2).
4. Run the section 7 commands, then commit the three files with a plain message (no co-author line).

Advisory size: 3 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u3-c7 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "keyword-research phase"`
- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-blueprints -- bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, with `check <label>: <exit> <path>` lines cited. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
