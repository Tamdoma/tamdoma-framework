# Design: mockup-content-syncs-every-string

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Mockup content evidence (#708) (issues/chart/independent-fixes/forks/mockup-content-evidence.md, Taken)

2026-11-19, A's pick under full autopilot (round 1: 1a 2a; operator words never supplied it). Decided by: signposts 6a (one leaf per report unless its decision splits it; blocked-by only for consumed output) and 7a (fail loud, no old-shape fallback), standing design (a model-facing input change of a recorded stage needs a paid re-record under a grant); where they are silent, speed and price.

A client's text edit on a mockup closes through resolve with both the mockup and the writer file checked; the one-replacement gap is its own leaf.

Binding decisions:
1. Two leaves, no blocked-by: L1 `mockup-content-closes` hands off now; L2 `mockup-content-syncs-every-string` waits on its re-record launch proof (handoff correction 2026-11-19, A; the leaf review's "approved under need N1" withdrawn). Re-read 2026-11-24 (A): its grant is `by: standing` under paid_budget (need N1 supplied 2026-11-23); the door's paid `claude -p` launch proof at the capture pins (refine opus-5-5 medium, repair sonnet-5-5 high, write-content claude-sonnet-5-5 medium) waits on need N5. Correction 2026-11-24T11:45Z (A's): N5 supplied 2026-11-24 and every launch pin has its door observation (forks/charting-proofs.md `## Charting proofs`); `paid_budget` was retired (#152), so the grant is `by: standing` under signpost 3b with bounds none, and the leaf hands off.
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

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: L2 of the fork (decisions 1, 6 last limit wording and 7). The manifest and apply-change changes alter model-facing inputs of committed recordings (client-voice-spine website refine; apply-change-routes write-content), so each is re-recorded once from a real run under the leaf's standing grant, never hand-patched (leaf review 2026-11-19) (A,B,C,D). The write-content and landing `apply-change` refine sync is model prose with no script, so its proof is the re-recorded refine-sync run, never a script test (leaf review 2026-11-19) (A,C,D). Decisions 2 to 5 (L1) are excluded here and owned by mockup-content-closes.

## Leaf architecture

Owned surfaces: `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` (replacements list, writer path relative to `content_path`, literals with no markup), `integrations/lens/closure-proof.ts` (`parseAppliedAnnotationsManifest`, shared with the built-site manifest, and the evidence reading of every listed literal), `write-content/subroutines/targeted/apply-change.md` and `write-draft-landing-copy/subroutines/targeted/apply-change.md` (`## Refine sync`), `design-create-mockup/scripts/verify-refine-fixtures.ts` and its `refine-fixtures/` manifests, the 11-string hand manifest, the refine case input `client-voice-spine/website/inputs/refine/annotations.json`, and the re-recorded `client-voice-spine` website refine and repair stages and `.claude/hooks/tests/fixtures/apply-change-routes/recordings/` (leaf review 2026-11-19) (A,B,C,D).

Interfaces: `replacements: [{replaced_text, applied_text}]` per `applied_content` annotation; the single-pair shape is refused.

Exclusions: the second content root (mockup-content-closes); the built-site manifest shape and `dev-build-astro/subroutines/targeted/apply-site-annotations.md` (a model input of the context-delivery recordings; its one-pair limit is recorded under CHART.md Off route) (leaf review 2026-11-19) (A,B,C).

State changes and consumers: in-flight manifests with the old shape fail loud and refine reruns. Open for the plan: the capture commands for both recordings. The grant has no count bound; repeat launches follow lifecycle-rules `## Grant reuse and paid sessions`.

Dependency state (A, 2026-11-24): `mockup-content-closes` merged on 2026-11-19 (`issues/closed/mockup-content-evidence/`). Its two-root resolve (`integrations/lens/closure-proof.ts`, `--content-dir`) is on the default branch, so this leaf has no `blocked-by`. `apply-change-routes` recordings were re-recorded after the chart (440be4b3e0, skeleton context). This leaf re-records write-content on the current head.
