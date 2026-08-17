# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the `satellite-network` ledger's per-site `artifact_root` — and every consumer that reads deliverables through it (status report, Cloudflare deploy, status-and-drip) — agree with the location where the blueprint's producer phases actually write deliverables, so the network can be observed and deployed without manual file copying or throwaway ledger patches.

**Outcome sought:** For every satellite site, the path recorded in `ledger.artifact_root` resolves to the same on-disk directory that `per-site-build`/`per-site-dom-anonymize`/`per-site-audit` populated. A consumer that reads `<artifact_root>/07-build/dist` or `<artifact_root>/08-audit/...` finds the real artifact.

**Why this matters now:** A fully built, anonymized, and audited network (10/10 audit `pass`) cannot reach its go-live phases. The pre-approval status report can only render after files are hand-copied into an empty scaffold, and the deploy phase would publish nothing because the build output is not where the ledger says it is.

## Observed Symptom

The blueprint's producer phases write deliverables to the framework-documented **workspace-deliverables root** — `.spec/workspaces/<ws>/deliverables/seo/satellite-network/<network_id>/site-N/` (framework-overview.md: "Workspace Deliverables — `.spec/workspaces/<name>/deliverables/`"; llm-context.md same). That is where the real `07-build/dist`, `08-audit`, and `06-images` live.

The consumer contract points at a different, repo-root location that the producers never populate:

- `ledger.schema.json` pins per-site `artifact_root` to `^seo/satellite-network/[a-z0-9][a-z0-9-]*/site-[1-9][0-9]*$` — a **repo-root-relative** string that structurally forbids the `.spec/workspaces/<ws>/deliverables/` prefix. The correct location cannot even be recorded in the ledger.
- The ledger's stored values are therefore `seo/satellite-network/<id>/site-N`, and that repo-root directory is an empty scaffold with zero `dist`/`index.html`.
- `cast-satellite-status-report` reads audit via `join(site.artifact_root, '08-audit', 'deploy-readiness.json')` — **raw**, not through the shared `resolveRepoPathField` resolver — so it reads straight from the empty repo-root path and finds nothing.
- `dev-cf-pages-deploy` (satellite mode) treats `07-build/dist/` under its `path_class: workspace-artifact-root` input as immutable input; at the canonical repo-root location that directory is empty, so a deploy would publish nothing.
- `network-status-and-drip` reads the same ledger and reproduces the same miss.

Concrete trace (one site's audit record): audit writes `deploy-readiness.json` (`pass`) under `.spec/.../deliverables/seo/satellite-network/<id>/site-4/08-audit/`; the ledger says `artifact_root: "seo/satellite-network/<id>/site-4"`; the status renderer joins that with `08-audit/deploy-readiness.json` and looks under repo-root `seo/.../site-4/08-audit/` — an empty July scaffold. That is the exact failure point.

## Expected Behavior

`ledger.artifact_root` must denote a path that resolves to the directory the producers actually wrote. Either the schema pattern and the consumers accept the workspace-deliverables form, or a single shared resolution rule expands the stored `artifact_root` through the active workspace's deliverable base before any consumer joins onto it — but the recorded pointer and the real deliverable must coincide. Producing a status report or a deploy must not require copying files or patching a throwaway ledger.

## Violated Intent

- The ledger is the single source of truth for where each site's artifacts live; instead its `artifact_root` names a location the framework's own producer convention never writes to.
- A network that passes every per-site audit and the network comparison is meant to be deployable; here "audit-green" and "deployable" are disconnected because the deploy consumer reads a different location than the audit producer wrote.
- Consumers are meant to resolve deliverable paths through one shared vocabulary; `gather-network-state` bypasses the shared resolver entirely and joins `artifact_root` raw, so even a resolver-level fix would not reach it.

## Why This Is Systemic

The defect lives in shared, framework-authored contracts — the satellite-network `ledger.schema.json`, the ledger-writing producer path, and the consumer skills' read paths — not in any one network. Every satellite network built under the documented workspace-deliverables convention reproduces it by construction: the schema forbids recording the real location, and `cast-satellite-status-report` / `dev-cf-pages-deploy` / `network-status-and-drip` all read `artifact_root` as their deliverable base. Because the schema pin and the producer output location were authored to different roots, the mismatch surfaces only at the observability/deploy phases, long after the artifacts were correctly produced. No operator input sets these paths.

This is a distinct facet from the already-seeded `anonymize-artifact-root-path-contract` issue. That issue concerns the `path_class: workspace-artifact-root` **handoff-input** vocabulary disagreement between `validate-handoff-schema` and the runtime `resolveRepoPathField`. This issue concerns the **ledger-stored** `artifact_root` pattern and consumers that read it **raw** (outside `resolveRepoPathField`). A resolver fix for the sibling issue would not repair `gather-network-state`'s raw `join`, nor relax the ledger schema pattern. The two are siblings under one root cause — the framework lacks a single coherent location contract for satellite deliverables (repo-root `seo/…` vs `.spec/workspaces/<ws>/deliverables/seo/…`) — and should be planned in lockstep.

## Broken Systemic Contract

The ledger `artifact_root` contract promises that the recorded path locates a site's real, on-disk deliverables for every downstream consumer. That promise is broken: the schema admits only a repo-root form that the producers never populate, so the recorded pointer is guaranteed to miss the actual deliverable, and consumers reading it raw inherit the miss with no shared expansion rule to rescue them.

## Scope Of The Problem

In scope (systemic):
- The `artifact_root` pattern in the satellite-network `ledger.schema.json`.
- The ledger-writing step that stamps `artifact_root` at network foundation.
- The deliverable-base read paths in `cast-satellite-status-report` (raw `join` on `artifact_root`), `dev-cf-pages-deploy` (satellite `07-build/dist` input), and `network-status-and-drip`.
- The relationship of all of the above to the framework's documented workspace-deliverables root.

Out of scope (excluded, see Constraints):
- One-off local remediation performed on network `fredericksburg-hvac-2026-q3` (hand-copying audit files to the repo-root scaffold; the ledger `site_type` reconciliation; any throwaway patched-ledger render).
- The sibling `path_class: workspace-artifact-root` validator/resolver disagreement already captured in `anonymize-artifact-root-path-contract`.
- The separate operator-design-system provisioning gap (see Constraints).

## Recommended Direction

Pick one coherent location contract and make schema, producer, and all consumers honor it. Candidate directions (to be decided in planning, not here):

1. **Adopt the workspace-deliverables root as canonical:** relax the `ledger.schema.json` `artifact_root` pattern to the `.spec/workspaces/<ws>/deliverables/seo/satellite-network/<id>/site-N` form, update the ledger writer, and update every consumer's deliverable-base read to match.
2. **Keep a portable `artifact_root` string + one shared expansion rule:** store a root-relative `seo/satellite-network/<id>/site-N` and require *every* consumer (including `gather-network-state`) to expand it through the active workspace's deliverable base via one shared helper, eliminating raw `join` on the stored value.
3. **Materialize/mirror producer output at the canonical repo-root location** so the recorded `artifact_root` is literally correct end-to-end (note: repo-root `seo/` is not git-ignored, which reintroduces a deliverables-tracking decision).

Plan this in lockstep with `anonymize-artifact-root-path-contract` since both derive from the same root-cause location split.

## Acceptance Criteria

- For any satellite network, `ledger.artifact_root` for each site resolves (by whatever single rule is chosen) to the directory the producers wrote.
- `cast-satellite-status-report` renders STATUS.html reading real audit artifacts with no manual file copy and no patched/throwaway ledger.
- `dev-cf-pages-deploy` (satellite mode) locates a non-empty `07-build/dist` for every site from the ledger alone.
- `network-status-and-drip` reads the same real artifacts.
- No consumer reads `artifact_root` through a vocabulary the schema/producer cannot guarantee (no raw `join` on an unexpanded pointer unless the stored value is already concrete).
- A framework test asserts producer-write location and consumer-read location coincide for a fixture network.

## Constraints And Exclusions

- Do not weaken any audit/deploy gate to make paths "work"; fix the location contract, not the checks.
- Do not fold in the sibling `path_class: workspace-artifact-root` validator/resolver issue; cross-reference and co-plan it instead.
- **Adjacent, separately-seedable gap (excluded here):** `cast-satellite-status-report` defaults its operator design-system root to `.claude/shared/design-systems/_operator/`, which the framework does not ship or auto-seed, so a worker had to bootstrap a minimal DS there. This is a provisioning gap, not a deliverable-location gap; seed it on its own if desired.
- Preserve the documented meaning of "Workspace Deliverables" (`.spec/workspaces/<name>/deliverables/`); any repo-root materialization must not silently contradict that convention or the operator's deliverables-tracking choice.

## Sanitized Evidence Summary

A satellite network's producer phases wrote deliverables to the framework's documented workspace-deliverables root, but the ledger schema admits only a repo-root `artifact_root` string the producers never populate, and the status/deploy/drip consumers read that stored pointer (one of them raw, outside the shared resolver) as their deliverable base — so audit-green artifacts are invisible to observability and deploy until files are hand-copied. The failure is in the shared location contract between ledger schema, producer, and consumers, reproducible on every satellite network.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json
- .claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts
- .claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts
- .claude/skills/dev-cf-pages-deploy/SKILL.md
- .claude/workspaces/seo/blueprints/satellite-network.md
- .claude/docs/framework-overview.md
- .claude/docs/llm-context.md
- issues/open/anonymize-artifact-root-path-contract.md

## Doc/Code Tensions

- `framework-overview.md`/`llm-context.md` document workspace deliverables at `.spec/workspaces/<name>/deliverables/`, but `ledger.schema.json`'s `artifact_root` pattern (`^seo/satellite-network/…/site-N`) forbids that prefix — the documented deliverable location and the ledger's recordable location are mutually exclusive.
- `dev-cf-pages-deploy` input `path_class: workspace-artifact-root` and `cast-satellite-status-report`'s raw `join(site.artifact_root, …)` assume the repo-root form; neither reconciles with the workspace-deliverables convention the producers follow.
