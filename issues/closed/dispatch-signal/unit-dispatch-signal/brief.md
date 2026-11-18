# Brief: unit-dispatch-signal

## What

One exported predicate in `.claude/skills/_shared/scripts/unit-outcomes.ts`: a handoff dispatched batch units when its `work.items` is a non-empty array and its `inputs.manifest_path` is a string. These callers use it:
- `.claude/hooks/posttool/skill-completion.ts`, before evaluating an attempt;
- `verification-gates.ts`, for its evaluator reads (`unitArtifactPaths`, and in `problemRecordContext` only the outcome-store lookup, while the manifest fingerprint stays for every record);
- `.claude/workflow/scripts/advance-phase.ts`, in `manifestDirForRecords` and `checkManifestRule`.

A review record that carries `inputs.unit_ids` and a domain manifest is not compared as a unit manifest, and it stays in the unfinished and failed-dispatch checks. The `parallel.md` warning sentence ("Add no `manifest_path`...") is deleted.

## Why

Any skill input named `manifest_path` triggers batch bookkeeping, so a SEO Spider crawl writes `unit-outcomes.json` and a lock into the client crawl folder (#652). The same trap catches backlink (#230), decommission and whole-phase review handoffs, and it is why `parallel.md` warns writers off the key name.

## Done-criteria

1. Completion of a non-batch skill whose `inputs.manifest_path` names a crawl manifest, with no `work.items`, writes no `unit-outcomes.json` and no lock and reads no store, including beside an existing store. Proof: own test, red before and green after.
2. A dispatch with work items and no `manifest_path` (the outcome-spine `stage-7/worker-handoff.json`) is not recorded as a dispatch failure. Proof: own test.
3. Single-item, rewrite and repair batch dispatches still record their units. Proof: own test plus `unit-outcome-spine.test.ts` green.
4. A completed review handoff that carries `inputs.unit_ids` and a domain manifest keeps its manifest fingerprint in `problemRecordContext`, writes and reads no store, and does not block phase close of a covered batch. A second genuine batch naming a different manifest still blocks. Proof: own test.
5. `parallel.md` no longer carries the warning sentence. Proof: criterion 4's test stands in for it.
