# Brief: accepted-complaints-survive-edits

## What

An operator's "good enough" on a checker complaint stays accepted when only the input manifest changes. A re-answer that cannot take effect says why instead of reporting `recorded`. A completed rerun of the same skill, gate and phase retires the complaints it no longer reports, also when no pending record exists for them.

## Why

In #957 a manifest rename voided four accepted complaints. Every other skill was then blocked, and both recoveries the block named failed: the re-answer reported `recorded` while the complaint stayed void, and the rerun retired nothing. Only an operator could clear the state.

## Done-criteria

1. With a checker complaint accepted for the current phase entry, changing the bytes of the manifest file the complaint was recorded against leaves its disposition `accepted`, and a Skill dispatch of a different skill is admitted. (A)
2. A complaint stored before this change, holding a `bindings.manifest` entry whose sha no longer matches the file, with an acceptance whose `bindings_sha` was computed over that stored object, reads `accepted`.
3. `bun .claude/workflow/scripts/record-residue-acceptance.ts` with `good enough` on a complaint whose artifact or a remaining binding (attempt, evaluator, build) no longer matches, whether or not it was accepted before, lists that complaint under `refused` with the first failing check named in the reason, writes no acceptance, and leaves the complaint's `pending_verification_gates` entry in place. (B,C)
4. A `good enough` re-answer on an accepted complaint that is void only because its phase was re-entered is recorded and then reads `accepted`. (C)
5. After a completed current run of the same skill, gate and phase that does not report a checker complaint, the complaint has `retired_at` set and its acceptance removed, also when no pending record exists for it and the run's entry time is later than the complaint. A complaint that run still reports stays unretired.
