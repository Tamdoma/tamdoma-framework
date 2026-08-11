# Planning Brief - output-directory-preexistence

## User Intent Snapshot

Every dispatchable blueprint phase must be actually dispatchable against real prior-phase artifacts: each required path-typed input must exist on disk at dispatch, created by a named owning surface, without fixture fabrication. The operator ordered this issue created as the companion resolution of block `cc173602-0c7c-48ff-b3d8-76ee74688411` recorded on `intra-phase-dependency-undispatchable` (resolution option A: companion issue, scope preserved on both sides).

## Observed Symptom

The `technical-seo-audit` blueprint phase `seo-analysis` declares `deliverable_dir` as a required `path`-typed input in both of its subroutines (`validation/spider-findings-ingest`, `validation/spider-findings-triage`), and its concrete value is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`. No surface creates that directory before dispatch: the preceding crawl phase writes raw evidence under `seo/<site-slug>/crawls/<timestamp>/` (manifest plus raw exports), and the framework bootstrap hook creates only the workspace deliverables root, not the audit-run directory. Input validation therefore reports `deliverable_dir` as a blocking missing path, and `seo-analysis` cannot be dispatched against real prior-phase artifacts.

## Expected Behavior

At `seo-analysis` dispatch, `deliverable_dir` exists on disk as the product of a named owning surface in the preceding pipeline, so the resolver-then-validator sequence admits the phase with real crawl artifacts present, `findings.json` absent, and no pre-created fixture.

## Violated Intent

A phase input contract that names a required existing path implies some upstream owner is responsible for producing that path. Declaring `deliverable_dir` required-and-existing while no phase, hook, or skill step creates it makes the contract unsatisfiable in honest runs and satisfiable only by fixture fabrication, which the sibling issue's planning explicitly forbids.

## Why This Is Systemic

This is not a typo in one path. The blueprint pipeline has a structural gap between two ownership models: crawl evidence lands under the crawl tree while the analysis deliverable pack lands under the workspace deliverables tree, and no contract assigns any surface the duty of establishing the deliverable directory between those phases. Any blueprint phase whose first writer expects its output directory to pre-exist will hit the same gap; `seo-analysis` is the first observed instance, proven by sibling-issue QA running unfiltered canonical validation against real artifacts.

## Broken Systemic Contract

Every required `path`-typed input of a dispatchable phase must have a named creating owner that runs before dispatch. For `seo-analysis`, the contract must state which surface establishes `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` (framework bootstrap, crawl-phase closeout, or an explicit pre-dispatch preparation step) and when, so at-dispatch existence is a guaranteed precondition rather than an accident.

## Scope Of The Problem

- The pre-dispatch existence contract for the `seo-analysis` `deliverable_dir`, including the concrete owning surface and its timing.
- Whatever validation or test coverage is needed to prove at-dispatch existence in the honest (no-fixture) flow.
- Scope is the single observed instance: `seo-analysis`'s `deliverable_dir` and nothing else. The general pattern — any blueprint phase whose first writer expects its output directory to pre-exist — is recorded as a documented observation and a follow-up issue, not implemented here. Sibling `technical-seo-audit` phases such as `seo-review` are out of scope even where they share the shape, and no framework-level rule that auto-creates every declared required `path` input is in scope, because a validator check that satisfies itself checks nothing.

## Recommended Direction

Assign directory establishment to a named surface in the pre-dispatch path — the natural candidates are the framework's spec-bootstrap hook (extending it from the deliverables root to declared phase deliverable directories) or a crawl-to-analysis handoff step that prepares the audit-run directory from `site_slug`. Neither candidate is pre-committed: both stay open and the planning debate selects the owner on evidence. The creation-timing posture is fixed, however, and constrains both candidates equally: create the directory as late as possible while still guaranteeing existence at dispatch, and only for the site actually under audit, rather than eagerly at bootstrap across all declared deliverable directories. Because git does not track empty directories, an aborted run must be able to leave at most one stray empty directory, not a set of them across every workspace. Choose one owner, record why, and keep `deliverable_dir`'s input classification unchanged: the sibling issue's approved planning explicitly forbids `path_class` reclassification and placeholder-artifact creation as resolutions. Prove the contract with the sibling issue's negative evidence inverted: the same unfiltered canonical validation that today reports the missing path must pass with real prior-phase artifacts and no fabricated files.

## Acceptance Criteria

1. A named surface creates the concrete `seo-analysis` `deliverable_dir` before dispatch, and the contract records that owner and its timing.
2. Unfiltered canonical validation admits `seo-analysis` in blueprint mode with both declared subroutines, real prior-phase crawl artifacts, `findings.json` absent, and no fixture fabrication. The real crawl artifacts are a committed crawl output tree captured once from an actual SEO Spider crawl, which is genuine prior-phase output and reruns deterministically without network access or a tool license. A live crawl executed at verification time is excluded as unrepeatable, and a hand-authored crawl tree matching the manifest schema is excluded as fabricated input — fabricated inputs are what hid this defect.
3. The sibling issue `intra-phase-dependency-undispatchable` can resume its blocked companion-dependent acceptance (SEO positive, all-shipped-phase admission, closeout) without modification to its approved plan.

## Constraints And Exclusions

- Do not reclassify `deliverable_dir`'s `path_class` or weaken any input-existence validation.
- Do not create placeholder or fixture artifacts inside the directory; establish the directory only.
- Do not edit the sibling issue's staged W1-W6 implementation or its plan; this issue supplies the external prerequisite only.
- Do not broaden into general output-directory policy for all blueprints beyond what the named contract and its proof require; the general pattern is documented and handed to a follow-up issue, never implemented here.
- Do not add empty-directory cleanup on aborted runs; the late, site-scoped creation posture bounds that residue, and building cleanup machinery expands this issue past the prerequisite it exists to supply.

## Sanitized Evidence Summary

During sibling-issue implementation QA, dispatch admission for a blueprint validation phase failed because its required deliverable directory input did not exist: the preceding crawl phase writes evidence to a different tree, and framework bootstrap creates only the deliverables root. The block record and the sibling planning gate (D8) both establish that the directory has no creating owner and that fixture pre-creation is a forbidden resolution.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/workspaces/seo/blueprints/technical-seo-audit.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md
- .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md
- .claude/hooks/infrastructure/ensure-spec-exists.ts

## Doc/Code Tensions

- `spider-findings-ingest.md` and `spider-findings-triage.md` declare `deliverable_dir` as a required existing `path` input, while `ensure-spec-exists.ts` creates only `.spec/workspaces/<workspace>/deliverables` and no surface creates the audit-run subdirectory — the declared contract has no honoring producer.

Import-time anchor re-resolution (all six seed anchors resolved against live surfaces):

- Confirmed: `spider-findings-ingest.md` `## Inputs` / input table declares `deliverable_dir` as required `type: path`, and `outputs_written` writes `[deliverable_dir]/findings.json`. `spider-findings-triage.md` declares the same required `deliverable_dir` input and writes both `[deliverable_dir]` and `[deliverable_dir]/remediation-plan.md`.
- Confirmed: `technical-seo-audit.md` `### seo-analysis` writes the canonical audit pack to `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`, and no phase step establishes that directory.
- Confirmed: `whole-skill-crawl.md` validation requires `seo/<site-slug>/crawls/<timestamp>/manifest.json` and raw exports under `seo/<site-slug>/crawls/<timestamp>/raw/` — a different tree from the analysis deliverable pack.
- Confirmed: `ensure-spec-exists.ts` `ensureSpecExists` creates `<workspaceSpecRoot>/orchestrator/handoffs`, `<workspaceSpecRoot>/deliverables`, and `<workspaceSpecRoot>/logs`, and nothing beneath the deliverables root.
- New tension found at import: `ensure-spec-exists.ts` `ensureActiveWorkspaceArtifactRoot` creates the workspace manifest's `default_artifact_root` through `resolveInRepo`, and `.claude/workspaces/seo/manifest.yaml` sets `default_artifact_root: seo/`. The hook therefore establishes the repo-root `seo/` crawl tree but not the `.spec` deliverables tree the analysis pack targets, so the two ownership models the seed describes are visible in one function.
- Confirmed: `.claude/docs/reference-index.md` carries no row assigning any surface responsibility for creating a phase's declared deliverable directory.

## Addendum Log

- 2026-08-11: Imported from portable seed report `issues/open/output-directory-preexistence.md`; every seed section moved verbatim and all six seed anchors re-resolved against live surfaces.
- 2026-08-11: Brief grill round 1 sharpened scope to the single `seo-analysis` instance, left the owning-surface choice to the debate while fixing a late site-scoped creation posture, and pinned acceptance evidence to a committed real crawl output tree.
