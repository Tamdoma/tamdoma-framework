# Plan: contact-vendor-line

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-content-output/contact-vendor-line`
Worktree: `/home/ivan/.akrogon/worktrees/framework/contact-vendor-line` (branch `contact-vendor-line`, base `66bf99d1ae`)
Sources: brief.md, design.md (locked Taken Q4a corrected by Correction 1, Q6 correction), standing-design.md.

## Read-first

1. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — the rule's single home; `contact_form_fact` line sits at line 27, Validation checklist holds the matching bullet at line 36.
2. `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` — the criterion's test file; renders the injected contact context for a first-write contact unit over the real live-prep harness.
3. `.claude/skills/write-satellite-content/test/live-plan-run.ts` — `livePrepRun()`/`readJson`/`cleanupLiveRoots` helpers the test already uses.
4. `.claude/skills/_shared/scripts/context-build.ts` — subroutine selection: every `work.items[]` selects `batch.units[item.unit_type]` AND `batch.repairs[item.repair.kind]` (lines ~197-215); mode from `deriveUnitMode` (`check-batch-reads.ts`: `repair` field present -> repair).
5. `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` subcommand spreads every repairs-envelope entry field into the unit (`unit = { ...e }`), so `unit_type` reaches the repair handoff.
6. `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `pageUnitType` at line ~474 resolves the brief's `page_kind` (`contact`) into each page repair entry's `unit_type`.
7. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — line 964 `contact_form_fact` value, unchanged.
8. `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — existing test 'contact brief carries contact_form_fact; sibling briefs do not' (line ~589) proves the brief value.
9. `learnings/history/2026-09-27-grep-absence-check-self-match.md` — no grep-absence proof is used anywhere in this leaf.

## Decisions

- **D1.** The rule is written once, verbatim from the locked design: the body "names no form service or provider and describes no data collection, storage or privacy handling". It lands in `page-kind-contact.md` at two spots matching the file's existing shape: one sentence beside the `contact_form_fact` paragraph in the LLM Template section, and one bullet in the Validation checklist. No second file gets the rule (Correction 1; `subroutines/shared/cross-site-copy-rule.md` forbids restating copy rules in a second copy).
- **D2.** Design question "Open for the plan: whether the repair unit's injected context includes `page-kind-contact.md`" — resolved: **yes, by construction**. `context-build.ts` selects `batch.units[item.unit_type]` for every work item regardless of mode (`deriveUnitMode` only changes which `batch.reads` keys are required), and `verify-network.ts` stamps `unit_type: 'contact'` on page repair entries, which `batch-lane repair` passes through. So the one file reaches both first-write and repair writers; nothing is copied to a repair subroutine.
- **D3.** No checker or verify change: Correction 1 dropped the checker rule, no deterministic check is added, `prepare-briefs.ts` `contact_form_fact` is untouched, `contact-form.json` and form wiring are untouched.
- **D4.** Proof is the deterministic rendered context (design's standing-design interpretation): extend `contact-no-reply.test.ts` to render the batch writer's injected context for the fixture network's real contact unit in create mode and for the same unit mutated with `repair: {kind: 'paragraphs', items: [...]}` (the shape `batch-lane repair` emits), asserting the contact subroutine slice carries the rule in both. No paid writer run; model adherence stays unproven (real open limitation below).
- **D5.** Assertions pin each clause of the rule separately: one for `form service or provider`, one for `data collection, storage or privacy handling`, plus the existing `NO_INVENTED_LINE` guard. A one-clause rule fails the test.

## Needed interfaces

All existing, at `AKROGON_BASE` (`66bf99d1ae`):

- `inject-context.ts <skill> <handoff-path>` — renders injected context (exit 0, text on stdout).
- `livePrepRun()` — real fixture-network seed + producers + `prepare-briefs` producing real contact briefs and round-1 handoffs with a `unit_type === 'contact'` work item.
- `batch.repairs.paragraphs` mapping and `batch.reads.repair: [path, spec_path]` — both declared in `write-satellite-batch/SKILL.md` frontmatter; the synthetic repair unit reuses the emitted contact item's `path`, `spec_path`, `evidence_path`.
- `bun:test` runner; `akrogon run-check`.

No new proof machinery, no grants, no env vars (`akrogon status` shows no `Missing:` lines; `readiness.yaml` grants and env lists are empty).

## File/criterion checklist (waves)

Every wave holds exactly one unit -> **serial-solo**: implement-issue's rule has A implement the plan itself, no workers.

### Wave 1 — U1 (already done at plan.synthesis: test file)

- `test(contact-vendor-line)` — `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` gains the vendor/privacy assertions in create mode, a repair-mode render + assertions, and the locked `contact_form_fact` sentence assertion in the file-level test. Committed first on the leaf branch with a `Test-Change:` trailer naming the added cases and that no existing expectation changed.

### Wave 2 — U2

- `page-kind-contact.md` — add the D1 rule sentence to the template section and the matching bullet to the Validation checklist.
- Owned paths: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`.
- Prerequisite: U1 (tests land before product code).

Docs: no agent or human doc is affected beyond the subroutine file itself (it is the product). No `learnings/` update planned.

## Done-criterion proofs

### Criterion 1 — injected contact instructions state the rule in first-write and repair mode; on base they do not

- Observation: the real rendered context text the `write-satellite-batch` worker receives (`inject-context.ts write-satellite-batch <handoff>`), for a fixture-network contact unit in create mode and the same unit as a `paragraphs` repair, sliced to `## Subroutine: targeted/page-kind-contact`; contains `form service or provider` and `data collection, storage or privacy handling` on the leaf, absent on base. Catches: writer receives an old subroutine copy (no vendor rule) -> #474 repeats: the writer names Formspark or a privacy claim in the body.
- Proof command (test): `bun test --isolate ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts`
- Size: minutes (live fixture pipeline, existing 240s timeout).
- Rerun trigger: any change to `page-kind-contact.md`, the `batch.units`/`batch.repairs` maps, `context-build.ts` selection, `batch-lane.ts` repair unit construction, or `verify-network.ts` `unit_type` stamping. No model or outside stage -> no recording; consumers replay nothing.
- Red on base: recorded below (the rule sentences do not exist at `66bf99d1ae`).

#### Checked conditions (decision-reachable breaks of the criterion)

- D1 wording drift (rule loses a clause or moves where the writer does not see it): covered by the two independent `toContain` assertions inside the subroutine slice. Red at planning: base red below; a single-clause variant is the same absent-literal failure, no extra case needed since each clause is asserted separately.
- D2 repair mode drops the contact subroutine (e.g. `unit_type` removed from repair entries, or selection changed to skip `batch.units` on repair): the repair-mode render asserts `## Subroutine: targeted/page-kind-contact` is present before slicing; a drop fails on the header. If `unit_type` is missing, `context-build.ts` fails `batch-unmapped-unit-type` (exit 1), which the exit-0 assertion catches. Red at planning: base red below (rule absent in repair mode too); the header presence is asserted, so a mode-skip regression fails on the header, not a diff of wording.
- Reads-key requirement changes (`batch.reads.repair` requiring keys the unit lacks): render exits nonzero; caught by the exit-0 assertion.

### Criterion 2 — `contact_form_fact` rule and brief value unchanged

- Observation: `page-kind-contact.md` still contains the literal sentence `Never claim the page has no form, and never claim a submitted message is sent, stored, received or answered.` and `contact_form_fact`; the emitted contact brief's `contact_form_fact` still equals `The page renders a contact form whose messages are not delivered.` Catches: the leaf's edit deleting or rewording the existing rule, or the prep script changing the value.
- Proof commands:
  - `bun test --isolate ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` (file-level describe pins the locked sentence + `contact_form_fact` + existing claim words — extended by U1 with the exact-sentence assertion).
  - `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'contact brief carries contact_form_fact'` (existing test proves the brief value; no change to `prepare-briefs.ts` means it passes).
- Size: minutes / seconds respectively.
- Rerun trigger: any edit to `page-kind-contact.md` or `prepare-briefs.ts` line 964.

#### Checked conditions

- U2's edit must not alter the existing sentence: the new exact-sentence `toContain` in the file-level test fails if U2's edit touches it. Red at planning shown by a temporary edit replacing the sentence (discarded before commit), output recorded below.
- The brief value must not change: the filtered `prepare-briefs.test.ts` case is the pinned-value check; shown red at planning by a temporary edit of `prepare-briefs.ts:964` (discarded), output recorded below.

## Red-first record (base `66bf99d1ae`)

Test commit `7ed589efe` on the leaf branch. Runs via `akrogon run-check`, logs under `implementation/`:

- `check contact-vendor-render: 1` — criterion 1 red on base: create-mode render fails `toContain('form service or provider')` (first live test), repair-mode render fails the same clause inside `## Subroutine: targeted/page-kind-contact` (second live test). The repair-mode run also printed `## Subroutine: targeted/repair-paragraphs`, confirming D2's selection path end to end.
- `check contact-fact-sentence-break: 1` — criterion 2 red via a discarded temporary edit that shortened the `contact_form_fact` sentence in `page-kind-contact.md`; the new exact-sentence assertion failed on the truncated text. Edit discarded after the run.
- `check contact-fact-value-break: 1` — criterion 2 red via a discarded temporary edit appending `Submissions go through Formspark.` to `prepare-briefs.ts:964`; the filtered existing test failed on the changed value. Edit discarded after the run; `git status` clean of product edits.

## Open limitation (real)

Whether a writer obeys the rule is unproven without a paid writer run; this leaf deliberately does not make one (Correction 1). A network rerun that repairs contaminated contact bodies exercises it in production.

## Restart boundaries

Not a slow-run leaf: the only long step is `livePrepRun` inside one test (~minutes); rerun the proof command from scratch on failure. Serial-solo implementation needs no wave restart.
