# Design: mockup-content-closes

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Mockup content evidence (#708) (issues/chart/independent-fixes/forks/mockup-content-evidence.md, Taken)

2026-11-19, A's pick under full autopilot (round 1: 1a 2a; operator words never supplied it). Decided by: signposts 6a (one leaf per report unless its decision splits it; blocked-by only for consumed output) and 7a (fail loud, no old-shape fallback), standing design (a model-facing input change of a recorded stage needs a paid re-record under a grant); where they are silent, speed and price.

A client's text edit on a mockup closes through resolve with both the mockup and the writer file checked; the one-replacement gap is its own leaf.

Binding decisions:
1. Two leaves, no blocked-by: L1 `mockup-content-closes` hands off now; L2 `mockup-content-syncs-every-string` hands off with its re-record grant approved under need N1 (leaf review 2026-11-19) (A,B,C,D).
2. L1 changes no refine or apply-change instruction and needs no re-record. It changes connector and blueprint instructions no recording carries: `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` put `content_dir` on the mockup `route: resolve` handoff, the folder they already pass to refine as `content_path`; the Lens handoff schema gains optional `inputs.content_dir`; connector `resolve.md` and `verify-closures.md` pass `--content-dir` when set.
3. L1 resolve and verify-closures take `--content-dir` with its own realpath containment; absolute and `..` refused. Routing by disposition and extension: for `applied_content`, a non-rendered path resolves under the content root; rendered paths and every `applied_design` path resolve under the deliverable root. Observed content is keyed by root and path through `loadObservedContent` and `verifyEditEvidence`.
4. L1 refusal: an `applied_content` entry pairing a rendered path with a non-rendered path is the mockup shape; with no `--content-dir` it halts and the remedy names `--content-dir`. Built-site entries carry no rendered path and keep the single-root route.
5. L1 present rule: on a two-root closure each `present` literal of an `applied_content` entry must match at least one path under each root; single-root closures keep today's rule.
6. L1 known limits, stated in the leaf: a multi-string annotation closes with one literal pair checked until L2 lands; the refine text still says "deliverable-relative" and "writer deliverable relative path", and a run that writes the writer path another way fails loud; a `present` literal holding inline markup cannot match the markdown writer file; a built-site content edit touching a static `.html` source would halt asking for `--content-dir` (today forbidden by `apply-site-annotations.md`).
7. L2: `replacements: [{replaced_text, applied_text}]` per annotation, each literal in evidence, apply-change applies each; the mockup refine manifest's old single-pair shape fails loud, and the built-site manifest written by `apply-site-annotations.md` keeps its single pair, because that file is a model input of the context-delivery recordings (leaf review 2026-11-19) (A,B,C). The landing `apply-change` refine sync applies each replacement too (leaf review 2026-11-19) (A,B,C). Refine wording: writer path relative to `content_path`, literals with no markup. Re-records the client-voice-spine refine and repair stages and the apply-change write-content route under a leaf grant; the repair stage is seeded from refine's manifest (leaf review 2026-11-19) (A,B,C).
8. Proof, L1 script only: the refine fixture's sibling `content/` and `deliverable/` layout run through resolve with both roots (tests stop building the observed map by hand); existing single-root mockup cases in `integrations/tests/lens-closure-proof.test.ts` move to the sibling layout; mockup content entry without `--content-dir` halts naming it; escape refused; writer file missing the applied text refused; design asset under the deliverable accepted; built-site content case kept as a named regression. L2: manifest parse and apply-change on an 11-string hand fixture, plus the re-records.

Pitfalls avoided: path escape (per-root containment); a design asset routed to the wrong root (disposition plus extension); same relative path colliding (root-qualified keys); a writer file that lost the sentence passing (per-root present rule); the fixture hiding the bug (no hand-built observed map); an in-flight old manifest (fails loud, refine reruns).

Rejected: common ancestor root (widens containment); exempting mockups from E4; extension-only routing (breaks design asset edits, C); producer-declared root in the manifest (D: changes the recorded refine manifest, so L1 would wait on a grant); folding L2 into L1 (D: L1 would wait on L2's grant).

Standing dissent: D, producer-declared root (slots/mockup-content-evidence-rebuttal-D.md X1, X2).

Final-shape checks: slots/mockup-content-evidence-final-check-{B,C,D}.md and -final-check-2-{B,C,D}.md.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: L1 of the fork (decisions 1 to 6 and 8 for L1). Routing and containment have one right answer and are proven by the leaf's own tests. The connector and blueprint text changes reach no committed recording (0 meta.json or README matches, 2026-11-19), so no re-record and no paid call. Decision 7 (L2) is excluded here and owned by mockup-content-syncs-every-string.

## Held disagreements

- not a decision, the decision stands. Against forks/mockup-content-evidence.md Taken 3 (caller-supplied `--content-dir`). D: the producer should declare which root each path belongs to in the manifest, so no reader infers it (slots/mockup-content-evidence-rebuttal-D.md X1, X2). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `integrations/lens/commands/closure-proof-input.ts` (`--content-dir`, per-root containment, root-qualified `loadObservedContent`), `integrations/lens/closure-proof.ts` (`verifyEditEvidence` per-root present rule, mockup-shape refusal), `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/verify-closures.ts` (root-qualified entries), `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` (optional `inputs.content_dir`), connector `subroutines/connectors/resolve.md` and `verify-closures.md`, the four blueprints (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) mockup resolve dispatch, and the tests in `integrations/tests/lens-closure-proof.test.ts` and `lens-verify-closures.test.ts`.

Interfaces: `--content-dir <dir>` optional; required by the evidence when an `applied_content` entry pairs `.html`/`.htm` with a non-rendered path.

Exclusions: refine and apply-change instructions (no change); the replacements list (mockup-content-syncs-every-string); built-site evidence shape.

State changes and consumers: `verify-closures` flattens every entry's paths today; it moves to root-qualified entries. The only producers of `edit_evidence` are mockup refine and `dev-build-astro/subroutines/targeted/apply-site-annotations.md`. Open for the plan: the remedy text in connector `resolve.md` for the new halt.
