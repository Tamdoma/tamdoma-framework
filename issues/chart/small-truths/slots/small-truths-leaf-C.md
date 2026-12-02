# small-truths leaf review, slot C

Date: 2026-12-02. Every source read and probe below is from today. Defects only. Picks are not re-opened.

Seven defects: three in `flatten-variant-optional`, one in `status-lead-seed`, three in `small-truth-fixes`. Everything else I checked holds (listed at the end).

## flatten-variant-optional

### D1 · Lesson retired against the lesson rule (criterion 6, design "Lesson retired")

The 2026-09-13 line's mechanism is "a scan written against the declared TS type misses manifest sections the type under-models". The leaf removes one such section. Two others stay live, so the pattern stays reachable and the Retire rule keeps the line ("a deleted site is not a removal while the pattern stays reachable elsewhere").

Probe (bun, scratch folder, parsing every frontmatter `inputs` under `.claude/skills`):

- Top-level `inputs` key `required_in_production_mode`: 2 manifests. `InputManifest` in `.claude/hooks/types/contracts.ts` declares only `required`, `optional`, `variants`, `one_of`.
- Entry field `embed_as`: 20 entries. `ManifestEntry` does not declare it.
- A grep of `.claude/hooks/types/*.ts` and `validate-handoff-schema.ts` for both names returns nothing.

Fix: keep the line, and append the case to its history file without `Applied`. Criterion 6 goes.

### D2 · A reader the change breaks is not named (brief What 4, criterion 5, design "Owned surfaces")

`.claude/hooks/tests/scan-skill-shape.test.ts` has a fixture whose subroutine manifest carries a variant `optional` entry (`variant_opt`) and asserts a clean scan ("Expected clean scan"). Once the scan refuses that key, this test goes red. The brief names only `validate-handoff-schema.test.ts`, and criterion 5 says the existing scan tests pass with branches "removed", which does not cover an expectation that must flip.

Fix: add `scan-skill-shape.test.ts` to the owned surfaces and say its fixture moves `variant_opt` to top level (or becomes the red-first case for criterion 2).

### D3 · Two surfaces named wrongly (design "Leaf architecture")

- The design names `.claude/hooks/validation/validate-handoff-schema.test.ts`. That file does not exist. The test is `.claude/hooks/tests/validate-handoff-schema.test.ts`. The resolver test is `.claude/hooks/tests/handoff-resolver.test.ts`, not "beside" the resolver.
- The design says "The scan reads both `SKILL.md` and subroutine manifests." The variant walk sits in `scan-skill-shape.ts` `checkSubroutineInputShape`, which loops over `skill.subroutines` only. So `bun run skills:scan` passing does not show the three SKILL.md manifests are clean. Criterion 3's grep is what proves that, and a SKILL.md variant key is refused only at handoff time by `validateManifestStructure`. The brief's "fails the scan or the handoff check" is right. The design sentence is not.

## status-lead-seed

### D4 · Criterion 2 is unprovable as written

The grep of `.claude/` for the seed phrases will still hit a committed recording: `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/child-transcript.jsonl` holds a recorded copy of the `ga4-direct.md` line "thank-you page seed". The leaf should not edit a recording.

A second trap in the same criterion: `kit/status-lead.js` opens with the comment "Thank-you lead seed." A case-insensitive grep for "thank-you lead seed" hits the file the leaf is pointing everyone at.

Fix: scope the grep to exclude `**/recordings/**`, and limit the phrase check to `kit/thank-you.astro` plus the three named readers.

Lesson retirement in this leaf (2026-09-18 script-tag sniff) holds. The only other `script[src*="googletagmanager.com/gtm.js"]` matches outside fixtures are test assertions that count the tag (`dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts`), not transport selection.

## small-truth-fixes

### D5 · Criterion 4's name check cannot pass

"No … `pass-two-review` … name remains in `capture-analysis-validation.ts`" conflicts with "the committed recording is unchanged". The script must keep the recording folder's name:

- `const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'pass-two-review-notes');`
- the header comment names "pass-two-review-notes recording driver" and `kit/fixtures/recordings/pass-two-review-notes/run-artifacts/`.

Fix: the criterion says no `/home/ivan` path, no `proof-34b`, and no `.temp` path built from `pass-two-review`. The comment above `CONSUMER` that mentions "the shared proof-34b consumer" has to be reworded for the `proof-34b` half to pass. Name that in the brief.

### D6 · Criterion 5's proof cannot be run as written

`assertVideoMarkup` in `.claude/workflow/scripts/record-mockup-video.ts` is a private function. It is not exported, and its one call site is inside the recorder's delivery check, which runs only as part of a paid recording. No test calls it: the two test files that name the recorder (`driver-failure-mode.test.ts`, `recording-driver-cleanup.test.ts`) test failure and cleanup behavior, not markup.

So "`assertVideoMarkup` (or the test that runs it) over a page carrying the new controller" needs either an export, which the brief does not list as an owned surface, or a paid launch, which the design forbids.

Fix, one of:

- Prove by reading: the design already states what the function needs (`setAttribute('controls'` or `controls = true` present), and the gated controller keeps `offerManual`'s `setAttribute('controls', '')`. State the proof as a grep of the new controller text against those regexes.
- Or add `record-mockup-video.ts` to the owned surfaces with an export and an own test. That is more code than the pick asked for.

### D7 · Why line for #968 misstates the number

"hides the error behind 29,744 warnings" is wrong on kind. The tree holds about 5,255 warnings and about 24,500 infos (my probe and A's readiness proof agree on the total). Say "29,744 warnings and infos".

## Checked and holds

- `flatten-variant-optional`: the count of 15 manifests (3 SKILL.md, 3 `dev-cf-workers-deploy` subroutines, 9 `test-audit-technical-seo` subroutines) matches a grep today. `skills:scan` exists in `package.json`. `subroutines/prep/redirect-inventory.md` declares both path keys, so criterion 4's route-less shape is the right one, and it is red on the base. Criteria 1 and 2 are red on the base.
- `status-lead-seed`: `test:open-event-items` exists. The test's only use of the seed is the `gtag('event', 'generate_lead'` literal, which `status-lead.js` holds.
- `small-truth-fixes`:
  - Criterion 3: `test:factory-update` exists, and `run-fixtures.ts` globs `framework-history/*.fixtures.ts`, so the wrangler fixture runs in it.
  - Criterion 4, second half: `check-context-acceptance.test.ts` passes on the base (probe: scratch copy of HEAD, 11 pass, 0 fail), so "passes" after the deletion is a fair check.
  - Criterion 6: no test or script pins the template rule text or the `parallel.md` clause.
  - Criterion 7 retirements: 2026-11-20 holds (the image runner refuses a leaf root loudly, and `verify-refine-fixtures.ts` has no caller-settable root). 2026-11-18 holds. 2026-09-18 stale guidance holds for the mechanism the line names. The two kept lines are kept correctly.
- Picks in all three designs match `## Taken` word for word where quoted.
