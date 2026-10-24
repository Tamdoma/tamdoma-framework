# Design: ranked-list-rule

## Binding decisions, verbatim

From [page-structure-rules](../../../chart/satellite-page-structure/forks/page-structure-rules.md) Taken, A's pick under autopilot, 2026-10-21:

- Q2 (a): the ranked list stays heading-located. The topn_list template states the ranked-list h2 ends in the words "ranked list". One shared pure predicate is used by `firstRankedListItem`, by a new `assemble-page.ts` check and by `one-client-link-e2e-runner.ts`; audit acceptance is unchanged. The assembly check runs only on the planned rank page (`topn_list`, slug equals `planned_topn_slug`) when a client link was injected, walks markdown-it tokens the way the audit walks the DOM (first numbered list after that h2, before the next h1 or h2), and emits a `links` finding when the section is missing or its first item does not hold the planned client link. Reason: the audit rule is already exact; nothing upstream applied it where repair is cheap. Rejected: (b) first numbered list, which breadcrumbs and numbered methodology break, and an audit change would hit pinned sites. Dissent: none.
- Q3 (a), the part that touches this leaf: "The topn ranked-list heading rule from Q2 is the only required heading text." Section-id removal from the templates is writer-page-headings'.

Exclusions: the body-h1 detector, renderer halt, 404 lede, template section-id removal, the body-h1 assembly finding and every recapture belong to body-h1-detector, renderer-page-structure and writer-page-headings. This leaf carries no body-h1 check (writer-recordings merged notes, C).

Off route: a verify-network second ranked-list check (C raised; A declines: assembly reruns after every body edit, a second copy drifts).

## Correction at leaf writing

A's correction under autopilot, 2026-10-21, from B's review (leaves-review-B F2, F3) and C's (leaves-review-C ranked-list 1): a shared predicate plus a separate markdown-it token walk cannot match the audit's DOM walk, which tests rendered heading text (a linked heading's href is not part of it) and follows sibling and nesting rules a flat token scan does not reproduce. The leaf shares the whole finder instead: `firstRankedListItem` moves unchanged into the shared module, and assembly renders the injected body with markdown-it and calls it. This keeps Q2's heading-located rule, shared definition and unchanged audit acceptance, and removes the second traversal, so no joint harness is needed to prove agreement.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- Writer and checker share one rule definition: the template states the audit's rule in words, and the code shares one finder. Criterion 2 pins the finder's behavior on the nesting and heading-text cases with hand-written expected results, and the audit's existing fixtures keep guarding acceptance.
- Proofs are the shared module's, assemble-page's and audit-core's own tests at their existing boundaries; the e2e runner already exists and only swaps its finder. No machinery is built.
- The topn_list template and `repair-links.md` are model-facing inputs. No committed writer recording covers a topn unit (writer-recordings F1). Open for the plan: confirm no committed model recording injects `page-kind-topn_list.md` or `repair-links.md`; if one does, the leaf has no grant and stops as an operator blocker rather than reusing or patching it.

## Leaf architecture

- Owned surfaces: the new shared module and its test; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (imports the moved finder; `checkLinkPayload` unchanged); `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (new check after `injectClientLink`, before hashes); `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (finder swap); `page-kind-topn_list.md` (one heading-rule sentence); `repair-links.md` (fix line); their tests.
- Literal interface: `export function isRankedListHeading(text: string): boolean` (true when `text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-')` matches `/(^|-)ranked-list$/`, today's expression) and `export function firstRankedListItem(root: HTMLElement): HTMLElement | null` (node-html-parser, today's body moved with `firstListItem`). Open for the plan: the module path; it must be importable by `audit-core.ts`, `assemble-page.ts` and the e2e runner, read no file at import, and depend only on `node-html-parser`, which `audit-core.ts` already uses. Its test runs under an existing named script already in `framework:verify:core`, naturally `test:audit-satellite-network` beside the run-fixtures ranked-list scenarios, with no new script added (C).
- Assembly check: runs inside the `swaps.length === 0` branch after `injectClientLink`, only when `effectiveLink !== undefined`, `linked.refusal === null`, `brief.page_kind === 'topn_list'` and `slug === brief.planned_topn_slug` (C). It renders the injected body with `new MarkdownIt({ html: false, linkify: false })` (the renderer's `createMarkdown` options; if body-h1-detector has landed at the plan's base, import its `SATELLITE_MARKDOWN_OPTIONS` instead), parses with node-html-parser, calls `firstRankedListItem` and checks for an `<a>` whose `href` equals `effectiveLink.url`. Findings under `addFinding('links', ...)`, suggested details `ranked_list_section_missing` and `ranked_list_first_item_not_client: <url>`. Open for the plan: the renderer's `cards` column layout wraps body sections (`bodyAsCards`); confirm a heading and its list stay siblings there, so the audit on a cards page agrees with assembly on the plain rendering; if they do not, stop and report rather than changing audit acceptance.
- Changed precondition and its consumers: assembly now refuses a planned rank page whose ranked list does not lead with the client link. Consumers: write-satellite-content fixture bodies for topn pages and the e2e runner's fixtures, which must still pass; repair units loading `repair-links.md`, which must be able to fix the new finding.
- Shared files with writer-page-headings: `page-kind-topn_list.md` (this leaf adds the heading-rule sentence; writer-page-headings removes section ids) and `assemble-page.ts` (this leaf's check after injection; writer-page-headings' body-h1 check on the session body before injection) (C). Whichever lands second keeps the other's change at rebase.
- No renderer change and no freeze: the audit is current source and its acceptance is unchanged, so pinned sites see no behavior change.
