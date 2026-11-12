# Slot B territory map: batch-library-selection

Independent map. I did not read A's map or contact another agent.
Paths below are relative to the repository unless they start with `/`.
Source claims name the file and function or Markdown section inspected.
A declaration is evidence of intended loading, not proof of actual necessity.

## F1. Position

Use the parent's selected-subroutine library declarations for batch and
non-batch workers. Delete `batch.libraries`, rather than introduce another
unit-type-to-library map. The existing batch unit/repair map already resolves
the work into parent subroutines.

First reconcile the declarations with the worker's actual job. A mechanical
switch today would remove a library explicitly required by assembly's Work
section and add 8,469 bytes to extraction. It is not a safe size-only patch.

The immediately defensible saving is test-check's universal and quality
workers: 33,040 library-file bytes each, 33,281 bytes including section headers.
The usual three separate check batches could avoid 66,080 file bytes total.
Category-rules would still receive all six packs under the parent's current
map. Nine of eleven worker kinds get no smaller from this mechanical switch.
Extraction gets larger. Assembly gets smaller by dropping contested guidance.

Evidence: `context-build.ts:buildContext` in
`.claude/skills/_shared/scripts/`; `test-check-batch/SKILL.md:batch`;
`test-audit-deliverable/SKILL.md:context_loading`;
`test-audit-deliverable/subroutines/prep/compute-check-batches.md:Purpose`;
`dev-assemble-batch/SKILL.md:Work` and inventory F3 below.

The lasting value is deleting a second policy source. The safe byte saving is
real but concentrated, not an 84 KB saving on every assembly worker.
I have not measured a candidate's token saving. No paid call was authorized
for B, and the logs do not report library-specific tokens. F5 records actual
baseline model usage, not a fabricated bytes-to-token conversion.

## F2. Starting text, end to end

The ten `meta-batch-slot-N/SKILL.md` files are thin fork/background skills.
Slots 1–5 pin Opus 5.5, slots 6–10 Sonnet 5.5. Each has ten shell injection
lines invoking `inject-context.ts --render <slot> "$ARGUMENTS" --page 1..10`.
The worker is `handoff.skill`, not the slot name.
Evidence: all ten slot frontmatters and injection lines.

`inject-context.ts:run` calls `buildSlotRender` for `--render`, otherwise
`buildContext`. `buildSlotRender` loads the worker skill named by the handoff,
requires batch frontmatter and ten ordered injection lines, strips its
frontmatter, replaces the first injection line with one built context, drops
the other nine, and substitutes the handoff argument in remaining body text.
The worker's own Work instructions therefore surround the inserted context.
`slotName` is not used by the builder to choose the libraries.

`context-build.ts:buildContext` anchors file reads to the script's repository,
not cwd. Batch mode loads the parent's kit and frontmatter. It validates
create/review unit types and repair kinds, including repair ownership, then
collects both `batch.units[item.unit_type]` and
`batch.repairs[item.repair.kind]` when present. It deduplicates subroutines in
first-work-item encounter order. Repair mode does not mean repair-only
context. A repair with `unit_type: page` also selects page assembly.

Current ordered build:

1. Handoff, containing the full variable handoff JSON.
2. Prefix principles, parent quickref and parent contracts when declared.
3. Whole library files, trimmed, one `## Library: <path>` section per path.
4. Parent docs declarations and handoff subject identities in batch mode.
5. Create-only injected unit briefs declared by `batch.inject.create`.
6. Selected parent subroutine documents.
7. Conditional forms/display/site-package/chrome text and the log-facts contract.

The direct non-batch path resolves its route from an explicit argument,
handoff/blueprint, or direct handoff route. It uses that route's ordered
subroutines. Routed skills do not silently select a default route.

For a parent with `context_loading`, the exact current library algorithm is:

- Batch: deduplicated `always.libraries + batch.libraries`.
- Non-batch with selected subroutines: deduplicated
  `always.libraries + union(targets.subroutines[selected].libraries)`.
- Non-batch with no selected subroutines: `always + targets.full`.
- Without `context_loading`: every `libraries.required[].path`, for either path.

This branch, rather than subroutine selection, is the divergence.
All paths resolve relative to the parent skill for a batch.
Missing target entries currently contribute an empty list.
Missing library files fail the build. No library is fetched from the network.
Evidence: `context-build.ts:buildContext`, `section`, `subroutineFile`,
`buildSlotRender` and `inject-context.ts:run,emit`.

`inject-context.ts:emit` runs fit checking only with `--page` and prints the
requested page. `context-pages.ts:pageBodies,paginate,checkFit` splits by
whole lines, 10 pages, 28,000 JS characters/page, 27,871 usable body characters.
Each page ends in a fingerprint containing the full build hash and length.
Unused pages contain only the fingerprint. Size limits are characters, not
UTF-8 bytes or tokens. Ten page commands rebuild the same context separately.

Dispatch admission builds the same text and checks fit in
`.claude/hooks/validation/validate-handoff-schema.ts:validateHandoffSchema`.
`batch-size-fit.ts:fitSlot` renders the real slot against a temporary candidate
handoff. Its `batchItems` passes through manifest unit fields, strips status
and rebases paths. `batchHandoffJson` constructs a small fixed top-level
inputs object. `batch-lane.ts:create/repair` uses these fit/emission helpers.
Completion's context-delivery proof checks delivered page integrity, not
whether a library is needed for a job. See F6.

## F3. Complete worker inventory

All worker and parent names in this section mean
`.claude/skills/<name>/SKILL.md`, frontmatter `batch` / `context_loading`.
The appendix contains the complete parent context-loading blocks once per
parent, including full-mode lists. `write-satellite-content` has no block.

Library sizes below are `file bytes / printed section bytes`.
Printed means the UTF-8 bytes of
`## Library: <path>\n\n<trimmed file>\n`, before separator and page fingerprints.
For a same-list comparison section separators are unchanged. Removing a
section also removes its 6-byte join separator when both neighbors remain.
These are current working-tree measurements, not numbers copied from intake.

### W1. arch-template-build-batch

Parent: `arch-create-wireframe`. Always: empty.
`batch.libraries`, all printed today:

- `libraries/section-patterns.md`: 2,506 / 2,548.
- `libraries/national-section-patterns.md`: 1,887 / 1,938.
- `libraries/ecommerce-section-patterns.md`: 2,100 / 2,152.

Total files 6,493. Sections 6,638.
Unit `template-type -> patterns/section-referencing` declares those same three.
No repair kinds. Selecting by unit type saves 0.

### W2. design-compose-batch

Parent: `design-create-compositions`. Always empty. Batch libraries empty.
No printed libraries, 0 bytes. Units:
`custom -> build/page-composition`, `template -> build/template-composition`.
Repairs: `missing_slots -> targeted/missing-slots`,
`rendered_review -> targeted/rendered-review`.
Parent only declares `targeted/missing-slots: []` in its target map.
The other selections have absent entries, which the current builder treats
as empty. Selection saves 0. This is an existing completeness gap if a future
implementation assumes every parent target is explicitly declared.

### W3. design-variant-batch

Parent: `design-create-mockup`. Always, full and all declared target lists empty.
Batch libraries empty. No printed libraries, 0 bytes.
`variant`, repairs `functional` and `distinctness` all map to
`build/variant-builder`, with an empty parent list. Selection saves 0.
Create additionally injects the unit's `spec_path`, not a library.

### W4. dev-extract-batch

Parent: `dev-build-astro`. Always: `libraries/astro-syntax-quickref.md`.
Batch libraries: `libraries/content-separation-patterns.md`.
Printed today:

- `libraries/astro-syntax-quickref.md`: 7,592 / 7,640.
- `libraries/content-separation-patterns.md`: 28,201 / 28,255.

Total files 35,793. Sections 35,895.
`page -> phases/content-extraction`: parent adds content-separation and
`libraries/seo-structured-data.md` (8,469 / 8,515).
`missing_fields -> targeted/missing-fields`: parent adds content-separation.
Unit selection therefore adds 8,469 file bytes for create/review page units.
A repair without a page type is unchanged. A repair carrying page type also
adds SEO. This worker does not get smaller.

### W5. dev-assemble-batch

Parent: `dev-build-astro`. Same always Astro quickref as W4.
Batch libraries are the following eight, after that always file:

- `libraries/content-collections-guide.md`: 4,963 / 5,015.
- `libraries/content-separation-patterns.md`: 28,201 / 28,255.
- `libraries/islands-patterns.md`: 10,078 / 10,121.
- `libraries/mockup-to-components-guide.md`: 6,611 / 6,664.
- `libraries/seo-structured-data.md`: 8,469 / 8,515.
- `libraries/schema-graph-rendering.md`: 5,317 / 5,366.
- `libraries/prohibitions.md`: 7,776 / 7,814.
- `../_shared/libraries/html-artifact-fidelity.md`: 5,222 / 5,281.

With the always file: 84,229 file bytes, 84,671 section bytes.
Re-measured by file sizes and by actual `--render` against
`hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json`
under `.claude/`. Rendering succeeded with all nine sections.
Full render was 150,386 bytes using the relative handoff argument.
An absolute argument changes wrapper text, not these library section bytes.

Mappings and mechanical parent-selection results:

| Work selection | Parent library set beyond always | File bytes | File bytes saved |
|---|---|---:|---:|
| `page -> phases/page-assembly` | collections, separation, islands, mockup, SEO, schema graph | 71,231 | 12,998 |
| `failing_checks -> targeted/failing-checks` alone | same six | 71,231 | 12,998 |
| `rendered_review -> targeted/rendered-review` alone | separation, islands, mockup, Tailwind | 58,993 | 25,236 |
| `site_annotations -> targeted/apply-site-annotations` alone | separation, islands, SEO | 54,340 | 29,889 |

Tailwind is `libraries/tailwind-integration.md`, 6,511 file bytes.
If repair rows also carry `unit_type: page`, the union matters:
`rendered_review` becomes 77,742 bytes, saving only 6,487.
`site_annotations` becomes 71,231 bytes, saving 12,998.
Mixed batches use a union, not the sum of per-unit savings.

The page saving consists exactly of prohibitions plus HTML fidelity.
The latter is explicitly required by `dev-assemble-batch:Work` when a unit
carries `fidelity_source`. Removing both indiscriminately is not justified.
Parent selection also adds Tailwind to rendered-review repair, a current
batch/non-batch difference rather than a saving.

### W6. test-check-batch

Parent: `test-audit-deliverable`. Always empty.
Batch libraries, all printed today:

- `libraries/rules/architecture.md`: 5,499 / 5,543.
- `libraries/rules/design.md`: 9,969 / 10,008.
- `libraries/rules/development.md`: 3,330 / 3,373.
- `libraries/rules/meta.md`: 7,088 / 7,124.
- `libraries/rules/testing.md`: 3,658 / 3,697.
- `libraries/rules/writing.md`: 3,496 / 3,536.

Total files 33,040. Sections 33,281.
No repairs. Parent mappings:
`universal -> checks/universal: []`,
`quality-criteria -> checks/quality-criteria: []`,
`category-rules -> checks/category-rules: all six packs`.
First two save all 33,040 file bytes each if their batch has no category-rules
unit. Category-rules and a mixed batch containing it save 0 by type alone.

### W7. test-meta-tag-batch

Parent: `test-audit-technical-seo`. Always empty.
Batch prints `libraries/on-page-elements-guide.md`: 5,812 / 5,861.
`meta-tags -> planning/meta-tag-generation` declares that same file.
No repair kinds. Selection saves 0.

### W8. test-schema-batch

Same parent as W7, always empty.
Batch prints `libraries/schema-structured-data-guide.md`: 8,967 / 9,022.
`schema -> planning/schema-recommendation` declares that file.
No repair kinds. Selection saves 0.

### W9. write-batch

Parent: `write-content`. No `batch.libraries` key.
Always prints `libraries/writer-brief.md`: 3,393 / 3,432.
Full and every target library list are empty.
Each unit maps to `units/<same-name>`:
`buying-guide`, `case-study-page`, `category-page`, `commerce-functional`,
`comparison-page`, `core-about`, `core-contact`, `core-homepage`,
`core-pricing`, `custom-page`, `industry-page`, `legal-page`, `location-page`,
`product-page`, `resource-page`, `service-page`, `solution-page`.
Repairs: `missing_sections -> targeted/missing-sections`,
`rendered_review -> targeted/rendered-review`, `violations -> targeted/violations`.
Every mapping adds no library. Selection saves 0 for every unit and repair.

### W10. write-satellite-batch

Parent: `write-satellite-content`. No `batch.libraries`, no parent
`context_loading`, no required library inventory. Prints no libraries, 0 bytes.
Units `home`, `service`, `service_city`, `about`, `contact`, `blog_post`,
`topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`,
`question_detail`, `topic_cluster`, `geo_cluster`, `thank_you` map to
`targeted/page-kind-<same-name>`.
`dilutor_choice -> units/dilutor-choice`.
Repairs `paragraphs`, `links`, `review`, `chrome`, `display` map to
`targeted/repair-<same-name>`.
All currently need no whole Library section by declaration. Selection saves 0.
Builder appends display and chrome rule text conditionally, outside libraries.
Evidence: batch frontmatter; parent frontmatter; `context-build:buildContext`.

### W11. test-rendered-satellite-batch

Parent: `test-audit-design-impeccable`. Batch libraries empty.
Always prints `../_shared/libraries/impeccable-design-contract/INDEX.md`:
4,909 / 4,975.
`site -> phases/rendered-satellite-review`,
`network-variety -> phases/rendered-satellite-variety`; both parent target
lists empty. Repairs explicitly empty. Selection saves 0.

## F4. What the jobs actually need

### N1. Wireframe scope is not unit type

The parent declares all three section-pattern libraries for template-type.
`patterns/section-referencing:Load Section Patterns` explicitly says the base
section-pattern file is injected. National and commerce files are scope
references per the parent's library purposes. All work still has one type,
`template-type`, regardless of business scope. Type selection cannot choose
among these three.

`prep/compute-template-batches:Step 3` writes template_type, wireframe_stem and
research_path, not business_scope. `batch-size-fit:batchHandoffJson` does not
forward business_scope as a top-level input. It passes through unit fields,
so a producer could carry one, but this producer does not declare it.
The research file may contain further scope facts. I did not inspect actual
research instances, so I do not claim a reliable machine-readable scope field.
Retain the declaration's three-file union unless scope selection is separately
settled and proved. No unit-type saving is available here.

### N2. Assembly has needs outside the parent map

Astro syntax, collections, separation, islands, mockup conversion, SEO and
schema-graph guidance have declaration evidence for page assembly and failing
checks. `page-assembly:Branch on Resolved Membership` explicitly references
content-separation's overflow-rendering pattern. The job creates Astro
composition pages, including schema rendering from unit `schema_facts`.
`dev-assemble-batch:Work` directly names schema-graph-rendering for those facts.
These are sufficient reasons to retain that declared set in this chart.
I did not prove each entire guide irreducible.

Fidelity depends on `work.items[].fidelity_source`, not `unit_type: page`.
`dev-assemble-batch:Work` explicitly requires the HTML fidelity library.
`dev-build-astro/subroutines/prep/compute-batch-assignments.md:Step 2`
assigns fidelity_source per page and schema_facts per route. The generic batch
handoff passes those unit fields through. The fidelity library's Authority
Model says what markup/styling must survive. Its Known Gaps explicitly says
the handoff signal is not itself runtime enforcement. Thus the parent map is
missing important guidance, rather than proving that guidance unnecessary.

Prohibitions overlaps executable artifact checks. Its file includes rules
about component-only pages, centralized data bundles and rendering hazards.
The earlier `fork-context-size/CHART.md:Forks taken` explicitly moved
prohibitions into a writer library. Removing it changes that prior decision.
I read its headings, command ownership section and inline-HTML prohibition,
not every command implementation. I have not proved that the current gates
cover every prohibition. Do not count all 7,776 bytes as a safe deletion yet.

`targeted/failing-checks` and `targeted/rendered-review` read the artifact and
spec and fix flagged defects only. The parent's repair bindings are evidence
of intended guide sets, not a demonstrated need for every guide. Rendered
review's parent map includes Tailwind, which current batch loading omits.
`targeted/apply-site-annotations` can modify page, component, island or data,
runs build/regression checks and records closure proof. Its needs depend on
the affected owner and defect as well as repair kind. There is no inspected
selector declaration for that finer distinction. Retain the broad union.

### N3. Extraction's parent declaration needs review

`dev-extract-batch:Work` asks for structured data extraction, preserving writer
content and component keys. `phases/content-extraction` and
`targeted/missing-fields` operate on those data/spec contracts.
The parent declares Astro quickref always, separation for both, and SEO for
the create subroutine. No inspected extraction text explicitly names the SEO
library. That is an audit question, not proof it can be removed from the
parent or newly inserted into every batch. Reconcile it before the shared
selector switches behavior. Keeping current extraction behavior avoids an
8,469-byte regression. Astro-always could also be overbroad, but changing it
for other dev routes is beyond a justified size-only patch.

### N4. Check libraries depend on the check and deliverable category

`checks/universal:Process` uses existence, structure, completeness, handoff
and log facts. `checks/quality-criteria:Process` uses the target skill's quality
criteria. Neither job uses a category rule pack. This agrees with their empty
parent declarations. This is the strongest removal case.

`checks/category-rules:Load Rule Pack` explicitly asks for
`libraries/rules/[category].md`, not six unrelated packs.
The parent nevertheless declares all six. For category-rules, actual need is
one pack selected by category, sometimes inferred from target_skill.
`prep/compute-check-batches:Step 3` reads/infer these facts but its manifest
example only carries unit_id/type/path/status. `batchHandoffJson` only forwards
batch/manifest/assignment/output inputs. A spec_path may carry them, but the
inspected prep example does not establish that transport. Do not infer
category by reading arbitrary business files or by `unit_type: category-rules`.

If category were safely available at render time, a single-pack worker would
save 33,040 minus that pack's file bytes: architecture 27,541; design 23,071;
development 29,710; meta 25,952; testing 29,382; writing 29,544.
That is a distinct scope/context contract change, not simple unit selection.

### N5. The other workers already carry their declared narrow sets

W2/W3 need no whole libraries by parent declaration.
W7's on-page guide and W8's schema guide match their jobs and parent bindings.
`planning/schema-recommendation:Common Business Schema Types` explicitly
references the schema guide's subtype list. These workers have one type each.
National/ecommerce planning selects different subroutines in the parent but
uses the same respective guides. Batch types do not encode business scope.
I did not prove that the entire guide is needed by every page/template.

W9's `writer-brief` is unconditional in the parent and named by the worker's
Work instructions. Every listed page/repair mapping adds nothing else.
W10 has no library waste to remove. W11's design-contract INDEX is explicitly
always-loaded by the parent for both review types.
These claims use declarations and worker instructions, not new model trials.

## F5. Measured transcripts and cache behavior

I searched actual Claude Code subagent JSONL files under
`/home/ivan/.claude/projects/`. The following are workers whose first user
message identifies the batch skill itself, not parent runs that merely
mention a batch skill in a manifest.

Let P be this exact directory:
`/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer-action`.

| Ref | Transcript under P | First-call plain input | Cache write | Cache read | Unique model calls |
|---|---|---:|---:|---:|---:|
| T1 | `750e3e63-f0be-4594-b9d8-1bca54b6e2fb/subagents/agent-acdb16f61baf04528.jsonl` | 2 | 57,764 | 0 | 3 |
| T2 | `5dd38c02-1300-4739-8f9d-b5e18efd2fd4/subagents/agent-a8b1cc2cbfb0e3ddb.jsonl` | 2 | 0 | 57,764 | 3 |
| T3 | `03cbecea-fcdc-4f1d-996f-8118c37aea84/subagents/agent-a57eb959b43b02834.jsonl` | 2 | 57,750 | 0 | 3 |
| T4 | `504c6f71-87d7-40a2-8363-bec710f953ab/subagents/agent-a53074479be2fb423.jsonl` | 2 | 50,012 | 7,782 | 3 |

Each is dev-extract-batch. First user prompt is line 1. First assistant usage
is line 16. Final first-call chunks are line 33 in T1/T2/T4 and line 29 in T3.
All these cache writes are reported as ephemeral_5m, with no 1h writes.
Deduplicate assistant chunks by `message.id`: tool-use blocks from one model
response appear as multiple JSONL entries. Counting assistant lines would
wildly overstate calls.

T1/T2 prompts are byte-identical: 81,184 bytes, SHA256
`ea5b619a0e26449dddf59862e1d983cc4dd676d236b106f49cd1310f6a2d5653`.
Both contain 35,895 bytes of clean library sections: Astro 7,640 and separation
28,255. Counting raw spans in the paged prompt gives 36,019 because a page
fingerprint adds 124 bytes inside the separation span. I removed the injected
fingerprint line to count the library itself. Header/separator bytes are
kept distinct from file bytes throughout this map.

T3/T4 prompts differ: 81,304 and 81,400 bytes. They contain the same clean
library section sizes. T1's later calls read 57,764 and 64,918 cached tokens
(lines 50 and 58), creating 7,154 and 4,163 tokens respectively. The third call
is the terminal reply after tool outputs, despite the worker's two-turn Work
instruction. Therefore bytes removed from startup would affect a context
reused over several calls, but are not paid as entirely fresh input each time.

A true dev-assemble-batch sample also exists:
`/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/38116d80-2865-4038-b5a3-151eda613cdd/subagents/agent-ae446cb3701e37fff.jsonl`.
Line 1 is the first prompt. First assistant is line 16, final first-call chunk
line 23: 2 plain input, 71,966 cache-write, 7,363 cache-read tokens. Seven unique
model message IDs. Its clean library sections total 83,378 bytes, not today's
84,671: the recorded SEO, prohibitions and fidelity guides differ from current
files. This is historical evidence, not a current-render measurement.

### C1. What the cache evidence supports

T2 proves reuse across separate launches of the same starting text, including
library content. T3's zero cache read and T4's 7,782-token read do not prove
library sharing for different prompts. Those aggregate counters cannot locate
which text was cached. No inspected transcript supports a blanket claim that
all workers read all shared libraries from cache.

The prefix explanation is an inference from those observations and the text
layout. `buildContext` prepends variable handoff JSON before the shared
principles/kit/libraries. `buildSlotRender` also leaves a variable
`Handoff path: <argument>` before that inserted build. Equal library suffixes
therefore do not imply equal startup prefixes across different batches.

Even moving just the handoff section is insufficient as a cache design:
the wrapper argument still precedes it, and every page's fingerprint hashes
the entire variable build. A changing fingerprint can break an otherwise
shared prefix after the first page. A cache-focused alternative must examine
all three surfaces and retain a valid delivery proof. It needs a controlled
warm-cache measurement, not the claim that 84 KB is cold on every call.
Evidence: `buildSlotRender`, worker wrapper text,
`context-pages.ts:paginate,fingerprintLine`, T1–T4.

### C2. Token-saving limit

Logs measure whole request usage, including host/system/tool context. They do
not assign tokens to Library sections. There is no candidate run here, so
baseline minus candidate token usage and dollar saving remain unmeasured.
Do not translate bytes/4 into a measured Claude token saving. A leaf should
record its exact changed prompt, full usage triplet, distinct message count,
cache state, model and elapsed time. Use the same seeded work and inspect the
outputs. The chart's N1 requires named paid calls approved by the operator;
B made none. A compatible local tokenizer could give a text-token delta,
but would not measure billed cache behavior. I did not find or run one.

## F6. Readers, checks and stale evidence

### V1. Production consumers

- `inject-context.ts:run,emit` prints `buildContext` / `buildSlotRender`.
- `batch-size-fit.ts:fitSlot` consumes the rendered size. `batch-lane.ts`
  fit/create/repair paths use it. A changed list changes fit/partition results.
- `hooks/validation/validate-handoff-schema.ts:validateHandoffSchema` builds
  the same text for admission and refuses missing files or over-budget text.
- `skills/_shared/scripts/replay-injection.sh` separately reconstructs the
  expected section list. Its embedded Bun program repeats the exact
  batch.libraries branch. Leaving it unchanged makes a real replay disagree.
  It also retains old default-route assumptions. This chart should not expand
  into fixing all routing behavior. Share the library decision where needed.
- `skills/_shared/scripts/check-batch-reads.ts:validateBatchReads,checkItems`
  validates required per-mode item keys and paths. It does not inspect the
  library list or establish that a printed library was used.
- `hooks/validation/validate-handoff-schema.ts:validateHandoffEnvelope` rejects
  `handoff.libraries` field with `handoff-libraries-removed`. A handoff-level
  library override would revive a contract already intentionally removed.
- `hooks/infrastructure/skill-registry.ts:getSkillContextLoadingContract`
  exposes required/always/full/target library declarations, with no batch
  libraries. Repository-wide TypeScript search found no caller outside this
  file. It is not current enforcement of batch-parent agreement.

### V2. Library contract checks

`hooks/tests/scan-context-loading.ts:validateConditional` checks inventory
membership, files, target-token validity, target coverage, inventory orphans
and legacy default_load. `main --check` compares generated
`hooks/tests/context-loading-coverage.md`. It does not inspect `batch` at all.
It skips conditional checks entirely when required library inventory is empty.
That explains why design-compose's sparse target map passes.

I ran only this existing free script with `--check`: PASS, 100 skills.
It writes no file in check mode. Existing coverage already matches.
If parent maps change, this coverage file needs regeneration. It does not
need changing just because batch.libraries is removed.

`workflow/scripts/contracts-verify.ts` checks that a nonempty
libraries.required inventory has conditional mode. It does not compare batch
and parent library sets. `schemas/skill.schema.yaml:context_loading` describes
always + selected targets. I found no batch property in that schema.
Do not claim the schema currently enforces batch library completeness.

Authoring surfaces read: `guides/creating-skills.md:Libraries (On-Demand)`,
`skills/AREA.md:Non-obvious patterns`,
`workflow/orchestrator/parallel.md:Onboarding Checklist`, and the existing
`skills/_template/SKILL.md` library example. They teach parent target binding
and context injection. None inspected defines a second unit-library schema.
A deletion should leave these teaching the one surviving contract.

### V3. Tests that consume live builds or pin section sets

All test paths in this paragraph are under `.claude/hooks/tests/`.
`inject-context.test.ts` pins exact non-batch dev default libraries, ordered
sections, writer-brief presence, unit/repair selection, docs after libraries,
missing files and invalid kinds. Its batch test currently uses write-batch,
whose library set would not change. It does not prove selective test-check
loading or preservation of assembly's fidelity instructions.

`context-paging-walk.test.ts` renders routes/blueprints/extensions and batch
fixtures. Its source-file line walk reads `batch.libraries` explicitly in
addition to every parent map. Delete that obsolete input if the key goes.
Its WORKERS array actually has nine entries, omitting write-satellite and
test-rendered-satellite, despite a comment saying ten. This is bounded static
coverage, not a proof over all eleven live kinds or every repair union.

Other direct build consumers found by repository search:
`context-page-cli.test.ts`, `slot-render-fit.test.ts`, `handoff-fit.test.ts`,
`batch-size-fit.test.ts`, `log-facts-contract.test.ts`,
`website-writer-context.test.ts`, `landing-writer-context.test.ts`,
`research-voc-context.test.ts`, `rule-pipeline-order.test.ts`,
`gate-route-binding.test.ts`, plus the skill-local
`design-satellite-homepage/test/site-package-rules-context.test.ts` and
`write-satellite-content/test/{display-copy-rule-context,chrome-label-context,
cross-site-copy-rule}.test.ts`.
I located their references but did not read every assertion. Their mere
presence is not evidence that a particular new subset is safe.

`batch-size-fit.test.ts` has a synthetic worker whose fat library lives only
in batch.libraries. A new shared target policy must migrate that fixture to a
real parent target declaration or its overflow premise disappears.
`slot-render.test.ts`, `step-commit.test.ts` and `batch-scripts.test.ts` construct
synthetic batch frontmatter with empty library arrays. Those are migration
surfaces if a parser/check starts rejecting the removed key. Empty-list
removal alone need not change their rendered bytes.

`context-delivery.test.ts` and `context-delivery-recordings.test.ts` consume
historic page fingerprints and validate internally complete delivery.
They do not compare a recorded hash with today's newly rendered hash.
A library change produces new live hashes but does not inherently invalidate
a historic delivery recording's own integrity. Likewise
`context-pages.test.ts` tests pagination, not semantic library need.
Changing section order would turn the first-Handoff assertion red even if
all content still arrived. The operator must decide a change to that blocking
contract, under signposts' check-retirement rule.

`workflow/scripts/run-internal-gate-function-proof.ts` refers to the context
builder in its source setup. Artifact verifiers mentioning Library sections
in dev-build-astro include verify-astro-architecture.js,
verify-mockup-fidelity.js and verify-composition-coverage.js. Their purpose is
output validation, not choosing the input library list. I located references,
but did not audit every output check for overlap with prohibitions.
`package.json` routes relevant tests through hooks:selftest and
hooks:verify-libraries, with contracts:verify and other fixture lanes separate.
I ran no lane or whole verification command.

### V4. Actual recordings containing affected batch inputs

Search method: first JSONL message under committed
`.claude/hooks/tests/fixtures/` and `.claude/workflow/scripts/recordings/`,
checking the invoked skill's base directory or batch title. This avoids parent
transcripts that merely mention a batch skill. These are evidence consumers,
not all exact-byte blockers. I did not parse every later message in all logs.

If assembly loses/adds any library, these old model runs no longer prove its
new starting text:

- `hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl`.
- `hooks/tests/fixtures/composition-spine/recordings/stage-10/transcript-child.jsonl`.

If extraction gains SEO, or its parent map is otherwise changed, affected
recorded worker prompts are:

- `hooks/tests/fixtures/writer-proof/recordings/extract/transcript-child.jsonl`.
- `hooks/tests/fixtures/unit-outcome/extraction-review/agent-a46c80f42913fd39a.jsonl`.
- `hooks/tests/fixtures/client-voice-spine/website/rewrite/03-extract-1/transcript-child.jsonl`.
- Same root, `06-extract-rewrite-1/transcript-child.jsonl`.
- `hooks/tests/fixtures/composition-spine/recordings/stage-6/transcript-child.jsonl`.
- `hooks/tests/fixtures/context-delivery/recordings/batch-slot/transcript.jsonl`.
- Same root, `combined/child-ab543ea9c4d26e805.jsonl` and
  `combined/child-ab8db315a1812517c.jsonl`.

Other catalogued batch prompts currently unchanged by a pure parent-policy
switch: design-compose 3, design-variant 8, write-batch 11,
write-satellite 2, rendered-satellite 2. No invoked arch-template,
test-check, test-schema or test-meta-tag batch prompt was found in those two
roots by this first-message method. This is not proof none exists elsewhere.

Composition replay tests check recorded outputs/model pins. Their recording
README documents stages 6 and 10 and the stage-specific paid capture commands.
`writer-proof.test.ts`, `schema-spine.test.ts`, `client-voice-spine.test.ts`
and `composition-spine.test.ts` consume those model outputs. A green replay
checks old outputs, not behavior under the new prompt. Inspected replay code
records source revisions or checks model pins, but I found no automatic
whole-prompt freshness comparison in these suites.

If library selection is byte-identical for a recording's work, it need not be
recaptured merely because code is consolidated. If the prompt changes and the
leaf claims current worker-quality evidence from it, a fresh paid recording
is required. Do not edit transcript text or expected outputs to manufacture
that evidence. Retain historical host-delivery samples where they test the
transport rather than current task quality. Separate these two claims.
Evidence: first-message scan above; composition recordings README;
`context-delivery-recordings.test.ts`; named replay suites.

## F7. Material forks

### M1. Source of library policy

O1. Reuse the parent's selected-subroutine map, preserving always/full/no-map
semantics, and remove batch.libraries. Recommended after repairing known
contract differences. This deletes drift between batch and non-batch policy.
A wrong parent declaration would then affect both paths, so declaration review
and behavior evidence matter.

O2. Add per-unit/per-repair library maps to each batch. This makes finer lists
possible but creates another policy source and another drift path. I reject
it because batch.units/repairs already resolve work into parent subroutines.

O3. Change only test-check's loader/list. Small immediate patch, but a flat
empty list breaks category-rules and a bespoke branch leaves the duplicate
policy problem elsewhere. Good only if the operator explicitly wants a
narrow isolated saving and accepts that retained drift.

### M2. What counts as required

O4. Preserve the proven current batch guidance when consolidating, move its
ownership into parent targets, then remove only well-supported waste.
Recommended. This may broaden non-batch assembly guidance and keep most of
assembly's current bytes. It needs a deliberate parent contract decision.

O5. Treat today's parent declarations as fully correct and switch directly.
Smaller assembly prompts, larger extraction prompts, and an explicit fidelity
instruction whose library disappears. I reject this without further evidence.

O6. Add render-time predicates for scope/category/fidelity now. Larger saving,
but requires reliable transported inputs, union semantics, repair treatment
and authoring rules. Type alone does not provide that information. Defer
unless the operator wants that extra work. Never infer missing category from
arbitrary string/file names.

### M3. Cache work and evidence budget

O7. Keep section layout and pagination unchanged, measure selective loading
only. Recommended scope. Existing delivery proof remains valid.

O8. Reorder static context before variable handoff/wrapper and redesign the
fingerprint placement if necessary, then measure cold/warm launches.
Potentially saves more billed input across many workers without removing
instructions, but is a separate delivery/caching contract change. It touches
prior paging decisions and section-order assertions. No measured savings yet.

O9. Perform only free rendering and historic replay. Sufficient for library
set/fit correctness, insufficient to claim a newly deprived worker still
performs correctly or to report billed token savings. Paid evidence is a
separate grant, after exact changed workers and seeded tasks are known.

## F8. Practitioner questions

Q1. Is the intended win deleting duplicate policy, cutting paid tokens, or
reducing first-call latency? These have different proofs and may favor O1 vs O8.

Q2. Will the operator preserve fidelity/prohibitions as parent-target guidance,
or explicitly retire some rules after the existing output checks earn that
claim? Which valid output variation must each surviving blocker accept?

Q3. Does extraction actually need the parent's SEO guide? Its present batch
success proves no need to add it blindly, not safe removal across every parent
extraction route and project scope.

Q4. Should category-rule specialization be included? If yes, where is category
bound before rendering, and is it authoritative for a mixed batch?

Q5. Must repaired pages retain unit-type context, or should the repair be
self-contained? Current selection intentionally unions both. Do not silently
change that while shrinking libraries.

Q6. Which exact changed worker run gets paid proof, within the remaining N1
session budget, and what token/cost/cache result would make the change not
worth pursuing? B cannot approve a call on the operator's behalf.

## F9. Lifetime pitfalls and proof

R1. Absence from a parent list is not proof of irrelevance. W5's worker directly
requires a library absent from its parent target. Require an artifact-oriented
argument for each omitted library, not equality to today's parent alone.

R2. A leaf cannot universally prove a language model never needed a library.
It can establish the job contract excludes that guidance, show which remaining
spec/kit/output check covers each relevant obligation, and run a bounded
representative task without the library. For universal/quality checks, use
those actual checks against seeded deliverables and quality criteria, including
a real defect and a valid variation. Judge resulting findings independently.
A free test that asserts a library heading disappeared proves selection only.
An old recorded success proves behavior under the old prompt only.

R3. Preserve fidelity_source cases in assembly proof, schema_facts and SCHEMA
repairs, repair-only vs typed-repair selection, duplicate/mixed unit types,
create/review modes and union deduplication. Check missing-file and fit failure
still surface. Use existing functions/fixtures where possible. Do not add a
format checker for prose claims of necessity.

R4. Delete the duplicate policy, rather than add a batch-parent equality guard.
One target resolver used by both delivery modes and replay removes that drift
class. Existing inventory/target coverage catches missing files/undeclared
bindings where it applies. Empty library sets must remain valid. No invariant
should demand every worker has a library or every parent has conditional mode.
The no-libraries worker is a required valid variation.

R5. Mixed batches can eliminate savings. Size accounting must resolve the
whole work.items union, including both unit and repair mappings, not multiply
one page's delta by page count. Library files are deduplicated per worker now.

R6. Current byte counts will age. Library edits, worker wrappers, handoff
argument form and page hashes change input sizes. Store evidence with revision,
handoff and worker identity. Record bytes, tokens, cache usage and calls
separately. Do not turn a snapshot size into a permanent exact-size blocker.

R7. A changed starting prompt does not force every historical replay red.
The danger is false confidence from a green historical suite. Conversely,
re-recording all eleven worker kinds would spend money where prompt bytes
never changed. Review each changed input and proof purpose, as V4 describes.

R8. New blockers and removed blockers belong to the operator. Under
`forks/signposts.md:Taken`, every touched blocking rule must name the outcome
it prevents and a valid variation it accepts. Existing target coverage
prevents a declared subroutine losing its library assignment, while accepting
an explicit empty assignment. The fit guard prevents host truncation, while
accepting a long build that still paginates. The first-Handoff assertion is
an order contract, not evidence of task quality. Do not silently add/delete
these blockers to make the leaf pass.

## F10. Locks and proposed split

The chart's signposts bind this work to this repo, failure-class removal
before runtime before tokens, no live-network migration, and operator-owned
check retirement. No akrogon change is needed by the proposed selector.
I read signposts Taken/Needs, not the original agent-latitude fork they cite.

Prior chart locks read from each CHART.md's Forks taken:

- `fork-context-size`: ten-page injection, explicit routes, fit/refusal and
  live fingerprint delivery proof. It also made prohibitions a writer library.
  O1 with preserved guidance changes none of these. O5's prohibition omission
  and O8's delivery/order changes would require explicit reconsideration.
- `skill-fork-lifecycle`: committed thin slots and per-worker completion.
  This chart has no reason to alter that lifecycle or pool.
- `stray-rule-loading`: load only registered rules. Do not replace explicit
  target declarations with folder globbing or inference from arbitrary files.
- `hook-budget`: hooks do not execute gates and admission processes appended
  transcript bytes. No extra transcript scan, model call, gate execution or
  necessity judge belongs in hooks for this change.

Proposed independently checkable outcomes:

A1. One library policy source, same required guidance for the real jobs, and
selected test-check subsets. One cohesive implementation leaf should own
parent declaration reconciliation, `buildContext`, batch-list deletion,
replay library resolution, affected synthetic fixtures, and any changed
inventory coverage. A separate declaration leaf would leave an intermediate
behavior change or an knowingly incomplete selector. Do not split by file.

A2. Current-prompt behavior and token evidence. Depends on A1's final input.
It can be a dependent bounded proof outcome with named paid calls, not an
open-ended recorder rewrite. Free renders and existing output gates first,
then the operator's approved paid cases. Check paid grant against other
charts' N1 use. No paid work for unchanged kinds.

A3. More precise category/scope/fidelity predicates and cache-prefix delivery
are separate optional outcomes. They can be checked independently of O1's
basic target union, but should not be silently added to this leaf. Cache
reordering does not require a library omission, while category/scope loading
needs its input contract settled before its selector.

## F11. Is the working statement right?

Yes, with a correction: choose from all selected parent subroutines, including
repair subroutines and the parent's always guidance. Unit type alone is too
narrow. Conditional scope/category evidence is a different choice.

The simplest useful change is removing the batch-only library source and the
branch that bypasses the existing parent map. This deletes eleven potential
second policies, the duplicated replay rule and the obsolete source-walk
reference. It does not require eleven new per-unit registries or a new
batch-parent agreement checker. Keep library file existence/target coverage,
fit, page delivery integrity and artifact checks because they catch different
failures. Consolidation needs no deletion of those guards.

If the parent declarations are left as they stand and no fidelity/prohibition
proof is funded, do not promise a large assembly saving. For the byte saving
alone, a framework-wide predicate system and broad re-record are not worth
it. The narrowly evidenced test-check removal plus one-source consolidation
is worth considering because it removes recurring declaration drift as well
as avoidable input. O8 may be a larger runtime/cost win, but it is unmeasured
and would change the delivery contract. Do not sell it as already proven.

## F12. Work performed and limits

Brief named HEAD `1a3c6108f2`. The checkout was at
`a791482f0230999cb8e8fc7bb5c58f66a4a96173` when checked during this map.
Read-only `git diff --name-only 1a3c6108f2..HEAD` showed none of the live
builder/worker/parent library sources above changed, except the generated
context-loading coverage file. There are unrelated dirty and untracked files.
I did not alter or revert them.

I read intake, signposts Taken/Needs and the four named prior CHART lock
sections. I searched the requested LESSONS terms. Relevant observations were
stale authoring guidance recreating defects (2026-09-18), verbatim doc
assertions blocking changes (2026-09-12), shared Bun test-process cache order
(2026-09-26), long-line refusal masking total context size (2026-10-05), and
recorded-output coverage being bounded by the recorded branch (2026-10-08).
These informed the risks above. I did not promote lessons to new rules.

Executed one existing free check:
`bun .claude/hooks/tests/scan-context-loading.ts --check` passed.
Rendered an existing schema-spine worker handoff with the existing script,
without writing in the checkout. Repeated that rendering from a new
`/tmp/batch-library-map-B-*` directory to check the same 84,671 section bytes;
that empty temporary directory was removed by the command's EXIT trap.
Inline inventory/transcript measurements created no helper files.
No whole verify lane, model call, network call, git write, akrogon mutation,
subagent or other-agent consultation occurred. Only this return file was
written in the repository. No implementation was attempted.

## Appendix: complete parent context_loading declarations

These are inspected current declarations, not proposed edits. Each source is
`.claude/skills/<parent>/SKILL.md`, frontmatter `context_loading`. Shared
parents appear once. Absence is stated explicitly.

### arch-create-wireframe

```yaml
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/section-patterns.md
        - libraries/national-section-patterns.md
        - libraries/ecommerce-section-patterns.md
    subroutines:
      definition/section-skeleton:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      extraction/ia-deliverable:
        libraries: []
      finalize/section-traceability:
        libraries: []
      finalize/wireframe-merge:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      patterns/section-referencing:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      prep/compute-template-batches:
        libraries: []
      research/page-section-intelligence:
        libraries: []
      targeted/apply-change:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
```

### design-create-compositions

```yaml
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    subroutines:
      targeted/missing-slots:
        libraries: []
```

### design-create-mockup

```yaml
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: []
    subroutines:
      build/page-builder:
        libraries: []
      build/variant-builder:
        libraries: []
      finalize/page-assembler:
        libraries: []
      finalize/variant-assembler:
        libraries: []
      phases/whole-skill-mockup-refine:
        libraries: []
      phases/whole-skill-page-mockups:
        libraries: []
      prep/page-planner:
        libraries: []
      prep/variant-planner:
        libraries: []
      targeted/apply-change:
        libraries: []
      validation/visual-validation:
        libraries: []
```

### dev-build-astro

```yaml
context_loading:
  mode: conditional
  always:
    libraries:
      - libraries/astro-syntax-quickref.md
  targets:
    full:
      libraries:
        - libraries/content-collections-guide.md
        - libraries/content-separation-patterns.md
        - libraries/csp-security-guide.md
        - libraries/islands-patterns.md
        - libraries/middleware-auth-patterns.md
        - libraries/mockup-to-components-guide.md
        - libraries/performance-checklist.md
        - libraries/seo-structured-data.md
        - libraries/schema-graph-rendering.md
        - libraries/tailwind-integration.md
        - libraries/testing-setup.md
        - libraries/view-transitions-guide.md
    subroutines:
      analytics/apply-config: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      analytics/consent-lifecycle:
        libraries: []
      analytics/ga4-direct: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      analytics/gtm: { libraries: [libraries/csp-security-guide.md, libraries/view-transitions-guide.md] }
      finalize/completion-check:
        libraries: []
      finalize/coverage: { libraries: [libraries/content-separation-patterns.md] }
      finalize/forms-declaration: { libraries: [] }
      finalize/page-assembly-finalize: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      phases/build-mockup: { libraries: [libraries/view-transitions-guide.md] }
      phases/build-verify: { libraries: [libraries/performance-checklist.md] }
      phases/component-build: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md, libraries/prohibitions.md] }
      phases/component-library-analysis: { libraries: [libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md] }
      phases/content-collections: { libraries: [libraries/content-collections-guide.md] }
      phases/content-extraction: { libraries: [libraries/content-separation-patterns.md, libraries/seo-structured-data.md] }
      phases/environment-check: { libraries: [libraries/tailwind-integration.md] }
      phases/content-rendering-helpers: { libraries: [libraries/content-separation-patterns.md, libraries/tailwind-integration.md] }
      phases/fidelity-gate: { libraries: [libraries/content-separation-patterns.md, libraries/mockup-to-components-guide.md] }
      phases/font-setup: { libraries: [libraries/csp-security-guide.md, libraries/performance-checklist.md, libraries/tailwind-integration.md] }
      phases/image-prop-wiring: { libraries: [libraries/content-separation-patterns.md, libraries/performance-checklist.md] }
      phases/islands: { libraries: [libraries/islands-patterns.md] }
      phases/layouts: { libraries: [libraries/content-separation-patterns.md, libraries/mockup-to-components-guide.md, libraries/typed-nav-rendering.md] }
      phases/media-asset-integration: { libraries: [libraries/content-separation-patterns.md, libraries/performance-checklist.md] }
      phases/mockup-analysis: { libraries: [libraries/mockup-to-components-guide.md] }
      phases/page-assembly: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      phases/plugin-dependency-setup: { libraries: [libraries/tailwind-integration.md] }
      phases/post-build-gate: { libraries: [libraries/content-separation-patterns.md, libraries/csp-security-guide.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/performance-checklist.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      phases/pre-page-gate:
        libraries: []
      phases/setup:
        libraries: []
      phases/site-media-map:
        libraries: []
      phases/site-media-publish:
        libraries: []
      phases/tailwind-setup: { libraries: [libraries/tailwind-integration.md, libraries/motion-mount-guide.md] }
      phases/team-data-integration: { libraries: [libraries/content-separation-patterns.md] }
      phases/version-migration:
        libraries: [libraries/csp-security-guide.md, libraries/content-collections-guide.md]
      phases/whole-skill-default: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/csp-security-guide.md, libraries/islands-patterns.md, libraries/middleware-auth-patterns.md, libraries/mockup-to-components-guide.md, libraries/performance-checklist.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md, libraries/tailwind-integration.md, libraries/testing-setup.md, libraries/view-transitions-guide.md] }
      prep/compute-batch-assignments:
        libraries: []
      prep/compute-content-batch-assignments:
        libraries: []
      prep/forms-provision:
        libraries: []
      prep/offer-reservation:
        libraries: []
      prep/shared-data-prepass:
        libraries: []
      targeted/apply-change: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md] }
      targeted/apply-site-annotations: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/seo-structured-data.md] }
      targeted/failing-checks: { libraries: [libraries/content-collections-guide.md, libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/seo-structured-data.md, libraries/schema-graph-rendering.md] }
      targeted/missing-fields: { libraries: [libraries/content-separation-patterns.md] }
      targeted/rendered-review: { libraries: [libraries/content-separation-patterns.md, libraries/islands-patterns.md, libraries/mockup-to-components-guide.md, libraries/tailwind-integration.md] }
```

### test-audit-deliverable

```yaml
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/rules/architecture.md
        - libraries/rules/design.md
        - libraries/rules/development.md
        - libraries/rules/meta.md
        - libraries/rules/testing.md
        - libraries/rules/writing.md
    subroutines:
      checks/category-rules:
        libraries:
          - libraries/rules/architecture.md
          - libraries/rules/design.md
          - libraries/rules/development.md
          - libraries/rules/meta.md
          - libraries/rules/testing.md
          - libraries/rules/writing.md
      checks/quality-criteria:
        libraries: []
      checks/universal:
        libraries: []
      finalize/check-merge:
        libraries: []
      prep/compute-check-batches:
        libraries: []
      reporting/qa-report:
        libraries: []
```

### test-audit-technical-seo

```yaml
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/severity-classification.md
        - libraries/crawling-indexation-guide.md
        - libraries/international-seo-guide.md
        - libraries/mobile-indexing-guide.md
        - libraries/on-page-elements-guide.md
        - libraries/schema-structured-data-guide.md
        - libraries/security-technical-guide.md
        - libraries/site-architecture-guide.md
    subroutines:
      finalize/audit-merge:
        libraries:
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-crawl:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-planning:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-setup:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      planning/content-cluster-mapping:
        libraries:
          - libraries/site-architecture-guide.md
      planning/ecommerce-meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/ecommerce-schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      planning/meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/national-meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/national-schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      planning/schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      prep/compute-audit-batches:
        libraries: []
      prep/redirect-inventory:
        libraries: []
      validation/content-cluster-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/site-architecture-guide.md
      validation/crawling-analysis:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
      validation/ecommerce-seo-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
      validation/security-audit:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/security-technical-guide.md
      validation/spider-findings-ingest:
        libraries: []
      validation/spider-findings-triage:
        libraries:
          - libraries/severity-classification.md
          - libraries/international-seo-guide.md
```

### write-content

```yaml
context_loading:
  mode: conditional
  always: { libraries: [libraries/writer-brief.md] }
  targets:
    full: { libraries: [] }
    subroutines:
      finalize/sync-manifest: { libraries: [] }
      prep/extract-unit-specs: { libraries: [] }
      prep/init-manifest: { libraries: [] }
      targeted/apply-change: { libraries: [] }
      targeted/missing-sections: { libraries: [] }
      targeted/rendered-review: { libraries: [] }
      targeted/violations: { libraries: [] }
      units/buying-guide: { libraries: [] }
      units/case-study-page: { libraries: [] }
      units/category-page: { libraries: [] }
      units/commerce-functional: { libraries: [] }
      units/comparison-page: { libraries: [] }
      units/core-about: { libraries: [] }
      units/core-contact: { libraries: [] }
      units/core-homepage: { libraries: [] }
      units/core-pricing: { libraries: [] }
      units/custom-page: { libraries: [] }
      units/industry-page: { libraries: [] }
      units/legal-page: { libraries: [] }
      units/location-page: { libraries: [] }
      units/product-page: { libraries: [] }
      units/resource-page: { libraries: [] }
      units/service-page: { libraries: [] }
      units/solution-page: { libraries: [] }
```

### write-satellite-content

Absent.

### test-audit-design-impeccable

```yaml
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/impeccable-design-contract/INDEX.md
  targets:
    full:
      libraries: []
    subroutines:
      phases/whole-skill-default:
        libraries: []
      phases/rendered-variant-review:
        libraries: []
      phases/composition-slot-audit:
        libraries: []
      phases/rendered-satellite-review:
        libraries: []
      phases/rendered-satellite-variety:
        libraries: []
```
