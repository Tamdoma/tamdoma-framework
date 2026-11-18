# Rebuttal E: installed-site-recovery

## One misstatement

The merge says E keeps #678 and #680 apart. My map joined them in one leaf (L5). The merge's split leaf list is still the right outcome, for a reason Q4 below gives: after the Q4 settle, the two fixes share no code.

## Q1: foreign rule with the same source as a region rule

Identical target: allowed. I withdraw my refuse-both pick. The seed itself is the proof shape: Doctor Lanna's file already held both emitted lines (INTAKE #675, lines 138-139 of the consumer file). Refusing an identical twin forces a hand delete for no serving difference, and with the region placed first the foreign twin is inert. The duplicate check at `verify-redirect-continuity.ts:227` should treat a same-source, same-target foreign and region pair as one rule.

Different target: refuse at emit, naming both lines. Not "recorded for map review": map review already ran (`extension.yaml:30`, checkpoint on `redirect-map-review`, before emission), and a conflict found at emit would otherwise be settled silently by file position.

## Q3: gated build-verify callers after Q2

Blueprint callers: `local-business-website.md:227-235`, `national-brand-website.md:216-224`, `ecommerce-website.md:216-224`, `advertising-landing-page.md:186-194`, plus page-assembly-finalize phases (local-business lines 217-221). Every one runs `data-extraction-prep` earlier in the same walk (local-business lines 161-165), whose route includes `phases/setup`, and `setup.md:78` installs the kit writers; their only `entry_phases` entry, `wireframing-prep`, is before prep. So inside blueprints, no gated build reaches a pre-build-origin project once Q2 lands. Remaining exposure: direct-mode dispatch of the gated routes (`default`, `build-verify`, `page-assembly-finalize`).

Pick: named recovery command, with the refusal separating missing from stale and naming it. I withdraw build-time install: no blueprint caller needs it, and patching `astro.config.mjs` inside a verify dispatch writes a consumer file that dispatch was not asked to change. Against the migrate-to-baseline home: that script halts `PREFLIGHT_UNRECOGNIZED_SHAPE` on Glow's real config (merge, C), so recovery there is coupled to widening that preflight first.

## Q4: the accepted-residue close path (#680)

Pick: C's path. Make completion excuse accepted log residue, then `recheck-completion.ts` is the close command. Evidence: `skill-completion.ts:322` raises `LOG_RESIDUE` from the log's coverage facts, `:340` turns any log failure into a gate skip, and `:372-376` excuses only produced gate findings that are accepted-current. The log file still says residue after acceptance, so recheck re-raises `LOG_RESIDUE` and gates never consume. Excusing a `LOG_RESIDUE` whose obligations are all accepted-current, in the same shape as `:372-376`, lets that one replay run the skipped gates, promotion and the completion commit, which is what `residue-triage.md:25` requires before close.

Against the bare advance, and against my own map pick of acceptance calling it: `advance-phase.ts:655-672` excludes route-bound gates from close coverage by design and runs no promotion. It closes the tuple and nothing else today (`:228-231,873-895`), so printing it as the answer ratifies a close the runbooks forbid. This is also why #680 no longer belongs with #678: the fix sits in completion, rewind sits in progression writers.

## Q6: plan under `user/`, and `consumers:`

Nothing hardcodes the plan path: the blueprint constructs the Phase 3 handoff carrying `execution_plan_path` (`technical-seo-fix.md:95,106`) and verify reads it from `phase_handoff.inputs` (`remediation-coverage.md:37`). What breaks is the contract around it: lines 94 and 137 name the deliverables path as the phase deliverable, so a `user/` plan survives only while every handoff is hand-carried (seed #661's workaround), and any re-drafted handoff looks at the documented path. A main-writable path only works if the blueprint renames its own deliverable there: a relocation, not a fix for inline writes.

No code or doc reads `consumers:`. A grep over `.claude/hooks/` and `.claude/workflow/` finds only `shared-promotion.ts:327` seeding `consumers: []` and `:433` carrying it through a replace. Delete the append at `technical-seo-fix.md:119`; that removes my F1 question about a shared-tree lane.

## Two picks I move

Q5: I withdraw adoption. The origin point in the merge is imprecise, since the record is written from the current local root (`shared-promotion.ts:326`), but the pick still fails: a root-level replace carries the record into local and removes the shared root (`:440-445`), so adopt-then-proceed destroys the legacy pack with no archive, against the pinned refusals at `promotion-recheck.test.ts:396,675`. The archive-first recovery command (B,C) stands.

Q6 window scope: I take the C,D restriction over my drop-the-condition pick. `matchDeclaredOutputWindow` (`hook-state-tracking.ts:2564`) matches by path alone, so B's concurrent-forked-window case is real; honoring a main caller only through a registry-inline dispatch window closes it at no extra machinery.
