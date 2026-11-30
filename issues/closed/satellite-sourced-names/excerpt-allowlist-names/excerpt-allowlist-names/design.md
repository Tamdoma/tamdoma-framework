# Design: excerpt-allowlist-names

## Binding decisions, verbatim

### Excerpt names (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/excerpt-names.md, `## Taken`)

A's pick under full autopilot, not operator words: **1a** (C; B conditional on stated limits).

Reason: signposts 7a (prefer fixes that no paid recording reads) and 1a. Rejected 1b (moves two committed byte tests and a recording, lets common sentence words in), 1c (fails the report's own sentence), deleting `unknownProperNoun` (kept under framework-proxy-gates 3a; its input is the defect), a model-written `entities` field (schema and re-record), widening title entities (not asked). Dissent: none standing.

Binding decisions:
- Helper `excerptProperNouns` beside `runEntries`: split on `, ; ( ) [ ]`, take multi-word runs plus single capitalized tokens, strip `®™℠` and edge punctuation.
- [corr 2026-11-28, A's reading at leaf review (A,C); B would take tokens only (leaf-review-B.md N1)] Within each split segment, maximal capitalized runs are found; a one-token run gives that token; a multi-token run gives its contiguous sub-runs of two or more tokens, never its tokens one by one. So "American Clinic" still fails when the excerpt holds "The American Academy". A token is skipped only when it follows the excerpt start or `. ! ?`, is plain Title-case (checked before marks are stripped: no mark, no internal capital, digit or colon), and the skip drops that one token, never the run after it.
- buildPageProperNounAllowlist takes the page's facts (publisher plus excerpt) in place of `extra`; `page-brief.ts`, `assemble-page.ts`, `verify-network.ts` and `home-display.ts` pass facts; the duplicate `topicPublishers` spread in `assemble-page.ts` is deleted; the `extra` string tests in `content-weaver-contract.test.ts` and `prepare-briefs-live-plan.test.ts` are rewritten to fact records, not deleted.
- `runEntries` stays unchanged for provider claims and dilutor titles; no scan-side mark strip; `kit/quickref.md` untouched.
- Cases with one right answer: with the #922 excerpt, "Juvederm, Restylane and Perlane", "Juvederm®, Restylane®", "Restylane, Juvederm" and "Both Juvederm and Restylane" pass; "Invented Health Group" fails; "Juvederm Institute" passes (stated limit); "A fixture fact excerpt." adds nothing; an excerpt opening "Juvederm is a filler" leaves "Both Juvederm" flagged (stated limit); "The American Academy of Dermatology" yields "American Academy" and not "The".

### Split (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/split.md, `## Taken`)

A's pick under full autopilot, not operator words: **1a**. Binding decisions: epic `satellite-sourced-names`, issue `research-sourced-facts` (leaf `research-sourced-facts`, sources #921 #925), issue `excerpt-allowlist-names` (leaf `excerpt-allowlist-names`, source #922); no blocked-by; the leaves share no owned source or test file (fixture-network briefs may overlap, see Overlap).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/signposts.md, `## Taken`, items that apply)

- 1a: remove the cause at the layer that owns it (the allowlist builder), one home for the page allowlist. 4a: live lily-oak pages are consumer work. 7a: the client-voice-spine briefs and page-brief baseline do not move; a moved fixture-network brief bound to a recording is re-recorded under the standing 3b answer, never cut for cost (A,B).

Excluded: publisher-source and comparison-facts (owned by research-sourced-facts); this leaf does not edit `arch-discover-providers/`, `page-kind-comparison.md` or `prepare-briefs.test.ts`.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: extracting names from verified excerpt text and the skip rule are mechanical with one right answer per case, tested fail-first with the cases above. The excerpt is captured source text, not model output, so no model-choice rule applies. The cases are hand-written inputs. The client-voice-spine briefs and the page-brief baseline must not move; fixture-network briefs that do move follow the open item below, the only possible paid call (A,B).

## Leaf architecture

- Owned: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`excerptProperNouns`, buildPageProperNounAllowlist signature), `scripts/page-brief.ts` (pageBriefAllowlist), `scripts/assemble-page.ts` (allowlist construction), `scripts/verify-network.ts` (per-page allowlist), `scripts/home-display.ts` (caller passing `[]`), the fixture network's committed briefs that gain entries and any weave recording bound to them (A,B), tests `test/content-weaver-contract.test.ts`, `test/assemble-page.test.ts`, `test/verify-network.test.ts`, `test/prepare-briefs-live-plan.test.ts`.
- Literal interface: `buildPageProperNounAllowlist(siteAllowlist, title, page, facts: { publisher: string; excerpt: string }[] = [], named?)`; callers pass `factsEntry?.facts ?? []` or `brief.topic_facts ?? []`.
- Consumers: `unknownProperNouns` erases entries longest-first with alphanumeric boundaries, so an entry "Juvederm" also erases "Juvederm®" (checked by B and C with `bun -e`); `sourcedProperNouns` keeps `runEntries` (the "GLP-1, IV" case in `content-weaver-contract.test.ts` stays).
- `assemble-page.ts` already reads `brief.topic_facts` live, so briefs prepared before this leaf pass assembly without re-prep (B,C).
- Open for the plan: the fixture network's committed briefs whose excerpts gain entries (4 of 45 excerpts carry mid-sentence capitalized tokens, for example `sites/site-1/04-content/briefs/roto-rooter-jingle-turns-67.json` gains "Roto-Rooter") are recorder output copied from prep (`record-fixture-weave.ts`); the plan lists what reads them. Where no model call depends on them they are regenerated by prep; where a weave recording binds them it is re-recorded under the standing grant in readiness.yaml, never hand-patched (A,B).
- Overlap: research-sourced-facts adds `comparison` facts and fills publishers; it runs `prepare-briefs-live-plan.test.ts` unedited. It also adds facts to site-2's two comparison briefs and may re-record them; if this leaf's moved briefs include one, the second leaf to merge rebases. File overlap only, no dependency (A,B).
