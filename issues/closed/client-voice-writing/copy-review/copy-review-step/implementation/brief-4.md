# Brief 4: review phase in six blueprints, PCC rows, phase-name lists, docs (unit U4, wave 2)

## 1. Goal

All four lanes run the review phase in the stated position and dispatch `write-review-copy` with the writer brief, voice, approved copy, research and fact sources. Blueprints need no hand-edited phase index or count. This covers plan decisions D3, D4, D11 (PCC and prose part), D14 and the docs lines, and criteria 1 and 6. U1 (the skill with routes `website`, `landing`, `pitch`, `satellite`) and U3 (name-derived indexes) have landed before this unit starts.

## 2. Numbered acceptance criteria

1. Frontmatter phase entries. Every entry has `skill: write-review-copy`, `checkpoint: false` and the route named below, with key order matching neighbours. Each entry also carries `inputs:`:

   | Blueprint | Phase | After | Before | Route | `writer_brief_path` | `writer_brief_section` |
   |---|---|---|---|---|---|---|
   | `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` | `content-writing-review` | `content-writing-finalize` | `content-writing-verify` | `website` | `.claude/skills/write-content/libraries/writer-brief.md` | (none) |
   | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | `copy-review` | `copy-execution` | `copy-verify` | `landing` | `.claude/skills/write-draft-landing-copy/SKILL.md` | `Writer brief` |
   | `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` | `pitch-copy-review` | `pitch-copy` | `narration-synthesis` | `pitch` | `.claude/skills/write-draft-pitch-copy/SKILL.md` | `Process` |
   | `.claude/workspaces/seo/blueprints/satellite-network-v2.md` | `content-review` | `content-finalize` | `content-verify` | `satellite` | `.claude/skills/write-satellite-content/kit/quickref.md` | `Writing brief` |

   Additional `inputs:`:
   - website and landing: `voc_research_path: /.spec/shared/business/voc/research.md`
   - pitch: `business_data_path: /.spec/shared/business/`

   Check the exact path format that existing phase `inputs:` and the resolver accept (see `handoff-resolver.ts` `effectivePhaseInputs` ~:715 and the deploy phase `inputs: {deploy_mode: pitch}`).
2. PCC rows, per blueprint, in `## Phase Contracts` → `### Blocking`:
   - Repoint the existing writer→verify `handoff-schema` row so `consumed_by` is the review phase. Rename its id to `...-finalize-review-handoff` (or `...-copy-review-handoff`) and keep its failure code.
   - Add a review→verify `handoff-schema` row with evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
   - New codes: PCC-LBW-031, PCC-NBW-043, PCC-ECOM-043, PCC-LAND-033, PCC-PITCH-009, PCC-SAT2-018.
   - Existing rows to repoint: LBW :1520 (PCC-LBW-007), NBW :1503 (PCC-NBW-007), ECOM :1419 (PCC-ECOM-007), landing :1341 (PCC-LAND-004), pitch :65 (PCC-PITCH-003), satellite :130 (PCC-SAT2-006).
   - The satellite barrier row :139 (PCC-SAT2-015, content-writing→content-verify) stays.
   - Nothing is renumbered.
3. Prose:
   - Phase Index tables: add the review row. Drop the numeric `#` column in LBW (:511-563), NBW (~:488) and landing (:343-387). ECOM (:487) keeps its alphanumeric ids; give the review an unused id between `4b-f` and `4b-v`.
   - Remove the stale phase counts: LBW :293, NBW :276, ECOM :274, landing :223, and satellite :81 "fifteen-phase".
   - Replace phase-number references with phase names wherever they would go stale: LBW User Checkpoints :1601-1611 ("Phase 33/35/36") and the same pattern in NBW, ECOM and landing.
   - Add one line naming the review in each Workflow Diagram or chain, including the satellite `## Workflow` arrow chain :92, which a test checks exactly. Add it to the Phases prose, the Skill Assignments and the writer→next Handoff sections.
4. Phase-name lists gain `content-review` and the skill, in order:
   - `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `expectedPhasesV2` (54-70) and `satelliteV2SkillNames` (72-82)
   - `run-satellite-live-replay.ts` PHASES (132-146)
   - `check-satellite-live-replay.ts` EXECUTED_PREFIX (79-92) and `.claude/hooks/tests/check-satellite-live-replay.test.ts` events (245-252)
   - `record-satellite-write-stage.ts:338` and `run-satellite-update-replay.ts:1333,1769`: `advanceOrdinary(root, 'content-finalize', 'content-verify')` becomes two advances, finalize→review and review→verify
5. New `.claude/hooks/tests/review-phase-placement.test.ts`. For each of the six blueprints, using `parseBlueprintPhases` from `.claude/hooks/infrastructure/phase-actor.ts`:
   - index(review) is index(writer)+1, and index(verify) is index(review)+1
   - skill and route are as specified
   - `writer_brief_path` exists, and when `writer_brief_section` is set, a `## <section>` heading exists in that file
   - The new handoffs resolve their required inputs. Extend the pattern in `handoff-resolver.test.ts:1864-1912` (pitch-copy needs business_data_path) into this new test for at least the pitch and one website phase.
6. Docs:
   - `docs/reference-index.md:5`: drop "93 skills" and keep the sentence.
   - `.claude/docs/llm-context.md:67-68`: add `- \`write-review-copy\` — Review finished copy in place for sense, truth, voice and brief misses`.
7. These pass: `bun run contracts:verify`, `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`, `bun test --isolate` on the placement test, `check-satellite-live-replay.test.ts`, `blueprint-phase-split.test.ts`, `phase-actor.test.ts`, `hook-state.test.ts`, `refine-writer-sync-gate.test.ts`, `user-phase-gate.test.ts`, `manual-gate-entry.test.ts`, `resolve-gate.test.ts`, `blueprint-checkpoint-cadence.test.ts` and `handoff-resolver.test.ts`, and `bun run hooks:typecheck`.

## 3. Read-first list

- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-review-step/plan.md` (D3, D4, D11, D14)
- `.claude/schemas/blueprint.schema.yaml` (allowed phase keys)
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md:97-115` (PCC row rules)
- `.claude/workflow/scripts/contracts-verify.ts:670-1060` (phase routes, blocking rows, duplicate codes)
- The six blueprints at the lines named above
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- the six blueprint files
- `test-satellite-network-blueprint.ts`, `run-satellite-live-replay.ts`, `check-satellite-live-replay.ts`, `record-satellite-write-stage.ts`, `run-satellite-update-replay.ts` (all in `.claude/workflow/scripts/`)
- `.claude/hooks/tests/check-satellite-live-replay.test.ts`
- `.claude/hooks/tests/review-phase-placement.test.ts`
- `docs/reference-index.md`, `.claude/docs/llm-context.md`

Prerequisites: U1 and U3 (on lane HEAD). There is no shared test resource. `client-pitch-presentation-config.json` stays unchanged (plan N1).

## 5. Do-not, reasons and exceptions

- Do not edit the skill, `contracts-verify.ts` or the pin test. U1 and U2 own them. Exception: none.
- Do not remove `content-quality-check`. copy-gates-cleanup owns that. Exception: none.
- Do not run the live satellite replay scripts. The grant does not cover them. Change only their lists, and typecheck. Exception: none.
- Do not renumber PCC codes or hand-number Phase Index rows. Criterion 6 forbids it. Exception: none.
- If a test outside your owned paths goes red from the insertion (an index U3 missed), fix that literal by name derivation in your commit. Add a `Test-Change` trailer citing plan criterion 6, and report it.

These exclusions keep the units disjoint, respect the grant and keep criterion 6. The single exception is an index U3 missed, fixed by name with a trailer.

## 6. Ordered steps

1. Write `review-phase-placement.test.ts` (red: phases absent).
2. Edit the six blueprints (frontmatter, PCC, prose).
3. Update the D14 lists and the docs.
4. Run the commands. Commit with the message `feat(blueprints): review phase after writing in all four lanes (U4)`. Add `Test-Change` trailers for every changed existing test file (for example `check-satellite-live-replay.test.ts`: "content-review phase inserted per plan D3; event list follows blueprint"). Add no co-author line.

Advisory size: about 14 files, under 60 turns.

## 7. Commands

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/<each test named in criterion 7>
bun .claude/workflow/scripts/test-satellite-network-blueprint.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Paste the results for criterion 7. One commit with trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
