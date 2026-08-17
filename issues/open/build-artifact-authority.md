# Seeded Issue

## User Intent Snapshot

An operator ran a satellite network through the blueprint: build each site,
anonymize it, audit the network, approve at the human gate, then deploy. Every
phase reported success through the approval gate. At the deploy phase every site
halted on the built artifact — not on anything the operator had done to the
sites, the domains, or the configuration. The operator expected the artifact one
phase produces to be the artifact the next phase reads.

## Observed Symptom

Three failures, all at the same boundary, all on every site in the network.

**The built artifact is in a place the deploying phase does not look.** The
framework documents two homes for skill output, and both are authoritative in
their own document. The architecture overview states that deliverables — "the
actual files produced by skills during execution" — live under the runtime-state
tree, in a per-workspace deliverables folder. The satellite workspace separately
declares a numbered per-site layout in which the build phase's folder holds the
built site, and registers that path as the declared input of both the audit
phase and the deploy phase. The build lane obeys the first convention. The
deploy lane obeys the second. Nothing reconciles them, and no phase reports the
divergence, because each is individually correct.

The runtime-state tree is consumer-owned and deliberately untracked. So the
deployable artifact, and the only complete copy of its provenance record, come
to rest in a directory whose stated contract is that the framework tracks
nothing under it.

**A third surface disagrees with both.** The network audit skill resolves the
built site at the site root rather than at either declared location, in every
one of more than a dozen call sites. Its own fixture generator constructs
fixtures at that same third path, so the outlier is internally consistent and
its suite cannot detect the disagreement. The audit is the phase that gates the
whole network for approval, so the artifact ends up wherever the audit can see
it — which is neither of the two declared homes.

**The deploy phase's build-freshness gate cannot pass when provenance exists.**
The anonymizer records an output tree hash in its report. The deploy preflight
reads that recorded value and compares it against a hash it computes itself. The
two skills hash a directory tree with different algorithms — different digest
composition, and different exclusion-matching semantics. For an identical tree
they cannot agree. Measured across ten pristine artifacts: the anonymizer's
algorithm reproduces its own recorded hash on all ten; the deploy algorithm
matches none.

The guard reads "if a hash was recorded and it differs, halt." Since it always
differs, the gate halts whenever a real provenance record is present, and passes
only when the recorded hash is absent. It rejects evidence and accepts its
absence. The deploy skill's fixtures hide this because they write the recorded
hash using the deploy skill's own hashing function rather than a real anonymizer
run, so the fixture is comparing a value to itself.

**A required deploy input has no producer anywhere in the framework.** The
satellite preflight requires a headers file in the built output carrying a
site-wide `noindex` robots directive. No skill in the pipeline emits that file.
The build skill has a noindex mechanism, but it stamps individual routes flagged
as non-indexable and records them in its own intent manifest; it never writes a
headers file. The anonymizer never writes one. The only writer of that file
anywhere in the skills tree is the deploy skill's own test helper. The gate is
therefore unsatisfiable by the pipeline that is supposed to feed it.

The demanded content is also inverted for this lane. These satellites exist to
be indexed; a site-wide noindex is the one directive that makes them worthless.
No later phase removes it — not the drip lane, not the cadence writer, not the
status reporter. Satisfying the gate as written ships the network permanently
de-indexed, and nothing downstream would notice.

## Expected Behavior

One location is authoritative for a phase's output artifact, and every phase
that produces, verifies, or consumes it resolves that location from the same
declaration rather than restating it. Where a framework supports more than one
convention for where work product lives, it states which one governs a given
artifact class, and a phase whose declared input path is not where the artifact
was written fails naming that conflict.

A gate that compares a recorded value against a computed one obtains both from
the same definition. Where two skills exchange a hash, the function that
produces it and the function that verifies it are one function, not two
implementations that happen to share a field name.

Every input a phase requires has a producer in the pipeline that feeds it. A
gate whose subject nothing upstream emits is not enforcing a contract; it is
asserting one that was never built.

## Violated Intent

A phase gate exists to prove a precondition holds before irreversible work
begins. Each of these three gates instead reports a disagreement between
framework components, in the vocabulary of a consumer defect. An operator told
that the build is missing, or stale, or lacks a required header, will go looking
at their own build — which is correct, complete, and verified. The diagnostics
point away from the fault.

The freshness gate inverts its own purpose most completely. Its job is to refuse
an artifact whose provenance does not match. As implemented it refuses every
artifact that *has* provenance and admits every artifact that lacks it. A run
with no recorded hash sails through; a run with a genuine, correct, verified
record is rejected. The gate is not weak — it is pointed the wrong way, and a
pass from it is evidence of missing evidence.

The producerless gate violates a quieter promise. A pipeline that declares a
required input implies something produces it. When nothing does, the only ways
past are to hand-forge the artifact or to disable the check — and here the
hand-forged artifact would silently destroy the deliverable's entire value.

## Why This Is Systemic

Reproduction needs the build skill, the anonymizer, the audit skill, the deploy
skill, and the workspace that sequences them. Every conflict is between
framework surfaces: two framework-documented homes for skill output, a third
path hardcoded in a framework skill, two framework hashing implementations, and
a framework gate with no framework producer. No consumer content participates in
any of them. The consumer's network is only where the disagreements met.

The hashing mismatch is the strongest evidence, because it is decidable without
running anything: two functions in the same repository, exchanging a value
through a named field, computing it differently. It fails on a clean
framework-only run with no consumer present. The same holds for the producerless
gate — a required input with no emitter is a gap by construction, invisible to
any amount of consumer care.

The pattern underneath all three is the same: in each case the framework's own
fixtures encode the same belief as the code they exercise, so the suite that
should catch the disagreement is built from one side of it.

## Broken Systemic Contract

There is no single authority for **where a phase's output artifact lives**, and
no requirement that a value exchanged between phases be produced and verified by
one definition.

The location hole is a collision of two real conventions, not an error in
either. A runtime-deliverables convention says skill output lives in the
consumer-owned state tree. A workspace-layout convention says each site's
numbered folders hold that site's phase outputs, and registers those paths as
phase inputs. Both are documented. Both are obeyed. Neither yields, because
nothing says which governs. A third skill resolves a third path, and its
fixtures agree with it, so the framework's tests confirm each surface's belief
rather than comparing them.

The hash hole is narrower and sharper. Two skills exchange a tree hash through a
named field on a schema-validated artifact. The schema constrains the field's
shape — a hex string of fixed length — and shape validation cannot see that the
two sides compute it differently. A value contract that fixes format without
fixing derivation is not a contract between the two parties; it is two
independent contracts that happen to agree on a type.

The producer hole is the same defect in the artifact dimension. A phase declares
a required input; no phase declares itself its producer; nothing checks that the
set of required inputs is covered by the set of produced outputs. The pipeline's
edges are asserted at each end and never joined.

## Scope Of The Problem

- The two documented homes for skill output — a runtime deliverables tree and a
  per-site numbered workspace layout — with no precedence rule between them, and
  the fact that one of them is contractually untracked.
- The phase input map, which declares artifact paths that the phases producing
  those artifacts do not necessarily write to.
- The network audit skill's hardcoded resolution of the built site at a third
  path, and its fixture generator, which encodes the same path.
- The two tree-hash implementations exchanged through one field: differing
  digest composition and differing exclusion-matching semantics.
- The build-freshness gate, which admits artifacts lacking provenance and
  rejects artifacts carrying it.
- The deploy fixtures, which populate the recorded hash using the verifying
  skill's own function, so the mismatch cannot surface in test.
- The satellite noindex-headers gate, whose required artifact no pipeline skill
  produces and whose required content is inverted for the artifact class it
  guards.
- The absence of any check that every required phase input has a declared
  producer.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Settle artifact-location authority first. It is the root; the audit skill's
   third path and the missing provenance record are both downstream of it.
   Decide whether a phase's output artifact lives in the deliverables tree or
   the workspace layout, state the rule for which governs which artifact class,
   and make every producer, verifier, and consumer resolve it from that one
   declaration. If artifacts that must survive into a tracked repository can be
   written to an untracked tree, name that as a supported topology or forbid it.
2. Settle value derivation second, and independently. Where two phases exchange
   a computed value, one definition produces and verifies it. Whether that means
   a shared library, a recorded algorithm identifier, or something else is a
   planning decision; that exactly one definition exists is not.
3. Correct the freshness gate's polarity as part of that work. A missing
   provenance record should be at least as suspicious as a mismatched one; the
   present guard treats absence as success.
4. Decide whether the satellite lane requires a noindex headers artifact at all.
   If it does, name its producer and make that producer emit it, and settle what
   removes it before the network is meant to be indexed. If it does not, the
   gate belongs to the lane that does.
5. Add a coverage check over the pipeline's declared edges: every required phase
   input has a declared producer, and every declared producer writes to the path
   its consumers read.
6. Re-scope the fixtures last. A fixture that constructs its inputs with the
   same function the code under test uses to verify them cannot detect a
   producer-consumer disagreement; these fixtures should be built from the
   producing side.

## Acceptance Criteria

- [ ] Exactly one framework surface declares where a phase's output artifact lives, and producers, verifiers, and consumers all resolve it from that declaration rather than restating a path.
- [ ] The framework states which convention governs when the deliverables tree and a workspace layout both describe a home for the same artifact class.
- [ ] An artifact that must be consumed by a later phase is never written only to a tree the framework contractually does not track, or that topology is explicitly declared and supported.
- [ ] A tree hash exchanged between two phases is produced and verified by one definition; two independent implementations of it cannot coexist behind one field name.
- [ ] The build-freshness gate passes on a genuine anonymizer artifact and fails on a modified one; a missing provenance record does not pass silently.
- [ ] Every input a phase declares as required has a declared producer in the pipeline that feeds it, and this is checked rather than assumed.
- [ ] No gate requires an artifact whose content would defeat the purpose of the artifact class it guards.
- [ ] A producer-consumer path or value disagreement fails at least one test that is not constructed from the consuming side's own assumptions.

## Constraints And Exclusions

- Do not resolve the location conflict by having each consumer probe several
  candidate paths and take the first that exists. That converts a detectable
  disagreement into a silent one and makes the authoritative location a
  function of filesystem accident.
- Do not resolve the hash mismatch by removing the freshness comparison or by
  making it advisory. The gate's subject is real: an artifact that no longer
  matches its provenance record should not deploy. The fault is that the
  comparison is between incomparable values, not that the comparison exists.
- Do not resolve the polarity defect by making the recorded hash optional. The
  present behavior already treats absence as success; formalizing that would
  entrench the inversion.
- Do not satisfy the noindex gate by generating the headers artifact at deploy
  time to clear the check. An artifact synthesized by the phase that verifies it
  proves nothing, and this particular one would silently neutralize the
  deliverable.
- App-local remediation is out of scope: any one consumer's hand-relocation of
  build output, any post-build repairs applied to a built artifact, and any
  local framework patches applied to unblock a single network.
- Distinct from the existing post-build artifact authority issue, which asks
  which artifact is authoritative between a locally post-processed output and a
  remote rebuild from source. That is local-versus-remote. This is where the
  local artifact lives among framework surfaces, plus a gate that cannot pass,
  plus a required input with no producer.

## Sanitized Evidence Summary

- A satellite network passed every phase through the approval gate and halted at
  deploy on all sites, on the built artifact rather than on any content, domain,
  or configuration the operator controlled.
- The framework documents a runtime deliverables tree as the home for files
  skills produce, and separately declares a per-site numbered workspace layout
  whose build folder is registered as the declared input of the audit and deploy
  phases. The build lane wrote to the first; the deploy lane read the second.
- The deliverables tree is contractually untracked by the framework, so the
  deployable artifact and the only complete copy of its provenance record came
  to rest outside version control.
- The network audit skill resolves the built site at a third path in every call
  site, and its fixture generator constructs fixtures at that same third path,
  so its own suite confirms rather than tests the resolution.
- The anonymizer and the deploy preflight hash a directory tree with different
  digest composition and different exclusion semantics, then exchange the result
  through one field. Across ten pristine artifacts the anonymizer's algorithm
  reproduced its recorded hash on all ten and the deploy algorithm on none.
- The freshness guard halts only when a recorded hash is present and differs, so
  it halts on every genuine record and passes when the record is absent.
- The deploy fixtures populate the recorded hash with the verifying skill's own
  hashing function, so the mismatch cannot surface in test.
- The satellite preflight requires a headers artifact carrying a site-wide
  noindex directive; no pipeline skill emits that artifact, the only writer of
  it in the skills tree is the deploy skill's own test helper, and no phase
  after deploy removes the directive.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-anonymize-dom/kit/quickref.md`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/schemas/anonymizer-report.schema.json`
- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md`
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`

## Doc/Code Tensions

- The architecture overview presents the runtime deliverables tree as where the
  files skills produce live, without qualification. The satellite workspace
  presents its numbered per-site layout as where each phase's outputs live, and
  registers those paths as phase inputs. Read alone each is complete and
  correct; read together they describe two homes for one artifact with no
  precedence rule, and neither document acknowledges the other.
- The same overview states that the runtime tree is consumer-owned and that the
  framework tracks nothing under it. Nothing reconciles that with an artifact
  written there needing to be consumed by a later phase from a tracked path.
- The deploy skill's preflight documentation lists build-hash freshness and the
  noindex headers rule as preflight checks, presenting both as satisfiable
  preconditions. One cannot pass when provenance exists and the other has no
  producer, so the documented check list describes gates that a correct pipeline
  run cannot clear.
- The reference index describes the anonymizer as emitting its summary and
  report on success, and the deploy skill as consuming build artifacts, without
  stating that the two skills locate those artifacts by different rules. The
  index's per-skill summaries are accurate individually and give no signal that
  the pair does not compose.
- The anonymizer report schema constrains the recorded tree hash to a fixed-
  length hex string. Both implementations satisfy that constraint while
  computing different values, so the schema documents a contract it cannot
  enforce, and validation passes on an artifact the consuming gate will reject.
- Terminology sharpened during grounding: the failure is not "the deploy skill
  looks in the wrong folder", and it is not a misconfigured output path — the
  build lane wrote exactly where the architecture doc says deliverables go.
  Three precise terms apply. **Artifact-location authority** — which of two
  documented conventions governs where a phase's output lives.
  **Value-derivation authority** — whether a value exchanged between phases has
  one definition or two implementations behind one field name. **Input-producer
  coverage** — whether every required phase input has something upstream that
  emits it. The loose framing invites correcting one path, which would leave the
  hash inversion and the producerless gate untouched.
