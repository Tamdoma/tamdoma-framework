# Brief 1: U1 landing skill and blueprint rewrite

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u1` (detached at `b2a54c474`). Work and commit only there.

## 1. Goal

The landing writer `write-draft-landing-copy` works from one short client-voice brief instead of the Joanna Wiebe formula library. This covers plan decisions D1-D9 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/landing-writing-brief/plan.md`.

## 2. Acceptance criteria

1. The SKILL.md frontmatter has no `libraries:` and no `context_loading:` block. `kit/quickref.md` has no binding to `joanna-wiebe-methodology.md`. No file under `.claude/skills/write-draft-landing-copy/` names that library.
2. `subroutines/framework/rule-of-one.md`, `subroutines/validation/rule-of-one.md` and `subroutines/validation/seven-sweeps.md` are deleted, and no file in the repo outside `issues/` and recorded `*.jsonl` transcripts names them.
3. Routes: `execution: [sections/hero, sections/benefits]`. `default:` is `prep/voc-research-synthesis, prep/awareness-stage-classifier, prep/trust-signal-planner, prep/section-sequence-planner, sections/hero, sections/benefits`. `prep` and `targeted` are unchanged.
4. SKILL.md body has one `## Writer brief` section stating the six items in section 4 below, with no word or item counts, no ban lists and no formulas.
5. SKILL.md Step 1 halts with `HALT: MISSING_VOICE_SOURCE` before any prep or drafting output when neither `/.spec/shared/business/brand/approved-copy.md` nor `/.spec/shared/business/brand/voice.md` exists. The exception is a handoff carrying `inputs.neutral_draft_approval`: then the writer writes a plain neutral draft and records the approval in the log. `neutral_draft_approval` (type string: who approved and when, as the operator recorded it) is added to `inputs.optional` and to the body's input table. The check runs for routes prep, execution and default, not targeted.
6. `subroutines/sections/hero.md` emits `**Page Title:**` above `**Headline:**`. One sentence governs it: the page title names the offer's main concepts and entities, not necessarily exact match, and is persuasive. The Headline field stays the hero H1, in the same position, keeping its proper-noun rule.
7. None of these strings remain anywhere in the skill folder (except `subroutines/prep/voc-research-synthesis.md`, which you must not touch), matched case-insensitively:
   - Rule of One, Sweep, PAS (whole word), Even If, I Want To, twist the knife, best friend, Copyhackers, Wiebe (except the one writer-brief sentence naming "Joanna Wiebe's voice-of-customer method").
   - Any `<number> words` or `<n>-<m> words` cap.
   - SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, vectorized, "12 principles".
8. `bun run skills:scan`, `bun run hooks:verify-libraries` (regenerates `.claude/hooks/tests/context-loading-coverage.md`), `bun run contracts:verify` and `bun run hooks:typecheck` pass.

No new test file. U2 owns the injector test.

## 3. Read first

- `.claude/skills/write-draft-landing-copy/SKILL.md` (all 461 lines) and every file under its `subroutines/` and `kit/`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:18-36, 205-215, 440-516, 1300-1320`.
- `.claude/skills/write-draft-pitch-copy/SKILL.md` frontmatter, as a pattern for a skill frontmatter shape. Copy nothing else from it.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

**SKILL.md**
- frontmatter `description`: "Writes landing page copy for one campaign offer in the client's own voice, using customers' sourced words and facts from business records."
- Remove `libraries:` and `context_loading:` (and its `# Input Manifest` comment line only if it sits only above context_loading. It labels inputs too, so leave it if unsure). Set routes per criterion 3. Add `neutral_draft_approval` to `inputs.optional`. Do NOT edit the existing `voc_data` or `brand_voice` input rows.
- Body:
  - Delete Purpose's Wiebe sentence wording, Core Philosophy, Step 3 Rule of One, Step 5 Seven Sweeps, Step 6 button test, the Validation Checklist mechanics (keep the Technical items), Quality Criteria, Tone & Style, Key Formulas, and the References library line.
  - Purpose becomes one plain sentence.
  - Step 4 keeps the section list (hero, benefits, social proof, form, objections or FAQ, final CTA) as structure only, pointing at the Writer brief. The form's "3-5 max" count goes.
  - Step 1's "describes ONE person (Rule of One)" becomes "names one audience".
  - Step 1.5, Step 2, Steps 7-9, Subroutine Execution Contract, Dispatch and Output stay. Do NOT edit the Step 2 "If `voc_data` NOT provided" branch or the `extraction/voc-phrases` row of the Subroutines table: another leaf owns them.
  - Remove the Subroutines-table rows for the three deleted ids. Update the `sections/hero` row purpose ("Write hero section copy and the page title from the Writer brief.") and the `sections/benefits` row key inputs (drop `rule_of_one`).
- New `## Writer brief` section, placed right after Purpose. Its substance (your words, plain, no counts or bans):
  1. Voice: read `/.spec/shared/business/brand/approved-copy.md` whole first, then `/.spec/shared/business/brand/voice.md` whole. Approved copy wins on tone. A line marked exact wording is used word for word when used. The approval line at the top of each file names approver, date and scope. Newer owner direction supersedes older. Intake forms never count as approved.
  2. Customer words: use customers' own words only from sourced quotes in the business records (testimonials, research), as recorded.
  3. Joanna Wiebe's voice-of-customer method in two or three sentences: learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back, and let those words shape the headline, proof and objections.
  4. Page job: sell the campaign's one offer to its one audience and ask for the one CTA action from the handoff.
  5. Facts only from records: every number, name, price, result and claim comes from the business records or the handoff. No record, no claim.
  6. Clear sentences a busy reader understands on first pass.

**Subroutines**
- Delete the three files in criterion 2.
- `sections/hero.md`:
  - Inputs: replace `rule_of_one` with `offer_description`, `target_audience` and `cta_goal` (from the handoff). Keep `voc_phrases`, `wireframe_spec` and `proper_noun_allowlist`.
  - Process: Page Title, Headline, Subheadline, CTA button, text under the button. Each gets one plain line of job, no caps, no formula, no examples list.
  - Output format adds `**Page Title:** [page title]` as the first line under `## Hero Section`.
  - Validation lists functions only (page title present and names the offer's main concepts and entities, headline present, CTA is the handoff action, names only from the allowlist).
- `sections/benefits.md`: drop the Even If technique, the feature/benefit/transformation table, the Specificity Rules replacements and invented numbers. Keep: benefits of the offer from records in the client's voice, most important first, the proper-noun line. Replace the `rule_of_one` input with `target_audience` and `cta_goal`.
- `prep/awareness-stage-classifier.md`: drop the point questionnaire, the +1 scoring, the tie-break math and the "Joanna Wiebe / Eugene Schwartz by name" line. Keep: pick one awareness stage (same five names) and the offer commitment (Low, Medium or High) from the campaign inputs, recommend Short or Long with a reasoning trace. Same output path. The output block keeps Stage, Offer commitment, Recommended copy mode, Reasoning trace and Context note, and drops Score breakdown.
- `prep/section-sequence-planner.md`: drop the "Reference Joanna Wiebe's PAS and Why-Try-Buy" line. Rename the Long sequence step "agitate" so the sequence reads hero -> problem -> solution -> benefits -> mechanism -> proof -> CTA -> FAQ, and drop "Shorten agitation" (make it "Shorten the problem section"). The rest stays.
- `prep/trust-signal-planner.md`: change "do the most conversion work" to plain wording ("where it answers the reader's doubt"). Keep paths.
- `extraction/voc-phrases.md`: delete only the `### Quality Check` block (good and bad lists). Leave the rest, including the "If VOC Data NOT Provided" branch.
- `targeted/apply-change.md` Domain Notes: replace "Load the shared Copyhackers methodology library." with "Follow the Writer brief in SKILL.md." Replace "Preserve the Rule of One, CTA goal, and wireframe section contract." with "Preserve the one offer, audience, CTA goal and wireframe section contract." Update its frontmatter description wording "without rerunning the full VOC, Rule of One, section, or validation workflow" to "without rerunning prep or section writing".

**kit**
- `kit/quickref.md`: remove the `bindings:` entry (leave `bindings: []` only if `skills:scan` requires the key, else remove it) and the "When To Load Full Libraries" section. Keep a one-line note that the Writer brief in SKILL.md governs voice, truth and page job.
- `kit/landing-page-copy.template.md`:
  - Delete the Rule of One table, the 7 Sweeps Verification block and the bracket prompts carrying formulas ("Twist the knife", "even if [objection]", "Passes I Want To test").
  - Rename "Problem/Agitation Section" to "Problem Section" with one Problem Statement prompt.
  - Add `### Page Title` with prompt `[Names the offer's main concepts and entities, persuasive]` as the first entry under `## Hero Section`.
  - Keep the other sections as plain prompts.

**Blueprint** `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- :213 "Joanna Wiebe-informed copy system" becomes "client-voice copy system".
- Phase 2b:
  - Purpose: "Write landing copy in the client's voice from the prepared packet, with bounded A/B variants."
  - Input: add `/.spec/shared/business/brand/approved-copy.md (optional)` above the voice.md line.
  - Subroutines: `sections/hero.md` and `sections/benefits.md`.
  - Delete Actions 6 and 7.
- Tier 3 table: delete the `validation/rule-of-one` row.
- Do not touch Phase 2a or any other phase.

**Generated**: run `bun run hooks:verify-libraries` to regenerate `.claude/hooks/tests/context-loading-coverage.md`. Never hand-edit it.

Owned paths: `.claude/skills/write-draft-landing-copy/**` except `subroutines/prep/voc-research-synthesis.md`, plus the blueprint file and `context-loading-coverage.md`. Lands first: nothing. Shared test resource: none.

## 5. Do-not

- Do not touch `subroutines/prep/voc-research-synthesis.md`, the SKILL.md `voc_data` / `brand_voice` input rows, the Step 2 "NOT provided" branch, the `extraction/voc-phrases` table row, blueprint Phase 2a, or `.claude/workflow/orchestrator/domain-routing.md`. Reason: leaf voc-research-step owns them, and edits here create merge conflicts. Exception: none.
- Do not delete `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`. Reason: write-draft-pitch-copy still binds it, and leaf copy-gates-cleanup deletes it. Exception: none.
- Do not edit `_principles/principles-write.md` or `context-build.ts`. Reason: website-writing-brief owns them. Exception: none.
- Do not add tests or test files. Reason: U2 owns the context test. Exception: none.
- If an interface or check forces a change outside the owned paths, return a mismatch with evidence instead. Exception: a revised brief from A.

These exclusions protect sibling-leaf ownership and the single test owner. The only exception for any of them is a revised brief from A.

## 6. Ordered steps

1. `cd` to the worktree and run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.
2. Edit SKILL.md frontmatter and body (criteria 1, 3, 4, 5).
3. Delete the three subroutines. Edit hero, benefits, the planners, voc-phrases and apply-change (criteria 2, 6, 7).
4. Edit quickref and the template (criteria 1, 7).
5. Edit the blueprint (criterion 2).
6. Run `bun run hooks:verify-libraries` and `bun run skills:scan`. Then grep the skill folder and repo for the criterion 2 and 7 strings and paste the empty results.
7. Run the section 7 command, then commit with message `feat(landing): client-voice writer brief replaces Wiebe formula stock`. Use no co-author line.

Advisory size: about 13 files, under 50 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u1 && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run `bun run hooks:typecheck`, `bun run skills:scan` and `bun run hooks:verify-libraries` (criterion 8).

## 8. Done-when and report

Done when criteria 1-8 hold, with pasted command results and grep outputs, and one commit exists on the worktree HEAD. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
