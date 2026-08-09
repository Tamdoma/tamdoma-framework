# Planning Brief: output-directory-preexistence

## User Intent Snapshot

**Requested change** — Give the `technical-seo-audit` blueprint phase `seo-analysis` a named surface that creates its required `deliverable_dir` before dispatch, so the phase is dispatchable against real prior-phase artifacts without fixture fabrication.

**Outcome sought** — At `seo-analysis` dispatch, `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` exists as the product of a named owning surface in the preceding pipeline. The resolver-then-validator sequence admits the phase with real crawl artifacts present, `findings.json` absent, and no pre-created fixture.

**Why this matters now** — This issue is the companion resolution of block `cc173602-0c7c-48ff-b3d8-76ee74688411` on `intra-phase-dependency-undispatchable`. That sibling issue is staged at `I-ready` with its companion-dependent acceptance (real SEO end-to-end case, all-shipped-phase admission property, W7 closeout) explicitly blocked until this contract lands. Its planning gate D8 resolved negatively and forbids fixture pre-creation as a resolution.

**Constraints and exclusions**

- Do not reclassify `deliverable_dir`'s `path_class` or weaken any input-existence validation.
- Do not create placeholder or fixture artifacts inside the directory; establish the directory only.
- Do not edit the sibling issue's staged W1-W6 implementation or its plan; this issue supplies the external prerequisite only.
- Do not broaden into general output-directory policy for all blueprints beyond what the named contract and its proof require.

**Decision trigger** — Planning must name exactly one owning surface for directory establishment, record why it beats the rejected candidates, and define a proof shape that is honest under the repository's tracking rules.

## Scope

- The pre-dispatch existence contract for the `seo-analysis` `deliverable_dir`, including the concrete owning surface and its timing.
- Whatever validation or test coverage is needed to prove at-dispatch existence in the honest (no-fixture) flow.

## Non-Goals

- A general framework-wide policy that every declared `outputs.deliverable_dir` is materialized before dispatch, beyond what this named contract and its proof require.
- Reclassifying `deliverable_dir` as `path_class: workspace-artifact-root`, which would skip the existence check rather than satisfy it.
- Removing `deliverable_dir` from either subroutine's required input set.
- Any change to `intra-phase-dependency-undispatchable`'s production surfaces (`validate-handoff-schema.ts`, `handoff-resolver.ts`) or its plan.

## Observed Symptom

Both `seo-analysis` subroutines declare `deliverable_dir` as a required, unclassed `type: path` input (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` frontmatter `inputs.required`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` frontmatter `inputs.required`). Its concrete value is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `### seo-analysis`).

No surface creates that directory before dispatch:

- The preceding crawl phase writes raw evidence under `seo/<site-slug>/crawls/<timestamp>/` plus `latest.json` (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `### C2. Verify Crawl Outputs`).
- The framework bootstrap hook creates only the workspace `deliverables` root and the manifest-declared artifact root (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `ensureSpecExists`/`ensureActiveWorkspaceArtifactRoot`).

Unclassed path inputs take an on-disk existence check (`.claude/hooks/validation/validate-handoff-schema.ts`, `validatePathInput`), so `deliverable_dir` reports as a blocking missing path and `seo-analysis` cannot be dispatched.

## Violated Intent

A phase input contract that names a required existing path implies an upstream owner is responsible for producing it. Declaring `deliverable_dir` required-and-existing while no phase, hook, or skill step creates it makes the contract unsatisfiable in honest runs and satisfiable only by fixture fabrication.

## Broken Systemic Contract

Every required `path`-typed input of a dispatchable phase must have a named creating owner that runs before dispatch. For `seo-analysis`, the contract must state which surface establishes the audit-run directory and when, so at-dispatch existence is a guaranteed precondition rather than an accident.

## Why This Is Systemic

The blueprint pipeline has a structural gap between two ownership models: crawl evidence lands under the workspace artifact root while the analysis deliverable pack lands under the workspace `.spec` deliverables tree, and no contract assigns any surface the duty of establishing the deliverable directory between those phases. `seo-analysis` is the first observed instance, proven by sibling-issue QA running unfiltered canonical validation against real artifacts.

## Candidate Owners Carried From The Seed

1. **Framework spec-bootstrap hook** — extend `ensure-spec-exists.ts` from the deliverables root to declared phase deliverable directories.
2. **Crawl-to-analysis handoff step** — a crawl-phase closeout that prepares the audit-run directory from `site_slug`.
3. **Explicit pre-dispatch preparation step** — a distinct step between crawl and analysis.

Planning must choose exactly one and record why.

## Deliverables

- One named owning surface, implemented, that creates the concrete `seo-analysis` `deliverable_dir` before dispatch.
- Contract prose recording that owner and its timing on the surfaces that carry the phase contract.
- Verification proving at-dispatch existence in the honest flow, compatible with the repository's tracking rules.

## Dependencies

- `intra-phase-dependency-undispatchable` (staged at `I-ready`) consumes this contract. Its W4 companion-dependent case, its all-shipped-phase admission property, and its W7 closeout unblock only after this lands.
- Its declared scope excludes the SEO skill subroutines, the blueprint `phases:` block, and `ensure-spec-exists.ts`, so the surfaces this issue is likely to touch are disjoint from the sibling's, except the shared mechanical surfaces `.claude/docs/reference-index.md` and `.claude/hooks/checksums.json`.

## Decision Gates And Open Questions

- **G1 — Owner selection.** Which surface owns directory establishment, and at what point in the pipeline?
- **G2 — Scope boundary.** May the fix touch framework hook infrastructure, or must the owner live inside the SEO workspace/skill/integration surfaces?
- **G3 — Proof shape.** `.spec/` is untracked by rule, so the directory can never be a committed fixture. What counts as an honest proof of at-dispatch existence?

## Acceptance Criteria

1. A named surface creates the concrete `seo-analysis` `deliverable_dir` before dispatch, and the contract records that owner and its timing.
2. Unfiltered canonical validation admits `seo-analysis` in blueprint mode with both declared subroutines, real prior-phase crawl artifacts, `findings.json` absent, and no fixture fabrication.
3. The sibling issue `intra-phase-dependency-undispatchable` can resume its blocked companion-dependent acceptance (SEO positive, all-shipped-phase admission, closeout) without modification to its approved plan.

## Done Means

The `seo-analysis` phase dispatches against real prior-phase artifacts; the owning surface and its timing are written into the phase contract; the proof runs non-interactively and fails if the owning surface is reverted.

## Inputs Reviewed

- `issues/open/output-directory-preexistence.md` — the imported seed report.
- The live grounding surfaces listed under `## Grounding Anchors`.
- `issues/open/intra-phase-dependency-undispatchable/implementation/plan.md` — sibling scope, non-goals, D8 finding, and companion-dependent staging boundary.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; first lookup surface for framework file ownership.
- `.claude/docs/input-manifests.md` - vocabulary source for `type: path`, `path_class`, unclassed-path existence validation, and `verified_inputs`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - declares the `seo-analysis` phase, its two subroutines, and the concrete deliverable directory path.
- `.claude/workspaces/seo/manifest.yaml` - declares `default_artifact_root: seo/` and `default_planning_root: .spec/workspaces/seo/`, the two roots the gap sits between.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` - declares `deliverable_dir` required and writes `findings.json` into it.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` - declares `deliverable_dir` required and also declares the directory itself as an `outputs_written` entry.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` - the preceding phase; establishes what the crawl actually produces.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - the framework bootstrap surface that today creates the workspace deliverables root and artifact root.
- `.claude/hooks/validation/validate-handoff-schema.ts` - carries the unclassed-path existence check that makes the contract unsatisfiable.
- `integrations/seo-spider/shared.ts` - the deterministic crawl code surface holding `siteSlugFromUrl`, `getSeoSiteArtifactRoot`, and crawl finalization.
- `.gitignore` - records that `.spec/` is consumer-owned runtime state the framework repo tracks nothing under.

## Doc/Code Tensions

- Confirmed from the seed: `spider-findings-ingest.md` and `spider-findings-triage.md` declare `deliverable_dir` as a required existing unclassed `path` input, while `ensure-spec-exists.ts` creates only `.spec/workspaces/<workspace>/deliverables` plus the manifest `default_artifact_root`, and `whole-skill-crawl.md` verifies only `latest.json`, `manifest.json`, and `raw/` under the artifact root. The declared contract has no honoring producer.
- `.claude/docs/input-manifests.md` `### Path Classes` says `deliverable_path` and `deliverable_dir` "may use the active named root without a caller-authored class field." That sentence governs **output** validation. The same key name as an **input** still takes the unclassed on-disk existence check in `validate-handoff-schema.ts` `validatePathInput`. One key name, two opposite validation regimes, documented in a way that reads as one rule.
- `spider-findings-triage.md` `outputs_written` declares `[deliverable_dir]` itself as a shared-ownership output of the phase's **second** subroutine, while the phase's **first** subroutine requires that same directory to already exist. The directory is modelled as both a product and a precondition of the same phase.
- `.gitignore` ignores `.spec/` with an explicit rule that the framework repo tracks nothing under it. The target directory therefore cannot be satisfied by a committed fixture under any policy, so "no fixture fabrication" is a repository fact here, not only a sibling-issue preference.
- `.claude/workspaces/seo/manifest.yaml` sets `default_artifact_root: seo/`, and `ensureActiveWorkspaceArtifactRoot` creates it, but `seo/` does not exist in the current working tree. Even the crawl root is established lazily at runtime, so no part of this pipeline can be proven from committed state alone.
- Index drift: `.claude/hooks/infrastructure/ensure-spec-exists.ts` sits inside the configured indexed scope `.claude/hooks/` but has no row of its own in `.claude/docs/reference-index.md`; it appears only in other rows' related-surface lists.
- Index drift: the `.claude/skills/test-audit-technical-seo/` row in `.claude/docs/reference-index.md` describes only crawl and redirect-inventory behavior and does not mention the `validation/spider-findings-*` partition or the audit deliverable pack, which the blueprint row does describe.

## Detailed Checklist

Populated at planning synthesis from both consultant positions.

## Addendum Log

- 2026-08-07 — Imported from the portable seed `issues/open/output-directory-preexistence.md`. Inherited grounding anchors re-resolved against live surfaces; the seed's single tension confirmed and six further tensions recorded, including the untracked-`.spec/` fact that constrains every proof shape.
- 2026-08-07 — Operator scope lock (G2): the owning surface must live inside the SEO workspace, skill, or integration surfaces. Framework hook infrastructure (`ensure-spec-exists.ts`, `handoff-resolver.ts`) is out of scope for this issue.
- 2026-08-07 — Operator scope lock (G3, proof shape): acceptance is proven by an automated, non-interactive test that invokes the production directory-creating surface and then runs canonical validation. The test must fail if that surface is reverted. A manual live run is not required.
- 2026-08-07 — Operator scope lock (G3, crawl inputs): "real prior-phase crawl artifacts" means the crawl tree is produced by driving the integration's real crawl-writing code path with recorded crawl data. A live Screaming Frog crawl is not required, and a hand-written crawl tree in test setup is not acceptable.
