# Signposts notes: A

Fixed by the operator (2026-12-03): the core shape stays (workspaces, blueprints, phases, skills, subroutines loaded by subcommand). Everything inside it may change.

## Draft questions

1. What counts as "better" first: (a) agent tokens and wall time per walk, (b) fewer false stops and repair loops, (c) less code and text to maintain, (d) faster verify and merge. Rec: b then a, size follows from both. Steers every chart's done-criteria.
2. Proof bar for "without degrading": (a) each cut ships with a recorded or fixture test that passes before and after on the same behavior, live paid walks only where no recording exists; (b) a full paid walk per lane after each chart. Rec a. Steers test plans and cost.
3. Duplicates and overlap: (a) one implementation per job, callers moved, the other deleted; (b) keep both, share a library. Rec a. Steers skills, hooks, batch slots.
4. Hooks and gates: (a) keep only gates whose refusal has caught a real defect in recorded history; gates with no recorded catch or with recorded false stops are removed or narrowed to deterministic invariants; (b) keep all gates, tune them. Rec a. Steers hooks, verify, checkers.
5. Skill text: (a) cut each SKILL.md to what the model cannot infer, move procedure into scripts or on-demand subroutines; (b) leave text, cut only code. Rec a (research: skill occupancy lowers rule benefit, excessive procedure drives regressions). Steers every skill.
6. Consumers on framework:update: (a) breaking changes allowed when one release note and the updater move consumers; (b) no breaking change. Rec a.
7. Chart grouping: (a) by hotspot, highest fix count first; (b) by layer (skills, hooks, workflow, workspaces, tests). Rec a.

## Research (A, 2026-12-03, better-than-training tier, preprints)

- arXiv 2611.33893 (Nov 2026), parallel subagents for repository construction: at equal cost no gain over one agent; about 3.8x cost for +2.9 points with CI including zero; gains only on hard tasks. Read against the operator's 2026-12-03 note: fan-out over independent units (50 articles) stays for speed; the study covers one repository built by many agents, not independent units. Moves only fan-out over coupled work and per-batch overhead.
- Vals AI, Vibe Code Bench agent teams (2026): 1.8x to 5.1x cost, one significant score difference. Same direction.
- arXiv 2610.04832 (Oct 2026), skill evolution: loading a skill body adds 37-57% tokens; benefit of a new rule falls with skill occupancy. Moves Q5 toward 5a.
- arXiv 2608.11888 (Aug 2026, just outside window), skills can be harmful: efficiency regressions dominated by excessive procedure, not length alone. Moves Q5.
- arXiv 2609.00006 (Sep 2026), source study of 11 coding agents: 7 use coordinator-worker, none use agent frameworks at runtime. Neutral for Q3.
- arXiv 2609.20804 (Sep 2026), harness design study: context management mostly extends trajectories without changing behavior. Weak support for cutting context machinery.
- Searches that found nothing dated Oct-Nov 2026 on harness engineering beyond the above.

## Portal (A, after the operator's 2026-12-03 portal messages)

8. Portal export: (a) every blueprint run ends by writing one deliverable record (fixed header: client, workspace, blueprint, phase, kind, status, files, price hook; model-written client summary; free body) to a local outbox, and one publisher pushes the outbox to the portal API, which the new portal defines; the cut-down protects `integrations/portal/`, the cast-* skills and the metadata boundary; (b) protect the seams only and design the record when the new portal's API exists. Rec a for the record shape, with the push wired after the portal API exists. Steers: blueprint end steps, changelog and report skills, what counts as dead code.
