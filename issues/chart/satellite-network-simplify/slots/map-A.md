# Map A: intake #39-#66 (HEAD 58f525efb)

Evidence: verify-upstream.md, verify-downstream.md, verify-hooks.md (same folder).

## Already fixed at HEAD (close with evidence)
- #40.2 per-site-ia skill: 284c26f9c planner-provider-file.
- #42.2 artifact root vs audit input: 48f4dcf0e consumer-path-and-docs.
- #58 fictional clinics/reviewers: provider-pools deleted (284c26f9c), mapping.json:209,214 forbid Review/Person (39d899a1a). Residual: agent-refusal lifecycle question.
- #60 Blocker B carrier hashed: 9833a99c5.
- #64 kind enum: e75bc9a61 (#37). Residual: voice_seed shape drift.
- #50.2 reviewer draw: removed by 39d899a1a.
- #44 producer side: ClientRouter banned (astro-mpa-default). Residual: anonymizer halts on any vendor JS.
- #49 halt code: 2de8cd4c5. Residual: file:// transport.

## Locks that intake contradicts (need operator)
- L1 closed/framework-update-snapshot ownership.md (2026-09-21): owned set = every top-level release path; per-file ownership table foreclosed. #45/#66 show consumer files inside owned entries are deleted by --overwrite and block every plain run.
- L2 closed/layout-plan-contract layout-plan-fate.md (2026-09-22): layout plan retired, structural-variance gate gone "until something replaces it", audit byte-identical check "stays as is". #63 shows 10 sites with byte-identical chrome pass that check at 0.04.
- L3 satellite-network-operations CHART.md:25 says operator-ds-bootstrap fixed. #62 shows it cannot be dispatched (path-security.ts:98-110).

## Systemic causes
- S1 The satellite blueprint has never run end to end in the framework. Every adjacent-phase contract break (#42.1, #42.3, #53, #65, #60A, #61, #52, #59, #62, #64 voice_seed, #40.1) is a producer/consumer mismatch that one fixture run of all 19 phases on the shipped hvac/phoenix data would have halted on. Point fixes without that run will regrow.
- S2 Anatomy and persona data are single-vertical (hvac/phoenix-az) while the blueprint is sold as vertical-agnostic (#39, #40.3, #46 hidden by hvac, #47). Either the vertical data becomes an operator-supplied input with a validated shape, or the blueprint states hvac-only.
- S3 Satellite build bypasses the composition path (#65, #60A, #63). The writer emits no section markers, no manifest, no carrier classes. Build uses its "authored-in-build" fallback, so every site gets the same components.
- S4 Bash guard classifies by command text (#43, #56). Segmenter lacks <( >( nesting; read-only git and framework .sh scripts are not recognised.
- S5 Phase counter advances per skill completion, not per phase (#48).

## Proposed destinations
- C1 satellite-network-runnable: #39 #40 #41 #42 #44 #46 #47 #49 #50 #52 #53 #59 #60 #61 #62 #63 #64 #65 (+#58 residual). Too big for one chart unless S1 is the spine; sub-issues by boundary.
- C2 bash-guard-segmentation: #43 #56.2 #56.3.
- C3 batch-handoff-generator: #55 #56.1.
- C4 update-ownership: #45 #66 (reopens L1).
- C5 phase-progression: #48 (+ #58 residual "agent declined a phase" state?).
- C6 point fixes: #54 hero subheadline + fixture runner into verify:core; #57 infrastructure lane + allocate-run-dir leading slash.
- Off route candidate: #51 scratchpad is the Claude Code harness, not framework; framework-owned fixed /tmp names in gsc-api.md/gtm-api.md are a separate latent risk with no intake.

## Material forks
- F1 (C1) Spine: add one deterministic end-to-end fixture run of the satellite blueprint as a check, and fix what it halts on, vs fix each report. Rec: fixture run. It turns 12+ reports into one failing test list and prevents regrowth.
- F2 (C1) Vertical data: operator-supplied niche/geo data packs with a schema and smell gate (fixes #39 #40.3 #47) vs ship more verticals vs declare hvac-only. Rec: operator-supplied packs with the shipped hvac/phoenix pack as the fixture.
- F3 (C1) Archetype vocabulary: one list shared by persona and anatomy (#40.1). Rec: anatomy route keys derive from generate-persona BRAND_ARCHETYPES; delete archetype-route-keys.json.
- F4 (C1) Satellite build path: route satellite through composition path (writer markers + manifest + carrier classes) vs a satellite-specific build contract vs accept one template (then #63 metric question). Interacts with L2.
- F5 (C1) Anonymizer scope: rewrite only first-party assets and CSS-bound attributes (vendor-skip, scopedStyleStrategy class, guarded asset dir from config) vs keep full rewrite. #42.3 #42.3b #44 #53.
- F6 (C1) #41 404: exclude framework-mandated system pages from overlap vs per-site 404 copy. Rec: per-site copy from persona (footprint), since identical 404 is itself a footprint signal.
- F7 (C1) #63 metric: shingled structural similarity (reopens L2 "stays as is").
- F8 (C1) #62: allow the skill's shared root in the output-path policy vs ship prebuilt `_operator` DS vs output-root override. Rec: ship prebuilt; removes a phase dependency.
- F9 (C4) Ownership granularity: per-file (`ls-tree -r`) ownership vs consumer-declared owned-path list vs keep lock. Rec: per-file; consumer-added files are never in either tree so never deleted; shared files (.gitignore, package.json, CLAUDE.md) stay as listed local edits.
- F10 (C2/C3) make-batch-handoffs.sh: port to bun .ts under .claude (trusted runner, no guard change) and have inject-context halt typed on missing work.items. Rec: port + typed halt; delete the .sh.
- F11 (C2) Guard: fix segmenter for <( >( and allow read-only git (status/diff/log/add?) vs broader redesign. git add is a write to the index, not .spec; decide.
- F12 (C5) Counter: advance from the completed phase name, and per-item phases complete once all declared items are done.
- F13 (C1/C5) #58 residual: does the lifecycle need an explicit "declined" state? Rec: no new state; record as blocker in run state.

## Pitfalls
- #63 f1 as filed (wire layout-plan) is foreclosed by L2.
- #59 shipped design systems are consumer-side (`.claude/shared/design-systems/` absent from framework repo); fix is the subset rule, not data.
- #48: per-site-ia and per-site-design-system are parallelizable already; drift occurs on the non-parallelizable per-site phases.
- #56 `git add` is an index write; allowing it under the guard is a policy choice, not a read-only fix.
- Lesson 2026-09-18 special-cased segment skips shared checks applies to any guard change.

## Human prerequisites
- None known. Lighthouse/Chromium needed on the check machine if the fixture run includes the Lighthouse check.
