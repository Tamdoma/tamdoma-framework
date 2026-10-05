# K3 rebuttal, Slot B

Paths in code citations are under `.claude/`. Only disagreements and changed positions follow.

## D1. Keep required-input repairs, not a four-reader whitelist
Merged `protected-merged.md:28` makes my examples an exhaustive list. They were not one. Add confirmed required-input defects from C's inventory, including `check-batch-reads.ts:39-51,101-102`.
Strongest objection: repairing every empty return expands into unrelated behavior changes. Remove it by tracing required-input callers and preserving valid absence. `hooks/infrastructure/subroutine-registry.ts:168-186` includes both optional absence and warned failures.
Land repairs before their dependent rewrite, rather than demanding all fifteen before the pilot. Freezing frontmatter prevents one rewrite regression. It does not repair an existing silent failure.

## D2. Change to whole-frontmatter protection
Accept C's whole-block rule. Frontmatter is parsed data, so one raw-byte span is simpler than a field register. Evidence: `hooks/infrastructure/skill-registry.ts:274-275`; `skills/_shared/scripts/context-build.ts:69-71`.
Strongest objection: this freezes prose embedded in metadata. Remove it by honoring the parsed-text lock and handling intended changes in separate fix commits. Do not claim the hash replaces required-input validation.

## D3. Keep the full consumed-span register
Loud parsers reject malformed input. They can still accept a different valid value. That does not satisfy byte stability. `skills/test-content-quality/scripts/render-ready-core.ts:69-75` derives policy from condition cells.
Strongest objection: a full register is large and can miss readers. Remove duplication with whole-block entries and shared-source ownership. Keep named reader checks and the independent audit. Do not shrink the register because a parser throws on missing markers.

## D4. Keep reader-bound selectors, limit snapshots and mutation probes
C's snapshot complements selectors. It cannot replace them or prove coverage of readers absent from its dump (`protected-C.md:69,83`). Preserve complete byte spans, not only literal match counts (`:80`).
A valid lane call yields no finding. Reword its verb outside the recognized set and it also yields no finding. An unchanged findings array misses that loss. Evidence: `hooks/scripts/scan-skill-shape.ts:589-608`. Snapshot the invocation inventory too, and retain semantic audit.
Strongest objection to selectors: unchanged bytes can lose their live context. Remove it with reader-specific boundaries, adjacency checks and route rendering.
Reject literal full-test-output equality. Compare structured findings, warnings and test outcomes. Sizes, hashes, locations and timing can legitimately change. Relevant warnings currently print with exit zero (`workflow/scripts/contracts-verify.ts:1073-1077`).
Reject remove-and-run as proof that every row is real and loud. A failure can be an incidental syntax error. A pass can mean the chosen command never exercised that branch. Use targeted probes with a named expected failure and confirmed reader execution for uncertain rows.

## D5. Keep the explicit test-effectiveness proof rule
An anchor assertion is a repair, but it does not satisfy K4's two-failing-runs rule. The old vacuous test passes the counterexample. Evidence: `skills/test-verify/test/spec-contracts.test.ts:103-105`; `forks/contradictions.md:31-32`.
Strongest objection: an exception could authorize weakening tests. Remove it with the same counterexample, old-test false pass, repaired-test rejection, valid-input success and no-shrink counts. Apply it only to demonstrated test-effectiveness defects.
C's claim that the sentence becomes freely rewritable after adding the assertion is wrong (`protected-C.md:145-148`). The assertion still requires the old words. Keep the register row until that live dependency is removed or changed in a justified fix.
Choose explicitly whether equivalent-wording tests use controlled fixtures instead of mutable live prose. Keep the separate real-spec contract check (`skills/test-verify/test/spec-contracts.test.ts:98-105`).

## D6. Adopt fixed boundary fixtures, with retained behavior coverage
I had not addressed these tests. C's repair is needed before the affected write-batch rewrite. Evidence: `hooks/tests/slot-render-fit.test.ts:39-52`; `batch-size-fit.test.ts:192,332-336`.
Strongest objection: synthetic text could stop exercising real dispatch and batching. Remove it by fixing only fixture size. Keep the real rendering, overflow rejection, fit calculation and ordered repair split assertions. Never make the test skip when no threshold is crossed.
This is another test-effectiveness row. It needs D5's explicit proof treatment, not a claimed two-direction proof that was never run.

## D7. Adopt separate broken-test rows, with narrower diagnoses
The emitter cross-check has zero matches today. I reproduced that read-only. Evidence: `skills/test-verify/scripts/verify-spec-contracts.ts:142-145`; `skills/dev-build-astro/scripts/verify-h1-meta-content.js:27,30`.
Strongest objection: naming a weak check does not prove an intended replacement. Remove it with a concrete missed counterexample, named contract and preserved good case. Keep separate rows for independent defects.
Correct my earlier cadence evidence. Its local fixture regenerates first (`skills/write-satellite-publish-cadence/test/run-fixture.ts:105`). The source pin is enforced by `workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:75-78`. Templates remain protected.

## Facts needing correction
F1. C Q7 is report-only, not silent. Missing and empty catalogs produce findings (`hooks/scripts/scan-skill-shape.ts:422-428`), classified report-only at `:144`. Acceptance must read findings. Do not repair this as an absent diagnostic.
F2. C Q13 overstates zero records after renaming the quick-reference header. The parser always also reads page tables (`skills/_shared/libraries/meta-slice/meta-mapping.js:68-69`). My read-only template probe produced six records before and three afterward. It is partial loss, which a nonempty-set check misses.
F3. C V3 and merged N5 overstate “cannot fail.” The assertion also checks alias resolution (`workflow/scripts/test-satellite-network-blueprint.ts:609`). The substring clause can pass on the name alone. Repair that clause if it is meant to prove help content, without discarding alias coverage.
F4. Missing slice ends do not always create empty slices. `analytics-config-contracts.test.ts:231-232` explicitly extends to EOF. `page-assembly-fidelity-carrier.test.ts:20-21` uses `slice(start, -1)`. Require ordered boundaries and verify that an intended final section is allowed to reach EOF.

## Missing decisions
Q1. Set one bounded proof rule for test-effectiveness repairs, including vacuity, dead cross-checks and size-dependent fixtures. No leaf should pretend an old false pass meets the existing two-failure guard.
Q2. Decide how protected text can move between files under K7. C calls every such move a fix (`protected-C.md:89`). The conservation lock allows moved facts when each route still receives them (`forks/conservation-proof.md:25,34`). Permit relocation only with unchanged bytes, updated ownership and verified reader reach. Code or test changes still require separate commits.
