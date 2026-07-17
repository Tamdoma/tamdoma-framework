# Seeded Framework Issue

## User Intent Snapshot

An operator deployed a static site through the framework's build and deploy
skills. The deploy skill's post-deploy liveness probe requested a sitemap path
that cannot exist on that deployment and halted a successful deploy. The
operator wants the deploy verification to check the artifact that actually
shipped.

## Observed Symptom

The deploy skill's sitemap liveness check requests `/sitemap.xml` against the
deployed origin and halts with a host-mismatch diagnostic when it does not
return 200.

On a deployment whose remote build platform rebuilds from source, the deployed
sitemap is the index shape — `/sitemap-index.xml` referencing `/sitemap-0.xml`.
`/sitemap.xml` returns 404. The probe therefore cannot pass, and the halt
diagnostic (`SITEMAP_HOST_MISMATCH`) names the wrong cause: the host is correct
and the sitemap is present and well-formed. Only the filename the probe assumed
is absent.

The assumed name is not arbitrary. The framework's own post-build sitemap prune
step **produces** it: when pruning leaves a single chunk, it renames that chunk
to `sitemap.xml` and deletes the index. For any site small enough to emit one
chunk, that collapse is unconditional. So the probe is checking for the
post-prune shape.

The deployed artifact never has that shape, because the prune never runs on it.
The prune is a post-build mutation of the local `dist/` directory. The build
output is not committed, so the remote platform rebuilds from source with a
plain framework build. That rebuild reproduces the source, not the local
`dist/`, and every post-build mutation applied locally is discarded.

Both skills are individually self-consistent. Together they disagree about which
artifact is authoritative.

## Expected Behavior

Post-deploy verification asserts against the artifact that was actually served,
resolving its real shape rather than assuming one of several shapes the build
pipeline can produce. When verification fails, the diagnostic names the
condition that actually failed.

More fundamentally: whatever the framework does to a built artifact is either
reflected in what ships, or the framework does not claim it ships.

## Violated Framework Intent

A deploy liveness check exists to prove that what is live is correct. This one
proves that what is live matches a local-only post-processing step that the
deploy path structurally cannot preserve. It asserts a property of the wrong
artifact, so a pass would be as uninformative as the failure.

The build skill's post-build gates carry the same defect in a more consequential
form. Its `SITEMAP_NOINDEX_LISTED` gate verifies that noindex pages are absent
from the sitemap — checking the pruned local `dist/`. On a rebuild-from-source
deployment, the pruned `dist/` is not what ships. The gate can pass while the
deployed sitemap still lists every page the prune removed. A verification gate
that inspects an artifact the deploy discards provides assurance it has not
earned.

## Why This Is Framework-Owned

Reproduction needs only the framework's build skill, its deploy skill, and any
static site whose sitemap emits a single chunk on a platform that rebuilds from
source. The conflict is entirely between two framework skills' assumptions about
artifact authority. No consumer-app internals participate; the consumer's site
is merely where the two assumptions met.

## Broken Systemic Contract

There is no shared contract for **which artifact is authoritative** between the
skill that builds and post-processes, and the skill that verifies what is live.

The build skill treats local `dist/` as the artifact and mutates it after the
build. The deploy skill treats the remote origin as the artifact but asserts the
local post-mutation shape against it. Neither declares its assumption, so
nothing detects the contradiction. The sitemap filename is where it surfaced;
it is not the substance of the defect.

Underneath sits an undeclared deployment-topology assumption. Post-build `dist/`
mutation is only meaningful when the mutated `dist/` is what gets uploaded. When
the platform rebuilds from source, post-build mutation is inert by construction.
The framework supports both topologies and distinguishes neither, so a step that
is load-bearing under one is silently a no-op under the other.

The probe's hardcoded filename is the visible symptom of that hole. Because the
emitted shape is conditional — flat after a collapsing prune, index otherwise —
no single hardcoded name is correct. Replacing one hardcoded name with the other
would move the failure to the other topology rather than remove it.

## Scope Of The Framework Problem

- The deploy skill's hardcoded sitemap path in its liveness probe.
- The halt diagnostic, which reports host mismatch for a filename mismatch.
- The build skill's post-build `dist/` mutations, which are inert on
  rebuild-from-source deployments.
- The build skill's post-build verification gates, which assert against an
  artifact that may not be the deployed one.
- The absence of any declared deployment topology distinguishing
  upload-local-dist from rebuild-from-source.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Settle artifact authority first. It is the root; the sitemap path is
   downstream of it. Decide whether the framework's post-build steps are
   guaranteed to reach the deployed artifact, and under which topologies.
2. Make the topology explicit. If a deployment rebuilds from source, the build
   skill's post-build mutations cannot be part of the shipped contract, and the
   framework should either say so or move those transformations into the build
   itself — for example expressing the sitemap filter at config level, where a
   rebuild reproduces it — rather than as a post-hoc `dist/` edit.
3. Only then fix the probe, and resolve rather than assume: discover the served
   sitemap (index or flat) and verify the URLs it actually references. Do not
   substitute the other hardcoded name.
4. Correct the diagnostic so a missing filename is not reported as a host
   mismatch. The current message sends operators to investigate canonical-host
   configuration for a fault that has nothing to do with the host.
5. Re-scope the post-build gates to the artifact whose correctness they claim.

## Acceptance Criteria

- [ ] Deploy liveness verification passes against both emitted sitemap shapes without hardcoding either filename.
- [ ] Verification resolves the served sitemap from the deployed origin rather than assuming a local post-processing result.
- [ ] A failing sitemap check reports the condition that actually failed; a missing file is not reported as a host mismatch.
- [ ] The framework declares whether post-build `dist/` mutations are preserved by each supported deploy topology.
- [ ] A post-build gate whose subject is not the deployed artifact either states that limit or is re-scoped to the deployed artifact.
- [ ] The noindex-exclusion guarantee holds for the deployed sitemap, not only for a local build output.

## Constraints And Exclusions

- Do not fix this by swapping the hardcoded `/sitemap.xml` for a hardcoded
  `/sitemap-index.xml`. That is correct only for rebuild-from-source topologies
  and breaks upload-local-dist deployments where the prune has collapsed the
  sitemap to flat. Consumers carrying that swap as a local patch are working
  around the symptom, and it should not be adopted upstream as the fix.
- Do not make the probe tolerate a 404, skip on missing sitemap, or fall back
  silently. A deploy check that cannot find the artifact must fail loudly; the
  present fault is that it fails for the wrong reason, not that it fails.
- Do not resolve it by requiring `dist/` to be committed. That is a consumer
  deployment choice, not a framework contract, and it would trade this defect
  for build-artifact drift.
- App-local remediation is out of scope, including any one consumer's choice of
  build platform.

## Sanitized Evidence Summary

- A deploy skill's post-deploy sitemap liveness probe requests a hardcoded
  `/sitemap.xml` and halts with a host-mismatch diagnostic when absent.
- The deployed origin serves the index shape: the sitemap index returns 200 and
  references a chunk that returns 200; the probed flat path returns 404. The
  sitemap is present, correct, and complete — only the assumed filename is
  absent, and the diagnostic misattributes this to the canonical host.
- The framework's post-build prune step produces the probed flat name by
  collapsing a single remaining chunk and deleting the index, so the probe
  encodes the post-prune shape.
- The build output is not committed and the remote platform rebuilds from
  source, so the local post-build prune never reaches the deployed artifact. The
  probed shape cannot exist on that deployment.
- The same post-build lane carries a noindex-exclusion gate, which therefore
  verifies a local artifact that is not the one served.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — the hardcoded sitemap liveness probe and its halt diagnostic.
- `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js` — the post-build mutation that produces the flat shape by collapsing a single chunk and removing the index.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — invokes the prune as a post-build step and registers the noindex-listed gate.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — states the intended noindex-exclusion behavior.

### Documentation

- `.claude/docs/architecture.md` — verification entry points and ownership model.
- `.claude/docs/reference-index.md` — lookup map; consulted for the build and deploy skill surfaces.

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- `package.json` — registers the sitemap-shape self-test in the framework verification chain.

## Doc/Code Tensions

- The framework ships a sitemap-shape self-test and a prune script that both
  model two legitimate emitted shapes (flat, and index-plus-chunks), while the
  deploy probe hardcodes one. The build side knows the shape is conditional; the
  deploy side does not.
- The build skill documents an intent that noindex pages are absent from the
  sitemap and gates on it post-build. On a rebuild-from-source deployment the
  gate's subject is discarded before shipping, so the documented guarantee and
  the enforced guarantee cover different artifacts.
- Terminology sharpened during grounding: the failure is not "the wrong sitemap
  URL". It is **post-build artifact authority** — whether the artifact the
  framework post-processes is the artifact the deploy serves. The imprecise
  framing invites a one-character fix that would relocate the defect rather than
  resolve it, which is why the precise term is recorded here.
