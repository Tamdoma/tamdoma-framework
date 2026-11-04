# Design: gate-approval-skill

## Binding decisions, verbatim

### Fork: gate-owner (issues/chart/satellite-walk-unblock/forks/gate-owner.md), Taken verbatim

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: a blueprint phase field naming the skill that owns approval, set on satellite-network-v2 network-human-gate as admin-satellite-approve. handleCheckpoint checks it before resolveCheckpointGate (userprompt-controls.ts:162), and the skip path checks it at :237. A generic approve or skip on such a phase leaves the gate armed and tells the operator to run the owning skill. Other replies and phases are unchanged.

Reason: the check must sit before the gate is consumed (C). A phase field keeps the generic hook free of satellite names, and the blueprint already declares phase facts (skill, actor, checkpoint).

Rejected: hard-coding the blueprint and phase in the hook (C's fallback), which breaks silently on rename. Enforcing at resolution or later (too late, resolve-gate.ts:191).

Standing dissent: none on placement. B asks that aliases and override callers be covered too: any path through handleCheckpoint and the skip path is covered.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot:
- Field path: ParsedPhase gains the optional field approval_skill (phase-actor.ts:47-61,315-316). Arming the checkpoint gate copies it onto the gate record (hook-state-checkpoint.ts:237-247). handleCheckpoint and the skip path read it from that record (userprompt-controls.ts:141,162,237). A gate armed before this change has no field and behaves as today (C).

Correction 2026-11-01 after leaf review (slots/leaf-review-B.md, slots/leaf-review-C.md), A's pick under autopilot: the transient skip target built by transientSkipTarget (hook-state-checkpoint.ts:266-288), which CHECKPOINT OVERRIDE: SKIP uses on an unrun phase (userprompt-controls.ts:224), also carries approval_skill and gets the same refusal (B, C).

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: the phase parser `ParsedPhase` in `.claude/hooks/infrastructure/phase-actor.ts` (its closed field list and normalization), the gate record written at arming in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (the record built near `:237-247`), `handleCheckpoint` and the skip path in `.claude/hooks/userprompt/userprompt-controls.ts`, the blueprint frontmatter schema, and phase `network-human-gate` in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`.
- Open for the plan: locate the blueprint frontmatter schema and validator that accept phase keys, and add `approval_skill` there. If it lives under `.claude/schemas/`, the schema version gate (`test:schema-version-bumps`) requires a version change.
- Third gate-shaped producer: `transientSkipTarget` (`hook-state-checkpoint.ts:266-288`) builds the target that the override skip path resolves for an unrun phase (`userprompt-controls.ts:224`, resolution near `hook-state-checkpoint.ts:350`). It copies `approval_skill` from the parsed phase too, and the skip check reads it there. (A,B,C)
- A gate armed before this change has no `approval_skill` and keeps today's behavior.
- Consumers of the gate record: `resolveCheckpointGate`, `resolve-gate.ts` (`SATELLITE_APPROVAL_GATE_MISSING`), checkpoint override and outcome-delivery paths. Open for the plan: list every reader of the gate record and confirm an added optional field changes none of them.
- Exclusion: purchase-side approval checks (already present, `purchase-approval.ts:137-139,199-200,220-223`).
