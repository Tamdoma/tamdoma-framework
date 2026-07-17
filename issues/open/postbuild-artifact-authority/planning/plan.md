# Planning Brief

Seed: `issues/open/postbuild-artifact-authority.md`
Issue root: `issues/open/postbuild-artifact-authority/`

## User Intent Snapshot

Requested change: Make post-deploy verification assert against the artifact that actually shipped, and make the framework declare which artifact its post-build steps are authoritative over.
Outcome sought: The deploy skill's sitemap liveness check passes on both legitimate emitted sitemap shapes by resolving the served shape, fails with a diagnostic naming the real condition, and the build skill's post-build gates either cover the deployed artifact or state that they do not.
Why this matters now: A real deployment halted with `SITEMAP_HOST_MISMATCH` on a successful deploy because the probe hardcodes the post-prune flat filename that a rebuild-from-source platform can never serve; the same authority hole silently voids the noindex-exclusion guarantee on such deployments.
Constraints and exclusions: No hardcoded-filename swap; no 404 tolerance or silent skip; no requirement to commit `dist/`; app-local remediation out of scope.
Decision trigger: Planning must first settle artifact authority (which artifact post-build steps are guaranteed to reach, under which topologies) before the probe and gate fixes are specified.

## Observed Symptom

The deploy skill's `verifyDeployedSitemap` requests a hardcoded `/sitemap.xml` against the deployed origin and halts `SITEMAP_HOST_MISMATCH` on any non-200 (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:314-320`). On a deployment whose platform rebuilds from source, the served sitemap has the index shape (`/sitemap-index.xml` + `/sitemap-0.xml`), `/sitemap.xml` is 404, and the halt names host mismatch for a filename mismatch. The probed flat name is produced only by the framework's own post-build prune, which on a single surviving chunk renames it to `sitemap.xml` and deletes the index (`.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js:121-125`) — a local `dist/` mutation a source rebuild discards.

## Expected Behavior

Post-deploy verification resolves the served sitemap shape (flat or index) from the deployed origin and verifies the URLs it actually references, without hardcoding either filename. A failing check reports the condition that actually failed. The framework declares whether post-build `dist/` mutations are preserved by each supported deploy topology, and any gate whose subject is not the deployed artifact either states that limit or is re-scoped.

## Violated Intent

A deploy liveness check exists to prove that what is live is correct; this one proves the live artifact matches a local-only post-processing shape the deploy path may structurally not preserve. The build skill's `SITEMAP_NOINDEX_LISTED` gate carries the same defect with higher stakes: it verifies the pruned local `dist/`, which on rebuild-from-source deployments is not what ships, so the documented noindex-exclusion guarantee (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md:239-249`) and the enforced one cover different artifacts.

## Broken Systemic Contract

There is no shared contract for which artifact is authoritative between the skill that builds and post-processes and the skill that verifies what is live. The build skill treats local `dist/` as the artifact and mutates it post-build; the deploy skill treats the remote origin as the artifact but asserts the local post-mutation shape against it. Underneath sits an undeclared deployment-topology assumption: post-build `dist/` mutation is load-bearing only when the mutated `dist/` is what ships; under rebuild-from-source it is inert by construction. Because the emitted shape is conditional (flat after a collapsing prune, index otherwise), no single hardcoded probe name is correct — swapping names relocates the failure instead of removing it.

## Scope

- The deploy skill's hardcoded sitemap path in `verifyDeployedSitemap` and its use of `SITEMAP_HOST_MISMATCH` for non-host conditions (missing file, empty sitemap, malformed entry).
- The build skill's post-build `dist/` mutations (the prune, including its single-chunk collapse) and their inertness under rebuild-from-source deployments.
- The build skill's post-build verification gates (`SITEMAP_NOINDEX_LISTED`, `sitemap-shape`) asserting against an artifact that may not be the deployed one.
- The absence of any declared deployment topology distinguishing upload-local-dist from rebuild-from-source.
- Operator-locked width: the authority declaration covers every post-build `dist/` mutation in the build skill lane, enumerated and classified as topology-sensitive or not, not only the sitemap prune.

## Non-Goals

- No hardcoded swap of `/sitemap.xml` for `/sitemap-index.xml` — correct only for one topology, breaks the other.
- No probe tolerance of 404, no skip-on-missing, no silent fallback — the check must still fail loudly, just for the right reason.
- No requirement that consumers commit `dist/` — a consumer deployment choice, not a framework contract.
- App-local remediation, including any one consumer's build-platform choice, is out of scope.

## Deliverables

- A settled artifact-authority position: which artifact the framework's post-build steps are guaranteed to reach, per supported topology, declared where deploy and build skills can both honor it.
- A shape-resolving deploy sitemap probe with condition-accurate halt diagnostics.
- Re-scoped or limit-stating post-build gates for the noindex-exclusion guarantee.
- Planning decision record for each fork in `## Decision Framing`.

## Inputs Reviewed

- Seed report: `issues/open/postbuild-artifact-authority.md` (imported; path recorded as lifecycle `seed_path`).
- Live surfaces: `deploy-core.ts` probe, `prune-sitemap-noindex.js`, `verification-gates.md`, `seo-structured-data.md`, `package.json` verification chain.
- Configured grounding: `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`.

## Findings

- Probe contract confirmed live: hardcoded `/sitemap.xml`, all four failure branches halt `SITEMAP_HOST_MISMATCH` including plain non-200 (`deploy-core.ts:314-345`).
- Prune collapse confirmed live: single remaining chunk is renamed to `sitemap.xml` and the index deleted, unconditionally (`prune-sitemap-noindex.js:121-125`); the script's own fixtures model both flat and index shapes.
- Gate confirmed live: `SITEMAP_NOINDEX_LISTED` remediation is to re-run the prune against local `dist/` (`verification-gates.md:335`); `sitemap-shape` expects one flat `dist/sitemap.xml` for below-limit builds (`verification-gates.md:142`).
- The deploy skill's own lane ships via `npx wrangler deploy` of the local project (`deploy-core.ts:517`) — an upload-local-assets topology under which the prune IS preserved. Rebuild-from-source arises when a consumer deploys through a git-connected platform outside this lane, yet the probe is the shared verification surface. See `## Doc/Code Tensions`.
- `package.json` registers `test:sitemap-shape` in `framework:verify`, so the framework's own verification chain already models the two-shape reality the probe ignores.

## Recommended Direction

Settle during planning; the seed marks this as not decided.

1. Settle artifact authority first — it is the root; the sitemap path is downstream.
2. Make deployment topology explicit; if a deployment rebuilds from source, post-build mutations cannot be part of the shipped contract — either say so or move the transformation into the build itself (for example a config-level sitemap filter that a rebuild reproduces).
3. Only then fix the probe: discover the served sitemap shape (index or flat) and verify the URLs it actually references.
4. Correct the diagnostic so a missing filename is not reported as a host mismatch.
5. Re-scope the post-build gates to the artifact whose correctness they claim.

## Decision Framing

Operator-locked at the planning grill (settled; consultants do not re-open):

- Diagnostic taxonomy (was Fork C): split `SITEMAP_HOST_MISMATCH` into condition-accurate halt codes (for example missing / empty / malformed / host-mismatch). New halt-code names are an accepted contract-surface change; anything keying on the old code for non-host failures must adjust.
- Authority-declaration scope width: full post-build enumeration. The authority contract is stated generally, and every post-build `dist/` mutation in the build skill lane is enumerated and classified as topology-sensitive or not — not just the sitemap prune.

Open forks for the consultants' independent positions:

- Fork A — Topology support posture: does the framework declare and support both upload-local-dist and rebuild-from-source topologies (with behavior gated on the declaration), or claim only its own wrangler upload lane and document the rebuild-from-source limit? The operator explicitly deferred this to the consultants.
- Fork B — Prune fate: keep the noindex prune as a post-build `dist/` mutation with declared topology limits, or move the noindex exclusion into the build itself (config-level sitemap filter) so any rebuild reproduces it? Note the tension: `seo-structured-data.md:243-247` currently forbids hand-editing `sitemap({ filter })` and designates the prune as the contract path. The operator explicitly deferred this to the consultants.
- Fork D — Probe resolution mechanics: how the probe discovers the served shape (try flat then index; fetch index first; read robots.txt Sitemap line) and how deep it verifies (index → chunks → loc entries).

## Detailed Checklist

- [ ] Workstream 1 — Artifact authority contract
  - [ ] Decide Fork A and record where the topology declaration lives (deploy config, project deploy config schema, or docs-only limit statement).
  - [ ] Enumerate every post-build `dist/` mutation in the build skill lane and classify each as topology-sensitive or not.
  - [ ] Declare, per supported topology, whether post-build mutations reach the deployed artifact.
- [ ] Workstream 2 — Deploy probe fix
  - [ ] Decide Fork D resolution mechanics.
  - [ ] Probe resolves served shape without hardcoding either filename; verifies loc entries of the resolved artifact (index: verify referenced chunks).
  - [ ] Apply the operator-locked halt-code split: each failure branch halts with a condition-accurate code; missing file is never reported as host mismatch; check for and adjust anything keying on `SITEMAP_HOST_MISMATCH` for non-host conditions.
  - [ ] Preserve loud failure: absent sitemap in every probed shape still halts.
- [ ] Workstream 3 — Gate re-scoping
  - [ ] Decide Fork B for the noindex-exclusion guarantee.
  - [ ] `SITEMAP_NOINDEX_LISTED` gate either covers the deployed artifact or states its local-`dist/`-only limit.
  - [ ] Reconcile `seo-structured-data.md` contract prose with the settled prune fate.
- [ ] Verification and regression
  - [ ] Probe passes against both emitted shapes in test fixtures (flat and index) without filename hardcoding.
  - [ ] Existing prune self-test fixtures (`flat-prune`, `flat-noop`, `multifile-prune`, `multifile-collapse`) keep passing or are updated coherently with the settled prune fate.
  - [ ] `sitemap-shape` gate expectations remain consistent with whatever shape contract is settled.
  - [ ] `bun run framework:verify` chain stays green.
- [ ] Preservation constraints
  - [ ] Upload-local-dist deployments (the skill's own wrangler lane) keep passing verification after the fix.
  - [ ] Host-mismatch detection itself must not weaken: a genuinely wrong canonical host still halts.

## Acceptance Criteria

- [ ] Deploy liveness verification passes against both emitted sitemap shapes without hardcoding either filename.
- [ ] Verification resolves the served sitemap from the deployed origin rather than assuming a local post-processing result.
- [ ] A failing sitemap check halts with a distinct condition-accurate code for the condition that actually failed; a missing file is not reported as a host mismatch (operator-locked: split codes, not a single code with detail fields).
- [ ] The framework declares whether post-build `dist/` mutations are preserved by each supported deploy topology, with every post-build `dist/` mutation in the build skill lane enumerated and classified (operator-locked: full enumeration, not sitemap-lane-only).
- [ ] A post-build gate whose subject is not the deployed artifact either states that limit or is re-scoped to the deployed artifact.
- [ ] The noindex-exclusion guarantee holds for the deployed sitemap, not only for a local build output.

## Constraints And Exclusions

- Do not fix by swapping the hardcoded `/sitemap.xml` for a hardcoded `/sitemap-index.xml`; consumers carrying that swap as a local patch are working around the symptom and it must not be adopted upstream.
- Do not make the probe tolerate a 404, skip on missing sitemap, or fall back silently.
- Do not resolve by requiring `dist/` to be committed.
- App-local remediation is out of scope.

## Done Means

The deploy sitemap probe verifies whatever sitemap shape the origin actually serves and names the real failure when it halts; the framework states, per topology, whether post-build mutations ship; and no post-build gate claims assurance about an artifact it does not inspect.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; consulted for build/deploy skill rows (partial: rows matching the two skills and sitemap surfaces; unrelated skill rows omitted).
- `.claude/docs/llm-context.md` - vocabulary source for skill scoping, zones, and issue lifecycle terms.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live probe contract and halt diagnostic; also establishes the skill's own upload-via-wrangler deploy lane.
- `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js` - live prune mutation, single-chunk collapse, and two-shape fixture model.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - post-build gate registration and `SITEMAP_NOINDEX_LISTED` remediation lane.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` - documented noindex-exclusion contract and the prohibition on hand-editing `sitemap({ filter })`.
- `package.json` - `test:sitemap-shape` registration in the `framework:verify` chain.

## Doc/Code Tensions

- Seed-inherited, re-confirmed: the framework's prune script and sitemap-shape self-test both model two legitimate emitted shapes while the deploy probe hardcodes one (`deploy-core.ts:314` confirmed; `prune-sitemap-noindex.js:121-125` confirmed).
- Seed-inherited, re-confirmed: `seo-structured-data.md:239-249` documents noindex pages absent from the sitemap and gates on it post-build; on rebuild-from-source the gate's subject is discarded before shipping, so documented and enforced guarantees cover different artifacts.
- Newly observed at import: the seed states "the framework supports both topologies", but the deploy skill's own lane ships local assets via `npx wrangler deploy` (`deploy-core.ts:517`) — under that lane the prune IS preserved. Rebuild-from-source is a consumer-side platform behavior the framework nowhere declares or excludes; whether it is a supported topology is Fork A, not an established fact.
- Newly observed at import: seed direction 2 suggests expressing the sitemap filter at config level, while `seo-structured-data.md:243-247` forbids hand-editing `sitemap({ filter })` and designates the prune as the contract path. Fork B must reconcile the doc, not silently contradict it.
- Terminology resolved per seed grounding: the defect is post-build artifact authority, not "the wrong sitemap URL".

## Addendum Log

- 2026-07-17: Imported from portable seed `issues/open/postbuild-artifact-authority.md`; single-issue import (workstreams are acceptance-coupled through the Fork A authority decision, so no series split).
- 2026-07-17: Planning grill round 1 — operator locked the halt-code split and full post-build enumeration, and deferred topology posture and prune fate to the consultants.
