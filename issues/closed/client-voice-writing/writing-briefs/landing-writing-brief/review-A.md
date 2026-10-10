# Review A: landing-writing-brief (check.review)

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
- Reviewed head: `b519bde04`
- Verdict: **fix**

## Verification evidence

- I reused the implement evidence in `implementation/report.md`, which was run at `9812111a0`. The only commit since, `b519bde04`, is an empty trailer-only commit, so no code changed.
  - The three leaf test files: 18 pass, 12 todo, 0 fail.
  - `hooks:typecheck`: exit 0.
  - Check `test`: parity 23 pass, `contracts: ok`.
  - Check `selftest`: 2514 pass, 14 todo, 0 fail.
  - `skills:scan`: compliant=91.
- I read these diffs against the brief, the design and plan D1-D15:
  - `SKILL.md`
  - `subroutines/sections/hero.md`
  - the blueprint
  - `client-voice-spine.test.ts`
  - `landing-writer-voice.test.ts`
- Stale-reference scan over `.claude` and `docs`, excluding the new tests and recordings:
  ```
  grep -rn -i "seven sweeps\|7 sweeps\|rule of one\|rule-of-one" .claude docs | grep -i landing
  -> .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1076:- Rule of One and Seven Sweeps validation completed
  ```
  `grep -rn "framework/rule-of-one\|validation/rule-of-one\|validation/seven-sweeps"` finds nothing under `.claude` or `docs` outside the new tests. The only matches are historical `issues/` artifacts.
- `joanna-wiebe-methodology` is still bound only by `write-draft-pitch-copy` (pitch-writing-brief) and two strategy files. `context-loading-coverage.md:94` shows `write-draft-landing-copy | no_libraries`.
- Recorded hero (`happy/.../landing-page.md:7,9`):
  - Page Title: "Free Month-End Close Review for Independent Restaurants | Ledgerline"
  - Headline: "Your books, closed by the 10th. Every month."
- Docs:
  - No `AREA.md` or human doc is in the diff.
  - No `docs/` or README page describes the landing writer.
  - The blueprint is the agent doc that describes this behavior, and F1 is in it.
- Tests compared with the done-criteria:
  - **Criterion 1:** the context test runs the real injector on 4 routes, and the spine scans the recorded execution transcript.
  - **Criterion 2:** the context test scans the SKILL.md body and every route.
  - **Criterion 3:** the voice test replays the stop and neutral cases.
  - **Criterion 4:** the context test checks for the Page Title field, and the spine checks that the Page Title differs from the Headline.
  - **Criterion 5:** the spine checks copy-verify PASS and section coverage.
  - **Criterion 6:** stage 4 landing is replayed in selftest, with `checkChildTier` on all 3 dispatches.

  Every criterion has a test that fails when the criterion fails. The context test gives the deliberate-break red (report D15).

## Fixes

### F1: Blueprint Handoff 4 still requires "Rule of One and Seven Sweeps validation completed"

- **Where:** `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1076`, under `### Handoff 4: Phase 2b -> Phase 3a`, `**Validation criteria:**`, with `**Failure action:** retry`.
- **Realistic source:** the orchestrator running a real advertising-landing-page build. At the 2b to 3a boundary it reads this blueprint's handoff, because `orchestrator.md:103` says handoff tracking is "Required at phase boundaries" and `:120` says blueprint handoff validation is kept.
- **Consequence today:** this leaf deleted both validations and removed them from 2b's subroutines and actions (blueprint diff at :501-515). Nothing can now satisfy that line. An orchestrator that applies the criteria as written either retries copy execution or asks the writer to run sweeps. The second reintroduces the formula stock this leaf removes.
- **Criterion or gap:** design scope Q2-2a ("A file left with only mechanics is deleted and its references repaired") and plan D8 (blueprint repair). D8 fixed :213, Phase 2b and the Tier 3 row but missed Handoff 4.
- **Repair:** delete that one line. The other three criteria in Handoff 4 stay. No test is needed, because it is a one-line doc deletion. The evidence is the grep above returning nothing.

## Nits

1. **Unreachable recording SHA.** The `happy` recording's `meta.json` `source_revision` is `6c2ad2eba`, a U3 worktree commit that is not on the branch. Its lane copy is `18a7ff6b9`, with an identical tree. Once the worktree is gone, gc will drop it.
   - Deferred because every recording's SHA also changes when merge rebases. The chain rule needs a revision, the capture command and the date, and the tree is identical under `.claude/skills` and `.claude/workflow`.
   - It becomes a Fix if a check or tool resolves `source_revision` against the branch history.
2. **Phase 2a input list.** It does not list `brand/approved-copy.md`, but SKILL.md Step 1 checks it on the prep route.
   - Deferred because the skill reads the file whatever the blueprint input list says, and the live prep run found it (the `happy` prep returned DONE with approved copy present).
   - It becomes a Fix if input resolution filters files by the blueprint input list.
3. **"Validated" variants.** Blueprint 2b action 3 still says "2-3 validated headline variants", but no validator is named after the removal.
   - Deferred because it names no deleted file and makes no demand that can't be met.
   - It becomes a Fix if a run shows a writer or orchestrator looking for a variant validator.
4. **Generic Rule-of-One example.** `.claude/workflow/orchestrator/parallel.md:346` says "VOC research + Rule-of-One research" as an example of parallel steps. It is outside the owned paths and is not landing-specific.
   - It becomes a Fix if a run shows the orchestrator scheduling a Rule-of-One step for landing.
5. **Free-text `brand_voice` input.** It remains a landing optional input beside the voice order.
   - Handoff-tests Q2-2a removed it only for pitch, and the landing exclusions give optional-input wording to voc-research-step.
   - It becomes a Fix if a landing handoff's `brand_voice` is shown to override approved copy.
6. **Step numbering.** SKILL.md steps run 0, 1, 1.5, 2, 3, 4, 7, 8, 9.
   - It is cosmetic, and the round-1 defect came from cut-off reading, not numbering.
   - It becomes a Fix with a run whose child skips a step because of the gap.

## Operator actions

None.
