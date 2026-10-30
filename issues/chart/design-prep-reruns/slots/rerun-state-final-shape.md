# rerun-state, proposed final shape (round 1, A's pick 1a 2a 3a under autopilot)

Corrections marked [C] are mechanisms or contract text added beyond the round options.

- Q1: one shared emitDisplayCopyHandoff(siteId) for both emit branches; id `display-copy-<network>-<site>-<n>`, n from 1 past every log logIsDone reports done (PARTIAL included) [C: counted from the logs even with no handoff file]; an existing handoff whose outputs.log_path is not done is kept byte-identical, one whose log is done is replaced.
- Q2: full prep reads renderer-upgrade.json back [C: absent = empty; unparseable or wrong shape halts naming the path]; site_ids = existing ∪ this run's admitted design sites [C: ∩ configured network sites]; keep each with an existing build record pinned below RENDERER_VERSION; to_version = RENDERER_VERSION; [C: every existing member reconciled, not only the affected subset]; plan-only untouched.
- Q3: one leaf; [C: test groups named per report plus one two-cycle sequence through pretool admission, recorded repairs, a recorded build at target, and a later admission beside a pending member].
