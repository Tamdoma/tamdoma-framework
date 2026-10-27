# Plan: contact-form-copy

Synthesized from the brief and the locked design (B-contact). Live surfaces verified: the only places a no-reply part exists today are the contact writer template (as `the no-reply note`, renamed from `reach-note` in f68e53fd5) and the anatomy fixture entry `reach-note` that the contract test pins. `prepare-briefs.ts` emits no part list, so the design's conditional "if it names the part" resolves to: no change there.

## Decisions

- D1: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — remove the no-reply note part. `required_sections` becomes only `` `the invitation` ``; numbered item 3 (`the no-reply note` instruction) is deleted and the old item 4 (`the service area note`) renumbers to 3; the validation line "The no-reply note names no email, phone, or address and promises no reply." is deleted. The line "No invented phone, street address, email, or map location is introduced; without `entity_intake` none appears at all." stays byte-identical. No other byte changes. This is the only writer-facing instruction surface: `write-satellite-batch` SKILL.md frontmatter maps `unit_type: contact` to `targeted/page-kind-contact`, and `inject-context` splices that file verbatim as `## Subroutine: targeted/page-kind-contact`.
- D2: `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — contact `required_sections` becomes `["invitation"]`; `reach-note` is deleted. `optional_sections` and `thank_you` stay byte-identical. The fixture still satisfies `page-kind-anatomies.schema.json` (`required_sections.minItems: 1`), so the shared schema-validation pair in `content-weaver-contract.test.ts` is untouched.
- D3: `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — the comment above the contact anatomy assertion is rewritten (the renderer keeps the contact form under the locked form decision; the no-reply note is removed because a form contradicts it) and `assert.deepEqual(contact.required_sections, ["invitation", "reach-note"])` becomes `["invitation"]`. The thank_you expectations and the no-form-name loop stay.
- D4: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — no change. The script emits exactly the page-brief schema fields plus `contact_pair`; it never named a section or part (the design's conditional surface resolves to absent). `contact_pair` stays: it names the form fields for renderer-package-cutover, not a message part.
- D5: Recorded content under `.claude/workspaces/seo/satellite-network/test/fixture-network/` is not re-captured. Those pages are recorded model output replayed under standing-design's recorded-output rule; a fresh call runs only under a covering grant, and this leaf has none (`readiness.yaml` grants: `[]`). See Open limitation.
- D6: Doc surfaces — `write-satellite-content/SKILL.md` names the subroutine only by id (no no-reply wording), `write-satellite-batch/SKILL.md` maps `contact` by unit type, `write-review-copy/subroutines/lanes/satellite.md` references `required_sections` generically, `quickref.md` carries no per-kind part text, and the workspace runbook never mentions it. No doc file changes.

## Read-first

- `brief.md`, `design.md` (this leaf folder)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — the edit surface
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — contact entry
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — contact/thank_you anatomy test (line ~157)
- `.claude/skills/write-satellite-content/test/live-plan-run.ts` — shared live-prep harness (`livePrepRun`, `cleanupLiveRoots`, `readJson`, `runPrep`)
- `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` — inject-context render pattern (`INJECT`, `run()`)
- `.claude/skills/_shared/scripts/context-build.ts` — batch unit_type -> subroutine splicing
- `.claude/skills/write-satellite-batch/SKILL.md` — `batch.units.contact` mapping

## Interfaces

- `livePrepRun(): Promise<{ ctx: Ctx; siteIds: string[] }>` in `test/live-plan-run.ts` — seeds a temp repo, runs the real init/providers/pools/network-plan producers plus the real `prepare-briefs` (240s class), leaves per-site `04-content/briefs/*.json` and `controlRoot/content-handoffs/round-1/*.json`.
- `inject-context` CLI: `bun .claude/skills/_shared/scripts/inject-context.ts write-satellite-batch <handoff-path>` — prints `## Subroutine: targeted/page-kind-contact` spliced verbatim for a batch item with `unit_type: contact`. Spawned with `CLAUDE_PROJECT_DIR=<worktree>` and `TAMDOMA_TEST_SPEC_ROOT=<runRoot>/.spec` (`buildSeesProjectDir` requires the real `.claude` tree).
- Work-item shape: `{ unit_id, unit_type: 'contact', spec_path, evidence_path, ... }`; a filtered single-item `work.items` batch handoff renders the contact subroutine alone.

## Wave checklist

### Wave 1 — U1 (serial-solo: one unit, one wave)

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — D1
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` — D2
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — D3

Owned paths: the three files above. Shared test resource: none (the live-prep test builds its own temp repo). Prerequisites: none. One unit in the only wave means this run is serial-solo: A implements the plan itself with no workers.

### Affected docs

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — the writer instruction itself, edited per D1.
- No other agent or human doc names the no-reply part; verified by grep over `.claude/skills`, `docs/`, `.claude/guides`, `.claude/agents`, and the satellite-network runbook.

## Done-criterion proof

Brief criterion 1: "Contact briefs prepared for the fixture network carry no no-reply part, the contact writer instructions and validation line no longer ask for or check one, and the rule against printing an email, phone or address not supplied by entity intake is unchanged."

Observation mapping — the criterion has three clauses:

| clause | observable | proof |
|---|---|---|
| 1a. fixture-network contact briefs carry no no-reply part | Real `prepare-briefs` run over the fixture-network pipeline: contact briefs exist on disk and the writer context for their batch unit carries no no-reply part | T2 (below) |
| 1b. writer instructions no longer ask for one | The injected `## Subroutine: targeted/page-kind-contact` text contains no no-reply/reach-note part | T1 + T2 (context render is the verbatim splice) |
| 1c. validation line no longer checks one; the no-invented-contact rule stays | The same rendered text drops the no-reply validation bullet and keeps "No invented phone, street address, email, or map location" | T1 + T2 |

- Real boundary: `prepare-briefs` + `inject-context` CLIs over the real fixture-network producers (init, provider build, pool build, network plan); no model stage.
- Before: rendered contact subroutine names `the no-reply note` in `required_sections`, instructs "state that the page carries no way to send a message", and validates it; the anatomy fixture requires `reach-note`.
- After: rendered subroutine carries `the invitation` only, no no-reply ask or check, and the no-invented-contact line is verbatim; fixture requires `["invitation"]`.
- Product failure caught: a contact page printing "this page carries no way to send a message" beside a live form (#409), because the writer is instructed to say it.
- Proof commands (each run through `akrogon run-check --name <label> -- <cmd>`):
  - `contact-anatomy` — `bun test .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (existing file, assertion flipped per D3; new presence/absence asserts on the contact subroutine text added)
  - `contact-no-reply` — `bun test .claude/skills/write-satellite-content/test/contact-no-reply.test.ts` (new file, T2)
- Size: `contact-anatomy` seconds; `contact-no-reply` minutes (livePrepRun is a 240s-class real pipeline run inside a temp repo).
- Rerun trigger: any change to `page-kind-contact.md`, `page-kind-anatomies.example.json`, the `write-satellite-batch` `batch.units` mapping, `context-build.ts` splicing, or `prepare-briefs.ts` contact fields. No model or outside stage is recorded by this leaf's proof, so no recording is produced; the subroutine file itself is the model-facing input, and re-capturing weaver output is a sibling leaf's paid-run decision (D5).

### Criterion-condition check (per decision, shown red at planning)

| condition | decision | case or traced reason |
|---|---|---|
| writer instructions no longer ask for a no-reply note | D1 | T1/T2 absence asserts — red at planning because the current subroutine still contains the part; violation = re-adding any `no.?reply`/`reach-note` text to the file |
| validation no longer checks the note | D1 | Same T1/T2 asserts — the deleted validation bullet is what would reappear; red shown by the live current state |
| no-invented-contact rule stays | D1 | T1 presence assert on the exact line — violation case: deleting the rule line turns the test red (deliberate-break case verified in the same test run shape: the assert reads the file, not a count) |
| briefs carry no no-reply part | D4 | Traced: `page-brief.schema.json` is `additionalProperties: false` and `briefJson` writes only schema fields plus `contact_pair`, so no no-reply field can reach a brief without a schema change, which `validateBriefSchema` inside `prepare-briefs` itself halts on (`BRIEF_SCHEMA_INVALID`). The schema boundary makes the violation unrepresentable at this boundary; the T2 brief-existence + context asserts cover the criterion's real surface |
| anatomy stays schema-valid after the deletion | D2 | The existing shared validation pair (schema vs fixture) inside `content-weaver-contract.test.ts` runs in the same file the assertion flip lands in; `["invitation"]` satisfies `minItems: 1` |

### T2 outline (new test file `contact-no-reply.test.ts`)

1. `livePrepRun()` — real pipeline + prep in a temp repo (reuses the shared harness, no new machinery).
2. Collect every `04-content/briefs/*.json` with `page_kind === 'contact'`; assert at least one exists (fixture sitemaps all carry a contact page).
3. From `controlRoot/content-handoffs/round-1/*.json`, take a `work.items` entry with `unit_type === 'contact'` and write a single-item batch handoff JSON under the temp `.spec`.
4. Spawn `inject-context write-satellite-batch <handoff>`; assert exit 0, `## Subroutine: targeted/page-kind-contact` present, `/no.?reply/i` and `reach.note` absent from the whole render, and "No invented phone, street address, email, or map location" present.

## Acceptance criteria

1. `page-kind-contact.md` names only `the invitation` as required, lists no no-reply part, and keeps the no-invented-contact validation line verbatim.
2. The anatomy fixture's contact `required_sections` is `["invitation"]` and the file still validates against `page-kind-anatomies.schema.json`.
3. `content-weaver-contract.test.ts` asserts the new contact anatomy and comments the new reason.
4. `prepare-briefs.ts` unchanged; emitted contact briefs and handoffs carry no no-reply part.
5. The injected writer context for a contact unit contains no no-reply part and keeps the no-invented-contact rule.

## Open limitation

Recorded contact pages and dists under `fixture-network` (and the `homepage-chain` seeds/recordings) keep their captured copy, including no-reply-adjacent lines written under the old instruction. They are recorded model output; re-capturing them is a paid re-record owned by a leaf with a covering grant (D5). This leaf changes the instruction surface, not the recordings.

## Red evidence

- `contact-anatomy` — `check contact-anatomy: 1 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-anatomy-1793032561462-2361378.log`: 60 pass / 2 fail. `(fail) contact and thank_you anatomies carry no form or receipt sections` (fixture still requires `reach-note`) and `(fail) contact writer instructions carry no no-reply part and keep the no-invented-contact rule` (subroutine still contains `the no-reply note`).
- `contact-no-reply` — `check contact-no-reply: 1 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-no-reply-1793032566289-2361891.log`: real prep over the fixture-network pipeline produced contact briefs, and the injected `## Subroutine: targeted/page-kind-contact` still contains `the no-reply note` (`expect(contactSection).not.toMatch(/no.?reply/i)` failed).
- Both tests committed on the leaf branch at `ef7a673e0` before any product edit. The earlier `check contact-anatomy: 1` run at `check-contact-anatomy-1793032540859-2360195.log` predates `bun install` (`Cannot find package 'js-yaml'`) and is discarded as setup noise.
