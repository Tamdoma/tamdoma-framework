# #718 status pages beside #721

## Question

Q1. Does the status-copy edit wait for the #721 leaf (blocked-by) or land alone with #721's keep-list naming it? Q2. What does the block say about the hero form, the phone, the response time and `seo.keywords`?

### Carries

Locks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-718.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/seed-decision-721.md`. Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md` (6a blocked-by only where a leaf consumes another's output).

## Findings

Opening map merged in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-merged.md` section K2, with each slot's evidence in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-{A,B,C,D}.md`.

Charting probe (A, 2026-11-19, framework 1b553644e, free): `bun .claude/skills/write-content/scripts/map-unit-types.ts <hand ia> LOCAL` on a plan with `/`, `/privacy/`, `/terms/`, `/thank-you/`, `/form-error/` (all non-home rows SECONDARY) maps privacy and terms to `legal-page`, prints `UNMAPPED_IA_PAGE Thank You | SECONDARY | /thank-you/ | LOCAL` and the same for Form Error, exit 1. The #718 report reproduces.

Rebuttals: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-rebuttal-B.md`, `-C.md`, `-D.md`. Buffalo agent answers: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/buffalo-answers-1.md` (questions `buffalo-questions-1.md`).

- Signpost 6a (A's pick): blocked-by only where a leaf consumes another's output. The status block consumes no #721 output (C, D X5). B R6 holds the edge avoids a certain conflict in one step of one file.
- Framework prep writes no phone into any spec except location `location_details.phone` (`extract-unit-specs.md:417`). `core-contact.md:95` already names an optional `inputs.phone`. Discovery reads `business/info.md` and `goals/*.md` (`_shared/business-data-discovery.md`). Buffalo carries the phone and the 15-minute promise in `inputs.conversion.{phone,form_promise}` on every page (Buffalo Q2), and its status pages have no specs yet.

## Taken

A's pick under full autopilot, 2026-11-19 (signposts 6a, 2a; operator values: removing over adding).

1. No blocked-by edge. One leaf owns both #718 edits. If it lands first, the #721 leaf keeps the Status pages block when it rewrites custom-page Step 4; if #721 lands first, this leaf places the block under the new Write the Page step. The rebase resolves the overlap.
2. The block is a custom-page constraint. The hero holds the H1 and the outcome lines only: no hook, no value proposition, no CTA button line, whatever the hero id.
3. Phone. Correction to the #718 lock (A's, under the operator's late message): prep writes the business phone from `business/info.md` into the existing field name `inputs.phone` on every custom-page unit, and the block uses it. Built as written, no status page could ever show the phone the lock requires, because no custom-page spec carries one. No new field name is introduced. Which office's phone a page shows is the place-pages chart's question (#710); it changes only the value, never the field.
4. Response time stays as the lock words it: "a time only from a record". No spec field carries one, so the framework page states none until a record reaches the writer. Recorded for the operator, not built.
5. `seo.keywords` is used-when-present on custom-page (the #721 leaf's D7 change; `[]` is valid). The mapper keeps `PAGE_TYPES` the same set, and the existing refusal expectation for `/careers` and `/help` flips. The leaf states that an unwireframed SECONDARY route now halts at Step 5c (`ROUTE_STEM_MISSING`/`H1_MISSING`), which names the missing input.

Rejected: blocked-by on the #721 leaf (no consumed output; parks the prep-unblocking fix behind the largest leaf); "phone when the spec carries it" (voids the lock's phone on every site); an `inputs.conversion` block (a new field shape for every page, the place-pages chart's question).
Standing dissent: B holds the edge (R6).

### Correction 2026-11-19 (A's, after the final-shape check; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

Replaces point 3. The canonical phone record is per office: `facts/gbp-profiles.yaml` `offices[].{name, phone}` (`admin-add-business-records/SKILL.md:84`), and the one real status brief asks for "the office phone numbers" (D D4). Prep copies every office's name and phone from that record into `inputs.offices[]` on custom-page and core-contact units, used when present, listed in the spec template and `kit/contracts.md` (B X4, C). This is the field the #721 lock already named for core-contact, so one field serves both units. The status block gives the office phone numbers from `inputs.offices`. The place-pages chart's per-route office (#710) picks from the same list.
Point 1 addition: this leaf also makes `seo.keywords` used-when-present in custom-page's own Step 1, so it works whichever leaf lands first (C).

### Charting observations 2026-11-19 (A, framework 1b553644e, free)

- `bun test ./.claude/hooks/tests/inject-context.test.ts`: 46 pass, 0 fail. Reaches `inject-context.ts write-batch <handoff>` rendering a write-batch worker, the render the done-criteria are read on. Limits: does not render a custom-page unit with the Status pages block or `inputs.offices`, which the leaf builds.
- `bun test ./.claude/hooks/tests/map-unit-types.test.ts`: 15 pass, 0 fail, including the expectation that `/careers` and `/help` SECONDARY rows are refused, which this leaf flips. Limits: hand IA files only.

### Correction 2026-11-19, after the leaf review (A's; reviews `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-B.md`, `-D.md`)

1. The writer does not own the H1 (`inputs.seo.h1`, carried from the meta mapping) or the title tag (B S1). The lock's "title tag and H1 state the outcome" lands where they are made: `test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`'s SECONDARY guidance says a page that reports an outcome gets a title and H1 stating the outcome. The Status pages block says the hero is written around the spec's H1. This is a correction of seed #718 under the operator's late grant (consequence: the block as written orders the writer to change a value it must copy verbatim).
2. `offices[].name` in `facts/gbp-profiles.yaml` is the office folder slug (D S1; `admin-add-business-records/SKILL.md` record shapes). `inputs.offices[]` is `{label, phone}`: `phone` from gbp-profiles, `label` the office's display name as `business/locations/<name>/` records state it; no label means the number is given without one, never a title-cased slug. Open for the plan: which locations record holds the display name.
3. This leaf writes `inputs.offices` on custom-page units only. The core-contact copy and its read move to the writers-write-the-spec-sections leaf, which owns `core-contact.md` (D S2); whichever lands second keeps one prep instruction for both unit types.
4. `inputs.offices` joins Step 2.6b's allowed list (B S2). The read of `facts/gbp-profiles.yaml` is written in `extract-unit-specs.md` itself, not in `_shared/business-data-discovery.md` (B S3). `custom-page-registration.test.ts` pins Step 4's `UNMAPPED_IA_PAGE` halt text, which stays for other types (B S4).
5. Criterion on `seo.keywords`: a write-batch render carries the spec path, not its contents (C, `batch-size-fit.test.ts`), so the proof is the reviewing seat reading custom-page's Step 1 text, not a render of a hand spec. `facts/gbp-profiles.yaml` exists on LOCAL sites only (C), so NATIONAL and ECOMMERCE status pages carry no `inputs.offices` and give no phone; missing stays missing (signpost 2a), recorded as a limit. Review `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-C.md`.
