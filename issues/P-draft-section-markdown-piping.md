# Seeded Framework Issue

## User Intent Snapshot

A framework consumer ran the full local-business-website blueprint end-to-end, including writer (`write-content`) + component (`design-create-components`) + page-assembly (`dev-build-astro`) phases. The expectation was that markdown emphasis tokens (`**bold**`, `*italic*`) authored by the writer would render as proper `<strong>` / `<em>` everywhere those bullets and paragraphs appear in the final site.

## Observed Symptom

Across multiple section components, writer-authored `**bold**` rendered as literal asterisks in the final HTML. A single project produced 137 stray `**` tokens distributed across 26 rendered pages. Affected components included sla-list, scope-checklist, services-list-prose, legal-body, review-card-verbatim, vertical-pain-points, prose-body, city-anchor, and jobsite-card. The defect was not visible during component-library review because the components are typically reviewed against synthetic copy that does not exercise embedded markdown.

## Expected Behavior

Every section component that accepts a writer-authored text field should pipe that field through the project's `md()` helper before rendering. The contract that writers can use markdown inline tokens should hold uniformly across every component that surfaces writer text, regardless of which subroutine generated that component.

## Violated Framework Intent

`write-content` is documented as a markdown producer. `design-create-components` is documented as the consumer side of that contract. The intended invariant is: writer-authored prose is markdown, components render markdown faithfully. The shipped component generator does not honor that invariant — it generates components that emit `{text}` plaintext instead of `set:html={md(text)}` for the prose surfaces.

## Why This Is Framework-Owned

A consumer project can patch this locally, but the defect originates in the component-generation step that ships with the framework. Any future project that uses `design-create-components` and the same writer contract will reproduce the same regression. Fixing locally does not propagate to the next project.

## Broken Systemic Contract

The contract that "writer prose is markdown, components render it as such" is enforced by tooling at the writer side but not at the component side. The generator emits text-rendering wrappers without the markdown-piping helper, leaving an unenforced edge between two adjacent subroutines.

## Scope Of The Framework Problem

- `design-create-components` (or whichever subroutine emits section component templates) must default to `set:html={md(field)}` for every prose-shaped prop.
- Section component templates that render bullet lists, paragraph arrays, FAQ answers, testimonial quotes, and review bodies must all pipe through the same helper.
- A verification subroutine (likely under `verify/render-coverage` or a new `verify/markdown-rendering`) should fail the build when `**` adjacent to a word character appears in rendered HTML outside `<script>` JSON-LD blocks.

## Recommended Direction

1. Update the canonical section-component generator to emit markdown-piped renders by default.
2. Audit the framework's shipped components for the same anti-pattern and convert each to the piped form.
3. Add a verifier rule: any rendered file containing `\*\*\w` outside `<script>` blocks is a defect.
4. Document the writer-to-component contract explicitly in the framework's reference index, so subsequent skill authors do not regress it.

## Acceptance Criteria

- A project built end-to-end with writer-authored `**bold**` in any prose surface renders `<strong>bold</strong>` in the corresponding rendered HTML.
- A regression test fails the build if any rendered route contains markdown emphasis tokens in user-visible text.
- The contract is recorded in the framework docs so future skill authors do not regenerate the same bug.

## Constraints And Exclusions

- This issue is the rendering-side contract only. The writer-side markdown emission is already correct and out of scope.
- Local app-side per-component patches are out of scope for the framework fix; they are remediation symptoms.
- This issue does not propose adding a heavier markdown processor; the existing `md()` helper is sufficient.

## Sanitized Evidence Summary

Across a single local-business-website project, 9 separate section component templates emitted `{text}` instead of `set:html={md(text)}`. Total stray `**` in rendered HTML before remediation: 137 across 26 files. After local patching: 0. The local patch was identical across every affected component (swap `{text}` for `set:html={md(text)}` plus narrow regex normalization where the writer emitted `**Lead:** description` packed strings). The fact that the same patch was needed in 9 distinct components confirms the defect lives in the generator, not in any one component.
