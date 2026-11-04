# Seat B disagreement-only rebuttal

## F1: Writer Q3 excludes legitimate scope facts

The merged line “a disclaimer or scope statement is not a required fact because `shared/disclaimer-instruction.md` is its single source” overstates both that file and my position. Its definition concerns publisher identity and relationships with covered businesses. It neither governs every scope disclosure nor forbids an operator-required educational-scope fact.

Replace the blanket exclusion with: required facts express factual obligations, not stock wording or automatic instructions to repeat a disclosure on every page. Retain an explicit operator requirement and place it where relevant. Otherwise this fix could silently remove requested information.

Evidence, inspected 2026-11-02: `write-satellite-content/subroutines/shared/disclaimer-instruction.md`, disclaimer definition; `write-satellite-content/scripts/prepare-briefs.ts`, `briefJson` around 951, copies the site's facts into each page brief. This shows propagation, not that every disclosure is forbidden as a fact.

## F2: Ranking Q2 names a nonexistent comparison-slug dependency

Remove “comparison slugs `client = order[0]`” and the resulting requirement to change those slugs. The inspected generator has no such assignment. Comparison pages are record-backed: `buildPages` selects `pickedRecord.slug` and carries its subject/group. The actual indexed client-first refusals remain in `loadProviderOrder`, and provider-review membership still uses the order prefix. Do not turn a stale dependency claim into extra implementation work.

Evidence, inspected 2026-11-02: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `RECORD_KINDS` at 199 includes comparison; `buildPages` around 639-681 takes the record slug and subject; `loadProviderOrder` at 445-467 contains the real client-first and strictly-best checks. No `client = order[0]` appears in this file.
