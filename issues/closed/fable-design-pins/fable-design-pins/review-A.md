# Review A: fable-design-pins

Base: 7556d9d9b. Reviewed head: bb0e375c7. This is the tree of 886fb0ae2; bb0e375c7 is the empty commit that only adds the citation.

## Scope checked

- The diff against plan D1-D12: 21 files. Pool group, regenerated slots, two frontmatter lines, pin record, `ExpectedModel` and 3 `EFFORT_ORACLE` entries, slot count 11, coverage row, recorded-pin tests and the type narrowing. No `write-review-copy`, `OPERATOR_2026_10_07` or #729 hunks crept in (signpost 2a holds). No recording or fixture changed (hard limit holds).
- `Test-Change` trailers cover every changed test-rule path: `pretool-skill.test.ts` (case added), `skill-effort-pins.test.ts`, `declared-surfaces.test.ts`, `media-intake-spine.test.ts`, `context-loading-coverage.md`. Each cites #734.
- The diff has no AREA.md and no LESSONS.md change.
- Docs: `.claude/workflow/orchestrator/parallel.md:65,90,121` describes `parallel_max` as group capacity in general terms and stays true. No documented behavior changed.
- Live consumers: `batch-lane.ts:206` derives the handoff `parallel_max` from the worker's group capacity, giving 1 for Fable. `validate-handoff-schema.ts:1100-1124` accepts it. `skill-registry.ts:268` parses the skill frontmatter `parallel_max`, but no handoff writer uses it.

## Verification evidence (reused, not rerun; the tree is unchanged since)

- C1 `bun run hooks:verify`: exit 0, `check-c1-hooks-verify-1795096851525-346326.log`.
- C2 slot cases: exit 0, 2 pass, `check-c2-fable-slot-1795096686953-343575.log`. Red at base: `check-fable-slot-red-1795096252954-4123284.log`.
- Deliberate breaks red: `check-break-slot11-boundary-*`, `check-break-slot11-contracts-*`, `check-break-slot11-regen-*`, `check-break-livepin-recorded-1795096461400-110305.log`.
- `akrogon verify`: green on 886fb0ae2, receipt reused for bb0e375c7 (same tree).

## Fixes

None.

## Nits

- N1. The `design-create-mockup/SKILL.md` frontmatter `parallel_max: 5` and `kit/orchestration.md:36` "(5)" overstate concurrency for the Fable worker. Actual handoffs take 1, and the slot-occupancy refusal stops a second claim. Deferred because the decision ships the change as-is (2a) and no wrong dispatch results. It would become a Fix if a real orchestrator run tries more than one Fable slot and stalls instead of waiting.
- N2. The C2 allow case reads host `availableModels`, as its sibling tests do. On a host whose list uses family names, it would fail through the held `modelFamily` gap (D13). Deferred because no host here sets it. It would become a Fix if a CI or operator host sets family-name `availableModels`.
- N3. The C2 allow case asserts the guard decision `allow` and the absence of `slot-worker-pin-mismatch`, not the hook's exit 0. This matches the criterion (the guard verdict). It would become a Fix only if a later enforcement step blocks design-variant-batch slot dispatch for a pin reason.

## Verdict

nits
