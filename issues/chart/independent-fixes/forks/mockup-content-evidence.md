# Mockup content evidence (#708)

## Question

Q1. How does a mockup applied_content closure name and read the paired writer file without weakening E4 or containment?

Q2. Is the one-replacement-per-annotation gap in scope, and in which leaf?

### Carries

- Signposts: forks/signposts.md (7a fail loud on old shape, N3 no live Lens mutation, 6a one leaf per report unless the decision splits it).

## Findings

Merged blind notes: slots/mockup-content-evidence-merged.md. Recordings found by A 2026-11-19: client-voice-spine website refine stage and .claude/hooks/tests/fixtures/apply-change-routes/recordings/.

Rebuttals: slots/mockup-content-evidence-rebuttal-B.md, -C.md, -D.md. Lookup (Explore, checked by A 2026-11-19): resolve and verify-closures require `--deliverable-dir` (`resolve.ts`, `verify-closures.ts`, `closure-proof-input.ts` `requireDeliverableRoot`); the Lens handoff schema has one `deliverable_dir` and no content path; the blueprint resolve dispatch lines name no content folder while the refine dispatch passes `content_path`; no recording meta.json or README names a blueprint or the Lens connector. Proposed final shape: slots/mockup-content-evidence-final-shape.md.

## Taken

2026-11-19, A's pick under full autopilot (round 1: 1a 2a; operator words never supplied it). Decided by: signposts 6a (one leaf per report unless its decision splits it; blocked-by only for consumed output) and 7a (fail loud, no old-shape fallback), standing design (a model-facing input change of a recorded stage needs a paid re-record under a grant); where they are silent, speed and price.

A client's text edit on a mockup closes through resolve with both the mockup and the writer file checked; the one-replacement gap is its own leaf.

Binding decisions:
1. Two leaves, no blocked-by: L1 `mockup-content-closes` hands off now; L2 `mockup-content-syncs-every-string` waits for the operator's approval of its re-record grant (handoff correction 2026-11-19, A; the leaf review's "approved under need N1" withdrawn).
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

Correction 2026-11-24T11:45Z (A's, full autopilot): the waiting leaf's grant is `by: standing` under signpost 3b ("every money or usage limit (paid runs, paid launches, nested runs), no operator approval"), bounds none, since `paid_budget` was retired (#152). N5 was supplied 2026-11-24, and every driver launch pin has its door observation (charting-proofs.md `## Charting proofs`). The leaf hands off without waiting.
