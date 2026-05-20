# Seeded Framework Issue

## User Intent Snapshot

A consumer project ran a writer subroutine to produce narrative jobsite content per city — short paragraphs describing recent service visits, written in conversational prose. A parallel component subroutine generated a `comp-section-jobsites-grid` template that expected the data to arrive as `bullets[]`. The writer emitted `paragraphs[]`. The page template wired the data to the component.

## Observed Symptom

The jobsites-grid section was silently suppressed on 57 of 67 city-cluster routes. The section's template gate read `bullets.length > 0`. The writer's emitted shape (`paragraphs`) never reached that gate. Crawlers saw the city pages with the surrounding sections in place but with the jobsites-grid section missing. No build error, no warning, no log line — just a quiet "section not rendered" outcome.

## Expected Behavior

Either:

a. the writer subroutine should emit the shape the component expects, OR
b. the component subroutine should accept the shape the writer actually emits, OR
c. an intermediate adapter step should reconcile the shapes.

Whichever is chosen, the framework must enforce shape alignment between adjacent subroutines as part of the build, not at runtime.

## Violated Framework Intent

`write-content` and `design-create-components` are adjacent in the blueprint. They are designed to be composed. The framework's intent is that writer output flows into components without per-project glue. When two subroutines emit and consume divergent shapes for the same content class, that intent is broken.

## Why This Is Framework-Owned

The misalignment is between two framework subroutines, not between framework and consumer code. A consumer can patch one or the other locally, but the next project that uses both subroutines will reproduce the same mismatch.

## Broken Systemic Contract

There is no enforced shape contract between adjacent subroutines that exchange structured content. The writer subroutine is free to emit `paragraphs`, `bullets`, `items`, or any other field name. The component subroutine is free to expect any of those. They are not coordinated, and there is no compile-time or build-time check that they match for the same content class.

## Scope Of The Framework Problem

- Define a typed shape contract per content class (jobsites, testimonials, pain points, services, FAQs, etc.) that both writer-template and component-template must consume.
- Both subroutines must reference the same shared shape definition; neither may unilaterally invent a new field.
- A build-time verifier must fail when a page data file fails the typed shape contract.

## Recommended Direction

1. Extract content-class shapes into a shared typed module within the framework (TypeScript interfaces or Zod schemas).
2. Update writer-template generation to emit data files that conform to the shared shapes.
3. Update component-template generation to consume the shared shapes.
4. Add a build-time validator that runs the shapes against every data JSON before page-assembly proceeds.
5. Where a section has multiple legitimate shapes (e.g., paragraphs OR bullets), make the component component accept both explicitly via a discriminated union; do not let the page template silently suppress sections.

## Acceptance Criteria

- A project where the writer emits a shape misaligned with the component fails the build with a clear error, not a silent suppression.
- A project where the writer emits a valid shape renders every section the writer authored.
- Adjacent subroutine outputs share their content shapes via a single typed module.

## Constraints And Exclusions

- This issue does not propose merging writer and component subroutines.
- It does not propose removing the existing fallback-shape pattern; that pattern is appropriate for null cases, not for shape mismatches.
- It does not propose adding a runtime conversion layer that hides mismatches — fixes should make the shape contract explicit.

## Sanitized Evidence Summary

In one consumer project, 57 of 67 city routes silently suppressed a "Recent jobsites" section because writer data shape was `paragraphs[]` and component data gate was `bullets.length > 0`. Patching locally to make the component accept `paragraphs` (rendered as first-sentence-headline cards) recovered all 57 routes. The fix was a 30-line component change. The cost was 57 missing sections of original writer content silently dropped from the production crawl.
