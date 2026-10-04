# Extension contributions rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read ext-merged.md, ext-A.md, ext-B.md.

## D1 Remove vs contribution route

I hold remove. B's own answer is the best evidence for it.

- R1 B's 1a does not stand alone. B shows `handoff.route` overrides the phase route (`inject-context.ts:104-109`), so 1a needs a second decision (2a) to stop the override. B then lists five places that must share a new selected-extension route calculation: route resolution, admission, input and output manifests, injector pages, log validation. Today none of them reads `contributions` (only `extension-registry.ts:307` does). That is a new code path through the whole dispatch chain.
- R2 1a adds three rules that do not exist: the base route must be an exact prefix of the contributed route, two extensions naming different routes block, and a targeted override on a contributed phase is refused. Each needs a test and an authoring rule in meta-create-extension.
- R3 The user of all this is one test fixture. B agrees: "no inspected business extension used this field".
- R4 B's 2a has a real cost B names: "a targeted follow-up on that phase cannot use a different route while the contribution applies". That blocks repair routes on any contributed phase, which is the exact use `handoff.route` exists for (`handoff-schema.md:72`).
- R5 Under remove, the phase route never depends on which extensions are selected. The size check, the commit test and the 21a list need no knowledge of extensions. Under 1a, each consumer's selection changes what a phase delivers, so the commit test must cover every selectable route per phase.

Where B is right, and I change:

- B found `schemas/extension.schema.yaml:102-108`: "Ordered subroutine entries appended after the target phase's own subroutines." I missed this file. It joins my cost list (C1): remove the field there too. It is a third document that promises the append.
- B is right that an inserted phase is not equivalent for the fixture. An extension's phases all insert at its attach point, and the fixture blueprint has one, after `fixture-setup` (`fixture-extension-proof.md:17-20`). So an inserted invariant check would run before `fixture-final-check`, not after render coverage. A's "insert a phase on route `invariant-adherence`" (22a) does not preserve the order. I did not claim it did, but the merged D1 line reads as if A and C offer it as a replacement. It is not one.
- B is right that tests should not only be deleted. See D3.

That ordering loss is real only for the fixture. It is a reason to change what the fixture proves, not a reason to build 1a.

## D3 The fixture's invariant check

Position, refined by B's coverage point:

- Drop `verify/invariant-adherence` from the fixture contribution. Do not add it to `fixture-final`. Putting it in the base route would run it without the extension, as B says, and an inserted phase puts it in the wrong place.
- Nothing real is lost. The check has never been delivered to `fixture-final-check`, so no run has ever depended on it.
- Replace the coverage instead of deleting it, as B asks:
  - Positive: one test dispatches `fixture-final-check` with the extension selected and asserts the contributed input `fixture_evidence_path` is in the delivered handoff, and the route is still `[verify/render-coverage]`. Today no test checks what that phase receives (`inject-context.test.ts:146-158,293-302` test the inserted phase only).
  - Negative: one fixture where a contribution carries `subroutines`, and the validator rejects it. This replaces `fail-subroutine` (contribution half) and the three `fail-merge-subroutine-*` fixtures with one case.
- Rewrite `extension.md:64-71` and the manifest description to say what is proven: an inserted phase with its own route, and an input contribution.

## Input merge fork

Its own issue. Not material to this chart under remove.

- The size check (12a) sizes the handoff as written plus the resolved route. Contributed inputs are already in the handoff JSON when the orchestrator writes it, so the check sees them with no merge code.
- The risk in M5 is correctness: a model may skip a merge or miss a collision. That does not change context size or delivery.
- It would become material under B's 1a, because 1a needs shipped code that knows the selected extensions at admission. That is one more cost of 1a, not a reason to pull the merge into this chart.
- The collision checker should move out of the test file (`extension-verify-gates.test.ts:311-405`) into shipped code in that issue. B adds a point that belongs there: the checker walks the union of allowlisted extensions, not the selected set (`:315-325`).

## D2

No position. It exists only under 1a.

## Position changes

- D1: hold remove. Cost list gains `extension.schema.yaml:102-108`.
- D3: changed from "drop it, or put it in `fixture-final`" to "drop it, and replace the tests with one positive and one negative case". I withdraw the `fixture-final` alternative.
- Input merge: own issue.
