# Gate result pushed on allow defeats lane precedence

## Case

dispatch-scratch (review 2026-09-26). The new `validateForkScratch` gate was
wired into `preWriteValidation` ahead of the existing `orchestrator-work`
gate. The first implementation pushed its result object into the shared
`results` array unconditionally, matching the lane's `results.push` style.

## Evidence

`bun run hooks:selftest` failed `pre-write pipeline preserves
orchestrator-work gate precedence`: the pipeline picks the blocking/failed
entry out of `results`, so an allow-shaped `fork-scratch` entry recorded
ahead of a real `orchestrator-work` block changed which hook reported the
verdict. The fix pushed the fork-scratch entry only when the gate blocks,
which is what its neighbor gates do; both test files then passed unmodified.

## Learning

In a lane where results entries drive a `find(entry => !entry.allowed)`-style
verdict lookup, a gate's pushed entry is evidence, not a log. A new gate
inserted before an existing gate must push only on block; an unconditional
push makes an allowed check participate in the precedence ordering and can
mask or reorder the true blocker.

Applied 2026-12-01 by .claude/hooks/index.ts:341: the verdict lookup takes the first blocking entry, so an allow entry is never picked; write-lane-reachability.test.ts:400 fails an allow push ahead of orchestrator-work under hooks:selftest
