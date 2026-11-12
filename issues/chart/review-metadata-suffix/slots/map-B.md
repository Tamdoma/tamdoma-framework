# Slot B territory map: review-metadata-suffix

Independent position, 2026-11-11. No other slot's map read.

## F1. What is proved

The reported mismatch exists. It does not establish that freezing the suffix
is the right behavior. My recommendation is O3 below: remove the suffix
freeze promise, keep the delimiter rule, and state that the structural check
proves only its named invariants. Do not add a suffix hash.

Evidence: `.claude/skills/write-review-copy/scripts/check-review-edit.ts`,
`websitePage`, `comparePage`, `compareLane`; website lane, Process 3;
recorded stale notes in F4.

The brief names HEAD `46f03ccc3a`. The shared checkout reported
`c4c0a819c9` when inspected. This map describes the files actually read.
Other work was already present in git status. I made no git writes.

Free local probe: imported the real `recordLane` and `compareLane`, wrote
one Markdown page outside the checkout, recorded it, changed one thing,
and compared it against that record. Original page:

```markdown
---
title: A
---
<!-- section: hero -->
# A
Body.
<!-- approved: A, S, 2026-11-11 -->one<!-- /approved -->
<!-- approved: A, S, 2026-11-11 -->two<!-- /approved -->
<!-- METADATA -->
## Handoff Notes
Completed: old
```

Actual results, one edit at a time:

| Edit | `compareLane` result |
|---|---|
| `Completed: old` -> `Completed: new` | `[]` |
| `# A` -> `# Changed` | `[]` |
| Replace `Body.` | `[]` |
| Move the delimiter before `Body.` | `[]` |
| Move Handoff Notes and its value above the delimiter | `[]` |
| Exchange the two approved spans | One `approved_text_changed` finding |
| Remove the delimiter | `[{"kind":"metadata_delimiter","page":"page.md","detail":"count=0 expected=1"}]` |

Thus approved-span order IS compared. Heading lines, free text between
markers, marker positions relative to prose, delimiter position and suffix
placement are not compared. Section start IDs and approved spans are
collected across the whole file, including any part after the delimiter.
Source: same script, `websitePage` and `comparePage`.

The probe ran successfully under
`/tmp/review-metadata-B-_qu9klyd`, then the entire directory was deleted.
The following is the essential reproducible operation, using that page
as `original` and an outside-checkout temporary directory as `target`:

```ts
import { writeFileSync } from 'node:fs';
import { recordLane, compareLane } from
  '/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/scripts/check-review-edit.ts';
writeFileSync(target + '/page.md', original);
const before = recordLane('website', target);
writeFileSync(target + '/page.md', original.replace('Completed: old', 'Completed: new'));
console.log(compareLane(before, recordLane('website', target))); // []
```

Separately ran, from `/tmp`:
`bun test /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/review-copy-edit.test.ts`.
Result: 12 pass, 0 fail, 52 assertions. That file creates and removes its
own temporary trees. No whole verify lane, paid call or network call ran.

## F2. What the suffix actually contains

The canonical website suffix is writer-internal Handoff Notes, with
Completed, Decisions and Open. The page writer produces it.

Sources:
- `write-content/libraries/writer-brief.md`, Structural outputs: delimiter
  before Handoff Notes. It defines no suffix SEO mapping or SEO fields.
- `write-content/kit/contracts.md`, Unit Artifact Contract / Required
  Sections: delimiter, then Handoff Notes with Completed, Decisions, Open.
  Everything after the delimiter must stay out of rendered pages.
- `write-content/kit/templates.md`, Metadata Delimiter (All Scopes):
  delimiter then Handoff Notes.
- `write-content/subroutines/units/core-homepage.md`, Step 5b: calls the
  suffix Handoff Notes and says downstream consumers strip it. Searches
  found the same instruction in the other website unit subroutines.

There is NO requirement in those sections to put a meta mapping, SEO title
or SEO description after the delimiter. `contracts.md`, Required Unit Spec
Fields / Common fields, instead carries `inputs.seo` from the separate
meta mapping. Unit subroutine input lists likewise receive SEO values from
that spec. The core-homepage input section calls these `inputs.seo.title`
and `inputs.seo.description`, not suffix output fields.

The meta mapping is an earlier seo-planning deliverable, outside the pages
dir. For example, local-business-website blueprint input bindings point to
`deliverables/testing/seo-planning/[project]/meta-mapping.md`.
`dev-build-astro/subroutines/prep/shared-data-prepass.md`, Step 4, reads its
Page URL, Title Tag and Meta Description table into a route-keyed lookup.
It is not the writer page's suffix.

Additional material can occur inside notes without becoming a fixed field.
The ecommerce recordings include schema suggestions, Offer prices,
Breadcrumb suggestions, optional AggregateRating conditions, CTA decisions,
and missing-record questions under Decisions/Open. Example:
`fixtures/client-voice-spine/ecommerce/equivalent-fact/review/after/product-pages/pantry-pack.md`,
Handoff Notes. These are advisory notes, not a schema with separate fields.

The generic convention also permits SEO Principles Applied and Writing
Notes after a delimiter. That does not make them required website fields.
Source: `_shared/subroutines/conventions/deliverable-metadata-boundary.md`,
Producer Contract. Its constants list SEO Principles, Handoff Notes and
Writing Notes as fallback heading patterns.

## F3. Consumers and hashes after review

Paths in this section are under `.claude/skills/` unless stated otherwise.
A search of skill TypeScript/JavaScript for METADATA and
metadata-boundary, excluding vendored renderer bundles, found the following
relevant website consumers. None parses suffix values into published copy.

| Reader and phase | What it does with a changed suffix |
|---|---|
| `write-review-copy/scripts/check-review-edit.ts`, `websitePage` / review exit | Counts exact delimiter lines. Ignores notes except any matching approved spans or section markers. |
| `test-verify/scripts/check-writing-pages.ts`, `manifestFindings`, `structureIssues`, `sectionBody` / content-writing-verify | Checks required frontmatter, spec marker membership/order, nonblank sections, hero H1, missing delimiter and delimiter before the last marker. No earlier suffix reference. |
| `test-verify/scripts/proper-noun-core.ts`, `extractCandidatesFromMarkdown`, `validateProperNounSources`; `render-ready-core.ts`, `validateRenderReadyFields` / same verify | Both use `extractMarkdownBody` to cut the suffix before checking names or authoring labels. They do not validate note values. |
| `design-create-compositions/scripts/check-candidate-bindings.js`, `truncateAtMetadataBoundary` / composition check | Drops the delimiter line and everything after it. Falls back to canonical metadata headings if absent. |
| `design-create-compositions/scripts/lib/candidate-binding.js`, `cleanSourceMarkdown`, `buildInventory` / copy-to-design inventory | Cuts at the delimiter, then removes frontmatter and comments. Suffix values produce no inventory units. |
| `_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts`, `extractBodyLines` / mockup coverage | Stops at the delimiter. Does not compare notes. |
| `dev-build-astro/scripts/extract-template-family.ts`, `discoverPages`, `truncateAtMetadataBoundary`, `extractPage` / build extraction | Truncates before parsing sections. Gets `meta.title` and `meta.description` from the separate meta lookup. |
| `dev-build-astro/subroutines/phases/content-extraction.md`, Step 3 / agent extraction, CUSTOM and legacy paths | Same truncation contract before section parsing. Does not tell the worker to render notes. |
| `dev-build-astro/scripts/check-extracted-entries.js`, `truncateAtMetadataBoundary` / extracted-data check | Uses truncated writer copy for comparisons. Does not compare the suffix with an earlier version. |
| `dev-build-astro/scripts/verify-metadata-boundary.js`, `main` / build verification | Searches generated `src/data` TS/JSON for fallback-heading words. Detects some metadata leakage, not changed notes. |
| `test-verify/scripts/meta-plan-summary.js`, `main` / rendered meta verification | Parses the separate mapping through `parseMetaMapping`, and rendered HTML through `renderedSlice`. Never reads page suffix notes. |
| `test-verify/subroutines/verify/meta-content-coverage.md`, Cross-reference / development-render-verify | Compares rendered title and description with the current separate mapping. Checks presence, uniqueness, applicable caps and H1s. No pre-review suffix reference. |

The last meta step can catch a rendered meta value that differs from the
current SEO plan. It cannot catch a changed note, or a false claim shared
by the current plan and rendered meta. Its title/description caps are
render-layer rules, not a reinstatement of the retired writing-layer cap.

Other boundary readers found:
- `_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`,
  `extractMarkdownBody`, cuts the suffix. Its extraction helper remains live
  through the proper-noun and render-ready checks above. Humanizer style
  checks themselves were removed from the website writing lane by the
  earlier copy-review decisions.
- `dev-build-emdash/scripts/lib/offer-content.ts`,
  `checkMetadataBoundary`, rejects delimiter/fallback headings inside
  imported offer content. `build-seed.ts` and `add-offer.ts` load the
  boundary constants. This is another leakage guard, not suffix preservation.
- Changelog and satellite-audit scripts also mention the boundary. They
  are not consumers in this website review-to-build route. I did not
  inspect their full independent routes.

The section marker constants have four direct machine readers found:
this review check, template extraction, extracted-entry checking and
candidate-binding checking. Their use is section identification, not
suffix value preservation. Source: each script's constants load and the
functions named above.

There ARE raw-file hashes elsewhere. Saying “nothing hashes the page”
would be wrong:
- `_shared/scripts/unit-outcomes.ts`, `revisionsMatch`, rehashes every
  recorded artifact, including a page if declared. `unfinishedUnits`
  reports old outcomes stale after any file-byte change.
- `.claude/hooks/infrastructure/verification-gates.ts`,
  `unitArtifactPaths`, `hashArtifacts`, `problemRecordContext`, binds gate
  evidence to current artifact bytes. `gateInputs` records input revisions.
- `.claude/hooks/infrastructure/residue-triage.ts`, `gateInputRevision`,
  `runArtifactsCurrent`, `gateRunCurrent`, prevents reuse of stale gate
  receipts after declared files or inputs change.

These records establish “this result belongs to these bytes,” not
“the reviewer may not change these suffix bytes.” A valid body edit also
changes the raw hash. A fresh check can bind the changed file and pass.
`advance-phase.ts`, `coverageMissingUnits` and its main `needsManifest`
branch, use unit-outcome coverage for parallelizable phases. The website
review phase has no parallelizable flag, and writing-verify is its own
repairing gate. Source: local-business-website blueprint phase declarations.
An operator who later retries writer coverage can see stale writer outcomes
from review edits, but that is not a suffix-specific review refusal.

Related freshness checks are different surfaces:
`design-create-mockup/scripts/check-refine-freshness.ts` hashes chosen
variant artifacts/dependencies, and `_shared/libraries/satellite-review-records.ts`
hashes build records, dist and capture manifests for satellite rendered
reviews. Neither is a saved website suffix baseline.

No later *suffix-preservation* check was found in the inspected route.
I did not execute a complete website build or inspect any deployed site.

## F4. Real-run harm and recorded behavior

With today's canonical page shape, changing an ordinary Handoff Notes value
survives the review-edit check and remains in the Markdown file. Writing
verification can pass, composition inventories and extraction discard it,
and the site publishes body copy plus SEO metadata from the separate plan.
The changed note can mislead a later person or agent who reads the whole
writer file. It does not automatically become a public meta description.
Source: F3 readers and F2 contracts.

If a reviewer changes the boundary or moves internal text into body space,
there is a separate public-content risk: extraction can omit body copy or
include notes. The writing check catches a delimiter before a later section
marker, not every misplaced delimiter. The build leakage checker catches
its fallback heading words, not all arbitrary note content. Neither is a
complete proof against every movement shown in F1.

I compared every website `before.json` case with its before/after page trees
under `fixtures/client-voice-spine/`:

| Recording | Pages | Body changed | Suffix changed |
|---|---:|---:|---:|
| `review/website` | 6 | 6 | 0 |
| `local/recording/review` | 6 | 5 | 0 |
| `ecommerce/good/review` | 4 | 4 | 0 |
| `ecommerce/omit-fact/review` | 4 | 4 | 0 |
| `ecommerce/contradict-fact/review` | 4 | 4 | 0 |
| `ecommerce/equivalent-fact/review` | 4 | 3 | 0 |

These are six recorded cases, 28 page pairs, 26 edited bodies. No suffix
changed. None has actual SEO title/description fields after the delimiter.
They are not 28 independent samples of model behavior.

There IS a concrete stale suffix, not merely a hypothetical one:
`ecommerce/contradict-fact/review/{before,after}/product-pages/pantry-pack.md`.
The review changes the specification and CTA from a case of 12 pouches to
24, adds “USD 96.00 per case of 24 pouches,” and removes the unsupported
four-day/two-person claim. The untouched Decisions note still says:
“The page states the sale unit as a case of 12 pouches”. Open still asks
for pouch-count confirmation. This is a wrong surviving description of
what the page says, even though it is not a public meta description.

There is another stale explanation in
`local/recording/review/after/core-pages/contact.md`: the body H1 changes
from “Contact Hollow Brook Physical Therapy” to the business name, while
Decisions still says it uses the conventional contact title. The location
page also removes the Quillmere Hollow body block but retains notes about
that line. Sources: those recordings' `diff.txt` and after-file Handoff Notes.

Judgment: accidental suffix edits look uncommon under the current explicit
freeze instruction. All six recorded cases obeyed it, including when notes
became stale. This is evidence of obedience, not a measured future failure
rate. There is no recorded harmful suffix mutation establishing a need
for a new blocker. A model may reasonably try to correct stale notes
because SKILL Step 4 says to correct unsupported claims everywhere, but
the lane's blanket freeze currently tells it otherwise.

## F5. What the reviewer is told and what refusal means

All suffix-related directions read:
- SKILL frontmatter description and Purpose: fix concrete defects in place,
  preserve approved text and titles, keep the writer as producer.
- SKILL Step 1: read the whole website writer brief. It is the rule, with
  no second copy. This imports F2's boundary and approved-text rules.
- SKILL Step 2: the lane names the structure to keep.
- SKILL Step 3: record the structure, with no suffix-specific promise there.
- SKILL Step 4: remove/narrow unsupported claims, never edit approved text,
  never edit website frontmatter or meta-mapping titles. This says nothing
  about freezing descriptions or notes and can conflict with a stale-note
  freeze. Hero H1 is separately corrected by the website lane's Step 8.
- Website Input: writer brief whole, manifest sources and business/spec facts.
- Website Process 3: byte-identical frontmatter, ordered start markers,
  single delimiter AND everything the brief places after it, approved spans
  including markers. Process 4 repeats title preservation. Process 7
  explicitly confines purchase-fact coverage to visible copy before metadata.
- SKILL Validation Checklist: approved text and titles byte-identical,
  final structural check exits 0, no unsupported claim remains.
- `kit/quickref.md`, Edit rules: titles and approved text untouched, lane
  structure kept, and the unqualified claim that `check` proves it.
- SKILL Handoff Requirements: carry writer deliverable keys unchanged,
  edits/conflicts in the log, taste remarks in its Handoff Notes. Those are
  log notes, not an instruction to alter the writer page's suffix.

The four website preservation items versus actual comparison:

| Promise | Current comparison | Same rule? |
|---|---|---|
| Frontmatter bytes | Raw regex-matched opening block, `frontmatter_changed` | Yes for the valid LF form it recognizes. |
| Every section start marker in order | Ordered IDs, `section_markers_changed` | Yes for canonical marker forms. Does not compare section-end comments or marker positions within the copy. |
| One delimiter and byte-identical suffix | Current exact-line delimiter count equals 1, `metadata_delimiter` | No suffix or position comparison. Count is a current validity check, not before/after equality. |
| Approved spans including marker bytes | Ordered matched span strings, `approved_text_changed` | Bytes covered for recognized approved forms. Relative order also enforced. |

Source: `check-review-edit.ts`, `websitePage`, `comparePage`.
Malformed marker forms are upstream contract violations, not grounds for
adding defensive parsing here without evidence.

The actual model-facing refusal for deletion in my probe was:
`REVIEW_EDIT_FINDING metadata_delimiter page.md count=0 expected=1`.
For frontmatter, markers and approved text, `differ` prints JSON before
and after values. There is no suffix finding today.

The repair path is the SAME reviewer, SKILL Step 6: fix its own edit,
rerun check, then HALT with finding lines if it still fails. Never restore
from the before record. Step 7 explicitly has no repairs.json or repair
loop. A new finding's meaning therefore matters to the reviewing model,
even if the file is nominally “only a script.”

## F6. Do these rules earn their place?

Suffix byte identity prevents alteration of writer provenance and advisory
notes during a body review. That is a conceivable outcome, but no contract
I read treats these mutable notes as an immutable audit record, and F4
shows preserving them can leave them false. The actual review log already
records before/after/source/reason for edits. Sources: writer Required
Sections, review SKILL Output, F4 recordings.

A valid variation that a suffix freeze would reject is fixing the pantry
note to say 24 after correcting the body. Another is removing a disproved
claim from a legacy suffix meta description while removing it from the
body. The latter is hypothetical here: canonical SEO descriptions live in
another file outside this target. Do not use it as evidence that current
website suffixes publish SEO claims.

Verdict: byte identity for the entire suffix has not earned a new blocker.
The simple fix is to stop promising it. If the operator instead wants
immutable writer provenance, that is a new chosen product rule and must
explicitly accept stale notes and define their status as historical.

The existing `metadata_delimiter` count has a narrower defensible job:
it refuses an absent or duplicate canonical boundary. A second delimiter
inserted into body copy while the original remains can silently truncate
that copy. Requiring exactly one refuses that failure. A valid body edit,
a changed advisory note, and different approved-span placement with its
same relative order still pass. Source: `comparePage`; extraction's first
boundary truncation. A count alone does not prove correct boundary position.

I would keep that count. If the operator considers its overlap with
writing-verify unnecessary, removal is defensible only with the residual
risk stated: writing-verify catches missing and some early boundaries,
extraction has fallback headings, and generated-data leakage checks catch
some notes, but none guarantees against all duplicate/moved boundaries.
Removing the delimiter instruction itself from the writer contract would
break the consumer contract and is much wider than this chart.

If there is no suffix comparison, damaged ordinary notes have no mechanical
truth/preservation guard. The reviewing agent and its log are the relevant
judgment path. Boundary/structure and generated-data leakage checks still
protect parts of the route. Do not claim they protect every note value.

Binding source: signposts Taken and agent-latitude/check-retirement Taken:
operator decides changes to blocking behavior, every touched rule names an
outcome and a valid variation, unearned rules go with their checks and text.

## F7. Fix shapes and lifetime effects

| Code | Shape | What it solves and what it invites |
|---|---|---|
| O1 | Record and compare the entire suffix byte string or hash. | Matches today's lane freeze. Adds a blocker for harmless note corrections and whitespace. Keeps stale notes from F4. Adds record-version and old-baseline problems. Hashes make findings less useful unless they point to the changed content. |
| O2 | Compare selected suffix fields. | Could protect a genuinely machine-owned value, but current suffix has no such field schema. Parsing free-form notes or inventing a schema adds moving parts. It leaves the blanket byte promise false unless that text also changes. Do not mistake separate meta-mapping fields for suffix fields. |
| O3 | Narrow the lane to the boundary rule the check actually enforces. | Smallest justified change. Remove suffix byte identity. Keep title/frontmatter/approved rules and the single delimiter. Let the existing concrete-defect review correct false notes where needed. No record migration or new blocker. Narrow quickref's claim that the check proves all lane instructions. My choice. |
| O4 | Explicitly let review edit the suffix under the same fact/source rule and log any correction. | Makes correction ownership clear and repairs the stale-note case. Wider model-facing behavior change than simply dropping preservation. Must distinguish notes from the separate SEO plan and any approved text inside notes. Needs an operator-chosen proof for changed model behavior. |
| O5 | Delete the suffix promise and delimiter-count finding together. | Removes this pair of review obligations and the stored count if desired. Does not remove writer/consumer boundary contracts. Loses the duplicate-boundary rejection described in F6. Other comparison gaps remain. |
| O6 | Stop promising that the structural script proves every instruction, across all lanes. | Removes the broader false equivalence. Explicitly identify mechanical preservation versus source-grounded agent judgment where instructions already live. No registry, schema-of-rules or wording lint. Could be one text change accompanying O3. Does not itself add missing protections for landing/pitch approved copy. |
| O7 | Move notes outside page Markdown or derive them from the final copy. | Removes the suffix-edit problem structurally, but changes writer artifacts and many consumers. Far beyond this defect's demonstrated cost. Do not choose it here. |

No local suffix comparison removes every instance of instruction/check
mismatch. O3 plus O6 removes the blanket claim of equivalence without a
new representation to synchronize. It still requires honest review of
which rules are mechanically enforced. A universal rule registry would
create another fragile part and conflicts with writer-checker-rule-source's
one-owner/no-rule-table decision.

Sources for effects: F1 check implementation, F2 suffix contracts, F4
recordings, F5 instructions, F8 audit and F9 old-record behavior.

## F8. Sibling promises and comparisons

Audit scope: all keep/never-edit instructions in SKILL and the four lane
Process sections, compared with `check-review-edit.ts`, `comparePage`.
These are findings to chart or leave, not authorization to expand this leaf.

| Code | Lane / promise | What the check does | Assessment |
|---|---|---|---|
| G1 | Website frontmatter | Compares matched raw block. | Aligned for valid writer output. |
| G2 | Website ordered section start markers | Compares ordered IDs. | Aligned for canonical start-marker grammar. No promise to freeze headings or all text between sections. Section-end comments are not the named start marker. |
| G3 | Website delimiter plus suffix | Only count == 1. | Confirmed gap, F1. |
| G4 | Website approved spans including markers | Ordered array of whole matched spans. | Byte preservation aligned. Relative span order is an additional restriction not expressly stated in that bullet. A reorder can fail even when each span stays intact. Whether any particular reorder is valid depends on the brief. |
| G5 | Website frontmatter/meta-mapping titles | Frontmatter covered. Meta mapping never read. | Check does not prove the meta-mapping promise. It is outside the pages target and ordinary authorized edit scope. Treat this as an honest scope limit, not a reason to copy SEO files into the record. H1 is intentionally editable under website Process 8. |
| G6 | Landing `##` headings in order and page title | Ordered lines beginning `## `, plus both recognized page-title forms. | Aligned. H3/body changes remain allowed. |
| G7 | Landing approved exact-wording lines, SKILL Step 4 | No approved-copy read or approved-line comparison. | Real unproved promise. `landingPage` only stores headings and titles. Stage-5 plants prove selected approved passages, not a runtime guard for every client. |
| G8 | Pitch edit only headline/body/narration, all other fields unchanged, sections ordered | Removes only those three keys per section, recursively compares the rest, checks every prose field is a nonempty string. | Aligned for valid JSON. Object key order is not compared, correctly. Array positions are compared. No source-wording comparator. |
| G9 | Pitch approved exact-wording quotes, SKILL Step 4 | Nothing checks their bytes inside allowed prose fields. | Same real unproved promise as G7. Source facts and reviewer judgment own it today. |
| G10 | Satellite keep sentinel and dilutor targets | Compares sentinel occurrence count and set of parsed body-link target URLs. | Matches preservation of targets, not link multiplicity/order/anchor wording/position. Those variations are allowed by existing tests. It covers all parsed body links, not only a classified dilutor subset, so can overprotect a removable non-dilutor link. |
| G11 | Satellite never edit assembled pages directly | Page branch compares only parsed frontmatter title. | This script cannot distinguish direct edits from assembly. Assembly/finalization evidence and downstream body/evidence hashes own that protection, so a duplicate page-byte guard here would be wrong. |
| G12 | Satellite frontmatter title, plus SKILL title byte identity | Compares parsed title value only. | Semantic title content protected. Equivalent YAML quoting can change bytes without a finding. The checklist's literal byte promise overstates this implementation. |

Extra comparisons without a distinct keep promise:
- `page_missing` for every recorded page. This reasonably follows “edit in
  place.” Added pages are not checked because `compareLane` iterates before
  keys only. No file-inventory equality is promised by the four lane lists.
- Website delimiter count is a postcondition, not comparison to its saved
  count. An already-invalid count cannot be preserved and pass. This is
  supported by the writer's one-boundary contract rather than byte identity.
- Website approved-span order, G4, is more specific than preserving every span.
- Satellite set of every body-link target is broader than dilutor-only, G10.
- Pitch `prose_field_empty` checks current validity rather than preservation.
  This has an explicit lane promise that every field remains a nonempty
  string, so it is not an unpromised extra blocker.

SKILL also forbids restoring from the before record and keeps writer
handoff keys unchanged. `comparePage` proves neither operation history nor
handoff transport. Those are process/scope instructions, not page content
invariants. Source: SKILL Steps 6-7 and Handoff Requirements.

## F9. Tests, artifacts, gates and recording freshness

Direct check consumers found by repository search:

| Test or recorder | What is pinned | Effect of shapes |
|---|---|---|
| `.claude/hooks/tests/review-copy-edit.test.ts` | Fresh record/check per lane, clean/prose edit success, one structural break per lane, four satellite set/legacy cases. | O1/O2 can remain green because records are fresh and suffixes untouched. O5 remains green unless unrelated protections change. No test specifically expects `metadata_delimiter` today. |
| `check-review-edit-selection.test.ts` | Selected record page keys, ignore sibling/new-page drift, whole scan sees sibling drift, unknown ID refusal. | Add/remove suffix/count fields does not change asserted page keys. Keep selection behavior. |
| `client-voice-spine.test.ts`, stage 5 review | Re-records invariants from before/after trees and requires `[]`, plants fixed, approved plants preserved/flagged, acceptable file unchanged, live model pin. Pitch also checks saved before.json through CLI. | Website O1 can pass this test on identical suffixes because both records are fresh. It does not pin website saved record shape. |
| Same file, ecommerce replay | Four successful cases invoke real check against SAVED `review/before.json`, reproduce `check.json` status/stdout/stderr exactly, then compare fresh before/after records. Missing-record/missing-fact halt cases do not have review baselines. | Naive O1/O2 required new field makes saved records fail even on unchanged suffixes. Needs explicit old-record policy, not a quiet bypass. O3/O5 add no such failure. |
| `local-area-facts.test.ts`, last test | Real compare of SAVED `review/before.json` with current after tree must return `[]`. Other cases pin price/year repairs and source citations. | Same old-record failure under naive O1/O2. O3/O5 leave expected output intact. |
| `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` | Real satellite record/edit/assemble/check/finalize/verify chain and saved satellite record existence/shape. | Website-only shapes should leave it alone. Do not run it here because parts write bound artifact locations. |
| `fixtures/client-voice-spine/review-plants.ts` | `applyReviewPlants`, `plantResults`, `editsLogged`, `approvedFlagged`, `acceptableUnchanged` judge selected recorded passages. | No suffix-specific plant or record schema. A stronger suffix rule can still pass existing plants while forbidding valid work. |
| `scripts/capture-review.ts`, `runLane`, `writeMeta` | Records real before trees and before.json before paid review, then after trees, diff, log, result.check_exit/check_output and model metadata. | Changed finding output affects paid reviewer behavior if encountered. A fresh record can supply O1 data, but old paid output is not evidence of following new instructions. |
| `scripts/capture-local.ts`, `review` | Saves before.json/before/after/check.json/diff/log and a paid S6 session. | Same provenance concern. S6 can be resumed by recorder tooling, not run under this map. |
| `scripts/capture-website.ts`, `reviewEcommerce` | Four cases save equivalent review artifacts and check.json plus paid review receipts. | Same compatibility/provenance issue. Its broader writer/prep chains need not be rerun merely to synthesize a new machine baseline. |

All paths above relative to the fixture root are under
`.claude/hooks/tests/fixtures/client-voice-spine/`.

Stored website count-shape files found, ten total:
- `review/website/before.json`.
- `local/recording/review/before.json`.
- `ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}/review/before.json`.
- The four ecommerce copies under
  `artifacts/workspaces/website/logs/writing/write-review-copy/2026-10-18-granite-run-supply-content-writing-review.before.json`.
Each stores `metadata_delimiters`, no suffix bytes/hash.

No other live code reader of `metadata_delimiters` was found beyond
`websitePage`/`comparePage`. Search hits in transcripts are evidence of
old invocations, not additional readers. Recorded `.temp` paths appear
in scripts/transcripts but are not persistent fixture baselines here.

Gate routing: package `hooks:selftest` includes the direct hook test files,
then `framework:verify:core` includes hooks:selftest. The broad verifier also
includes typechecks, lint and contracts checks. `contracts-verify.ts`'s
review skill entries pin model/effort, not suffix bytes. I inspected its
review entries and freshness references, not every branch of that script.
`test:recording-replay` tests the separate generic recording framework,
not a suffix freeze added to these client-voice records.

Freshness is semantic as well as mechanical. These client-voice tests check
live model/effort and, in some cases, source_revision has 40 hex digits.
They do not compare every current prompt byte to the recorded revision.
`capture-review.writeMeta`, `capture-local.writeRecording` and
`capture-website.writeMeta` record source revision and sessions. A green
replay is not proof a model has followed changed lane text.

O1/O2 new finding lines, O3 changed lane text, O4 changed edit permission,
and O6 changed quickref/SKILL claims are model-facing changes. Each can
require a paid re-record if acceptance relies on that new behavior. Code
that reads a new baseline field is a free deterministic compatibility
issue. Do not label rebuilding JSON from an untouched before tree as a
new paid recording or silently change old transcript evidence.

N1 permits no paid call in this slot. At leaf planning, name the smallest
needed capture and cost to the operator before running it. A focused
free function/CLI probe remains enough to prove the mechanical gap.
Sources: brief Limits, signposts Needs N1, capture functions and replay tests.

## F10. In-flight and already-built sites

A stricter suffix comparison will refuse a review that used to pass if it
corrects a note, changes whitespace, or moves text across the boundary.
That is a deliberate change to what blocks, even if no recording exercised
it. Source: F1 and prospective O1 compared with current `comparePage`.

An old `before.json` cannot prove old suffix bytes it never stored. A naive
`differ(old.metadata_suffix, new.metadata_suffix)` sees undefined versus
string and fails even when the suffix did not change. Do not substitute
the current after suffix as the old value. That destroys the proof.
Possible policies are explicit restart/re-record from a trusted pre-edit
copy, machine conversion from a retained before tree, or an operator-chosen
legacy exemption. The last leaves the old run unenforced. None can recover
missing original bytes from the count alone.

Ordinary baseline path per SKILL Step 3 is `<log_path stem>.before.json`,
beside that run's review log. Capture drivers also use temporary paths
`.temp/review-website.before.json`, `.temp/review-ecommerce.before.json`,
and `.temp/review-<lane>.before.json`, then save fixture copies listed in
F9. I did not inventory other consumer repositories or live-site disks.

O3 preserves old record compatibility and lets an in-flight site receive
the framework instruction fix. No proposed shape should rewrite a live
site or its historical review artifacts. Source: signposts Taken 6.

## F11. Binding decisions, forks and lifetime risks

Binding decisions read:
- `writer-checker-rule-source/CHART.md`, Forks taken: one owner per rule,
  no rule table, P1-P6 scoped to satellite, other checker defects separate.
  Check reduction requires justification before extending this blocker.
  Its common-prose/typed-finding transport does not authorize a registry here.
- `agent-latitude/CHART.md` and `forks/check-retirement.md`, Taken:
  operator chooses every blocking change, concrete prevented defect and
  valid variation, no mechanical grammar check for rationale, protected
  identity/target/approval checks retain their safeguards.
- `review-prep-contract/CHART.md`, Forks taken: literal inventory and
  removal of duplicate rendered-review audit paths. No suffix mandate.
- `review-freshness/CHART.md`, Forks taken: hash freshness and pass/fail
  are separate for satellite rendered review. A fresh wrong note is still
  wrong. No suffix freeze implied.
- `review-gate-log/CHART.md`, Forks taken: rendered-review log facts over
  kept JSON. Unrelated to page notes.
- `copy-judgment-convergence/CHART.md`, Forks taken: satellite judgment
  cycle/repair bound and operator disposition. No new website repair loop.
- `website-checkers/CHART.md`, Forks taken: declared facts over guesses in
  composition/footer/network checks. No byte-freeze lock.
- `issues/closed/client-voice-writing/copy-review/copy-review-step/design.md`,
  Binding decisions / From checks fork, Taken: edits keep frontmatter,
  section markers and METADATA delimiter, approved text is flagged,
  titles stay outside review. The cited original decision does not say
  freeze everything after METADATA. It does not lock O1 into this chart.
  The same decisions are carried in copy-gates-cleanup/design.md.

O3 preserves those title, approved-text and boundary decisions. O5 needs an
explicit blocking-policy decision under check retirement. Editing the
separate meta mapping or revisiting approved-copy ownership would need a
new scope decision. None of the unrelated rendered-review decisions needs
to be reopened for the narrow fix.

Lessons searched for METADATA, review, byte-identical, suffix and meta
mapping. No active lesson specifically governs this suffix. Relevant
observations in `learnings/LESSONS.md`: 2026-11-01 plants must be verifiable
from supplied inputs, and 2026-10-01 exact prose assertions couple tests
to wording. They support a real stale-note example and free behavior tests,
not an exact-sentence lint. Lessons are not rules.

Questions for the operator, after presenting evidence:
- Q1: Are notes a historical writer statement, or current guidance that
  should be corrected when body edits make them false? Recommend current
  guidance. The pantry example makes this a concrete choice.
- Q2: Retain the count rejection for missing/duplicate delimiters, or rely
  on later structure/leakage checks with F6's residual gap? Recommend keep.
- Q3: Is simply removing suffix identity enough, or must a focused paid
  review prove it now corrects stale notes? Recommend no new model-behavior
  claim without that proof. Any call requires its named grant.
- Q4: If choosing O1/O2, what happens to an already-started old-baseline run?
  Decide before implementation, not after a customer is blocked.

Lifetime risks:
- R1: Confusing the word metadata with the separate public SEO plan leads
  to protecting the wrong artifact or giving review unintended edit reach.
- R2: A byte guard turns inaccurate notes into permanently protected text.
- R3: New record fields invalidate old runs and replay files without a
  trustworthy source for their missing baseline.
- R4: Green recordings can be historically accurate yet stale evidence for
  a newly changed model-facing rule. Do not rewrite provenance to hide it.
- R5: A generic “check proves it” statement recreates this problem for
  landing/pitch approved text and semantic satellite titles.
- R6: Deleting the whole boundary contract to avoid one review check can
  leak notes or truncate copy downstream. Keep scope at review obligations.

## F12. Proposed split and judgment

A1: One small leaf after the operator's Q1/Q2 decision. Narrow website
Process 3 to preserve the single boundary without freezing advisory suffix
text. Narrow quickref's universal proof claim. Keep `metadata_delimiter`
if Q2 agrees. No record field, parser, registry, migration or new gate.
Use the existing free test plus focused suffix/boundary examples to show
what is allowed and refused. If the leaf explicitly promises automatic
stale-note correction, add the separately authorized behavioral capture.
Sources and affected surfaces: F5, F6, F9.

A2: Carry G7/G9 and any proposed wider proof-claim audit to the already
scheduled framework-check-review chart. Do not bundle new landing/pitch
blocking checks into this leaf. Existing plants and source-grounded review
remain the current judgment protection. Source: signposts chart list and F8.

A3: Preserve live sites and old evidence. If the operator picks a stricter
shape instead, make old-record handling and any paid proof prerequisites
part of that same leaf, not a later compatibility repair. Source: F9-F10.

The working statement is a correct bug report about a promise. It is not
yet a justified specification for a new blocker. The gap is worth a small
instruction correction because it already preserves false notes. It is too
small, on the inspected evidence, to justify suffix hashing or a new schema.
