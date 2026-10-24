# Brief: ranked-list-rule

## What

1. The audit's ranked-list finder moves into one shared pure module: `isRankedListHeading(text)` (heading text canonicalized the way the renderer derives section ids, lowercase alphanumeric runs joined by `-`, ends in `ranked-list`) and `firstRankedListItem(root)` (today's DOM walk from `audit-core.ts`, unchanged: the first accepted h2, then its following siblings until a sibling h1 or h2, taking the first `<ol>` that is a sibling or nested inside one). `audit-core.ts` and `one-client-link-e2e-runner.ts` use it in place of their own finders; audit acceptance is unchanged.
2. A new check in `assemble-page.ts`, on the planned rank page only (`page_kind` `topn_list`, slug equal to `planned_topn_slug`) and only when the client link was actually injected (no swap context, `injectClientLink` returned no refusal, and a body client link was planned), renders the injected body to HTML with markdown-it using the renderer's options, calls the same `firstRankedListItem`, and emits a `links` finding when it finds no item or the item holds no link to the planned client URL (A,B: one finder, so assembly and audit cannot disagree on heading text or nesting).
3. The topn_list template states that the ranked-list section's `##` heading ends in the words "ranked list", and `repair-links.md` names the fix for the new finding.

## Why

Tamdoma/tamdoma-framework#348: the network-build audit finds the ranked list by a heading rule the content phase never applied, so a top-N page could pass content-writing and fail the network build. Applying the audit's exact finder at assembly moves the failure to where repair is cheap.

## Done-criteria

1. Assembly of the planned rank page fails with a `links` finding when: the ranked-list heading is missing; the client link sits in item 2; a numbered intro list comes before the heading while the ranked list's first item lacks the link; another `##` heading separates the ranked-list heading from its list. It passes when the client link is the first item of the first numbered list after an accepted heading, including with an h3 or a paragraph between them and with a linked or formatted heading such as `## [Our ranked list](https://example.com)`. Non-planned topn pages, swap-repair bodies and bodies whose client link was refused get no such finding. Shown by assemble-page's own tests.
2. The shared finder accepts and rejects as the audit did before the move on: a linked heading, a heading nested in a list item followed by a top-level ordered list (rejected), and an ordered list nested in a blockquote after the heading that also contains another `##` (accepted), each over markdown-it output with the renderer's options; and the audit's existing ranked-list fixture scenarios still pass unchanged (B).
3. The one-client-link end-to-end run uses the shared finder and still passes on its fixtures.
4. The topn_list template's ranked-list heading sentence and the `repair-links.md` fix line are shown in the implementation report.
