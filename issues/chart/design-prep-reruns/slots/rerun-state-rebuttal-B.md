# Slot B disagreements

## B1. Pending-target retirement is not a shared rule until the target is settled
I disagree with retargeting pending members to the running `RENDERER_VERSION`. Retain the recorded target and retire members against that version. A framework update does not establish that unfinished work was admitted for the newer renderer. If a new admission requires another target, refuse that mixed-target operation before mutation. The shared union formula must not hide this unresolved choice.
Evidence: better-than-training, inspected 2026-10-29, `render-sites.ts:resolveRendererVersion` gives the intent precedence over the existing build pin; `renderSiteRecorded` records the actual rendered version. Preserving the admitted target is an engineering judgment from those contracts.

## B2. “Never-built members” conflates new admissions with lost completion evidence
I agree that a newly admitted, never-built site needs no explicit upgrade entry. My retention rule concerns a site already listed in the pending intent whose build record is now absent. Absence does not prove that its upgrade completed. Keep that pending member. State the difference as “existing pending member with a missing record,” not “never-built member.”
Evidence: better-than-training, inspected 2026-10-29, `design-prep.ts`'s upgrade block excludes new admissions without a build record; `render-sites.ts:resolveRendererVersion` resolves a fresh site without an override to the running version. Neither supplies completion evidence for a previously recorded intent.

## B3. The Q1 rejection attributed to me concerns completed logs, not handoff deletion
My rejected option was deleting or overwriting completed logs. Deleting a completed handoff is not itself wrong if its replacement checks the surviving logs. It is simply unnecessary for the chosen shared-emitter approach. Correct the attribution so the durable evidence and the replaceable dispatch file remain distinct.
Evidence: better-than-training, my submitted `rerun-state-B.md`, Q1 Rejected options O4, 2026-10-29; inspected code `design-prep.ts:logIsDone` checks the log path independently of handoff-file existence.
