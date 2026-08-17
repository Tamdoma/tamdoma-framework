# Seeded Issue

## User Intent Snapshot

Run a satellite network through its blueprint to the deploy phase. The operator expected the
final phase to execute once its declared upstream gates were satisfied. Instead the deploy
phase was unrunnable for reasons that had nothing to do with the network's own content, and
each reason only became visible by reading the deploy skill's source.

## Observed Symptom

The terminal phase of the satellite-network blueprint halts before performing any mutation,
on three independent preconditions, none of which any upstream phase is responsible for
satisfying:

1. Deploy preflight requires a noindex header artifact inside the immutable build output and
   halts `MISSING_HEADERS_NOINDEX_RULE` when it is absent. No phase in the satellite chain
   emits that artifact. The only producer of it anywhere in the deploy skill is its own test
   fixture and its unrelated pitch lane.
2. Deploy preflight re-derives the build-output tree hash and compares it to the value the
   anonymizer recorded, halting `STALE_BUILD_DETECTED` on mismatch. The two skills implement
   different hashing algorithms over the same tree — different digest composition, different
   exclusion-matching semantics, different traversal ordering. The comparison therefore cannot
   succeed on any input, for any network.
3. Deploy holds a private state-transition allowlist admitting only `built -> deploying`,
   `deploying -> live`, and `deploying -> built`. The shared ledger schema's site-state machine
   places `audited`, `awaiting_approval`, `approved`, and `domain_ready` between `built` and
   deploy. A network that progressed normally through its own audit and gate phases therefore
   arrives at deploy in a state deploy refuses.

Each halt is reached before any network-specific data is examined, so all three reproduce on a
first run of any satellite network.

## Expected Behavior

A phase whose declared upstream gates are satisfied is runnable. Where a phase consumes an
artifact or a value produced by an earlier phase, some declared, enforced contract makes the
producer responsible for emitting it in the shape the consumer requires — and that contract is
checked by the framework rather than discovered when the last phase halts.

## Violated Intent

The framework states that every cross-phase promise in a blueprint must be declared in the
blueprint's `## Phase Contracts` section and owned by an existing enforcement layer. The
satellite-network blueprint does declare such a section, with contracts carrying stable
`PCC-SAT-NNN` failure codes and named enforcement layers. The intent is that declaring the
contract graph is sufficient to guarantee the phases compose.

That guarantee does not hold, because the declared graph does not cover the producer/consumer
pairs that actually broke.

## Why This Is Systemic

The blueprint's declared contract graph pairs phases that are **adjacent in the phase list**.
The anonymize phase's declared consumer is the audit phase that immediately follows it. The
deploy phase's declared producers are the audit phase and the domain-purchase phase.

But the deploy phase consumes the **anonymize** phase's output directly: the immutable build
tree it uploads, and the tree-hash attestation it re-derives to prove freshness. Those two
phases sit four phases apart in the chain, and no declared contract pairs them. Consequently:

- No contract declares who produces the noindex header artifact that deploy requires, so nobody
  does.
- No contract binds deploy's re-derivation of the tree hash to the anonymizer's definition of
  it, so the two implementations drifted independently and silently.
- No contract binds deploy's private transition allowlist to the shared ledger schema's state
  enum, so the consumer narrowed a shared vocabulary without any check against its source.

All three blockers are the same defect seen three times: **a consumer depends on a producer it
has no declared contract with, and independently re-implements or re-narrows the producer's
contract with nothing verifying the two still agree.** The adjacency assumption in the contract
graph is what allows the gap.

The blast radius is not one network. Because every halt precedes network-specific evaluation,
the terminal phase of this blueprint has never been runnable end-to-end, and any blueprint whose
contract graph is likewise adjacency-shaped carries the same latent exposure. The enforcement
layer named on these contracts validates handoff envelope shape, required inputs, and path
security — it does not compare artifact values across skills, so it could not have caught any of
the three.

## Broken Systemic Contract

Declaring a blueprint's `## Phase Contracts` graph is treated as sufficient proof that the
phases compose. It is not, on two counts:

- **Coverage.** The graph models adjacent handoffs, but real artifact dependencies skip phases.
  A producer/consumer pair separated by intervening phases has no declared contract and
  therefore no owner and no enforcement.
- **Depth.** Declared contracts name an enforcement layer that checks envelope and path shape,
  not artifact semantics. A contract can be declared, present, and passing while the value it
  governs is computed incompatibly on the two sides.

## Scope Of The Problem

- The blueprint-level `## Phase Contracts` declaration format and the assumption that its rows
  describe the complete dependency graph.
- Producer/consumer pairs in the satellite chain that skip intervening phases, specifically the
  build-anonymization phase's outputs as consumed by the deploy phase.
- Values duplicated across skill boundaries: the build-tree hash definition, and the site-state
  vocabulary shared between the ledger schema and consuming skills' private allowlists.
- Terminal phases generally, which have no downstream consumer to exercise them and so
  accumulate unverified preconditions.

## Recommended Direction

1. **Close the coverage gap in the contract model.** Require contract rows to be justified by
   actual artifact dependency rather than phase adjacency. A consumer that reads a path or value
   written by a non-adjacent phase needs a declared row naming that producer. Deriving the
   dependency graph from what skills actually read and write, and diffing it against the declared
   rows, would surface missing rows mechanically instead of relying on authoring discipline.

2. **Give shared values one owner.** Where two skills must agree on a computed value, the
   consumer should import the producer's implementation rather than restate it. A tree-hash
   definition consumed as an attestation belongs in one shared library that both the producer and
   every verifier call. The same applies to state vocabularies: a consumer's transition allowlist
   should be derived from, or checked against, the shared schema enum rather than hand-maintained.

3. **Make required artifacts producible.** Every artifact a preflight halts on needs a declared
   producer somewhere upstream. Auditing preflight halt conditions against the set of artifacts
   the chain actually emits would identify requirements no phase satisfies.

4. **Exercise terminal phases.** A contract test that runs a producer and its non-adjacent
   consumer against the same fixture would have caught all three blockers. Terminal phases need
   this most precisely because nothing downstream exercises them.

## Acceptance Criteria

- A producer/consumer pair separated by intervening phases either has a declared contract row or
  is reported as an undeclared dependency; adjacency alone no longer implies coverage.
- No value that one skill records as an attestation and another re-derives is implemented twice.
  A single owner exists and consumers call it.
- No consumer hand-maintains a subset of a shared schema enum without a check binding it to that
  enum.
- Every artifact a preflight can halt on has an identifiable upstream producer, or the halt is
  removed.
- The satellite chain's terminal phase runs against fixtures without source inspection being
  required to discover its preconditions.
- The three named halts no longer reproduce on a freshly built network.

## Constraints And Exclusions

- **Excluded: the local network remediation.** The network that surfaced this has already been
  repaired in place — build outputs rebuilt, the missing header artifact added to the build's
  static input directory, and the consumer-side hash implementation aligned to the producer's.
  That work is one-off and is not part of this issue's scope. The in-tree hash alignment was
  applied as an immediate unblock, not as the systemic fix; recommendation 2 supersedes it, since
  aligning two copies by hand leaves the duplication that caused the drift.
- **Excluded: the audit skill's semantic-similarity metric**, which is a separate known defect
  already filed.
- **Excluded: layout and structural variance concerns**, already tracked separately.
- This issue is diagnosis and direction only. It does not prescribe which enforcement layer owns
  the new checks, nor whether the contract graph should be authored or derived — those are
  planning decisions.
- The three blockers should be treated as one issue. Fixing them individually reproduces the
  original defect, since the next skipped-phase dependency will fail the same way.

## Sanitized Evidence Summary

- A blueprint declared a complete-looking cross-phase contract graph with stable failure codes
  and named enforcement layers, yet its terminal phase could not run on any input.
- The phase that uploads the immutable build artifact consumes it from a phase four positions
  earlier in the chain, and no declared contract pairs those two phases.
- A freshness attestation written by one skill and verified by another was computed by two
  independently-authored algorithms that could never agree, and no test compared them.
- A consumer's private state-transition allowlist admitted a strictly narrower vocabulary than
  the shared ledger schema it draws from, excluding the exact states a normally-progressed
  network passes through.
- All three failures halt before any network-specific evaluation, establishing that they are
  properties of the chain rather than of any network's data.

## Grounding Anchors

- `.claude/docs/llm-context.md`
- `.claude/docs/reference-index.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- **Cross-phase promise declaration — diverged.** `.claude/docs/llm-context.md` states every
  cross-phase promise must be declared in `## Phase Contracts` and owned by an enforcement layer.
  The satellite blueprint's declared rows pair only adjacent phases; the anonymize-to-deploy
  artifact dependency is real, load-bearing, and undeclared. The doc's rule is satisfied in form
  while the promise it exists to guarantee is unmet.

- **Enforcement-layer depth — diverged.** Contract rows name `handoff-schema` /
  `validate-handoff-schema` as the enforcing layer. That hook validates handoff envelope fields,
  required-input manifests, and path security. It does not compare artifact values across skill
  boundaries, so naming it as the enforcer of a value-level promise overstates what is enforced.

- **Ledger state vocabulary — diverged.** The shared ledger schema defines the site-state machine
  including `audited`, `awaiting_approval`, `approved`, and `domain_ready`. The deploy skill's
  transition allowlist recognizes only `built`, `deploying`, and `live`. Both surfaces are live
  and mutually inconsistent, with no check binding them.

- **Tree-hash attestation — diverged at time of filing, since aligned in-tree.** The producer and
  consumer implementations of the build-tree hash differed in digest composition, exclusion
  matching, and traversal order. The consumer has since been aligned to the producer as an
  immediate unblock, so the two now agree; the duplication that permitted the drift remains and is
  what this issue targets.

- **Hosting-platform configuration — confirmed inert, no defect.** Network configuration carried
  Pages-era hosting values while the deploy skill unconditionally emits Workers evidence.
  Verified against the live deploy source: those configuration keys are never read. Documented
  here to record that it was checked and is not part of this issue.
