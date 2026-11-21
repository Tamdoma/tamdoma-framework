# Brief: opening map, design-lane-runs, slot C

You are slot C, consultant to the chart-issues door (slot A, hc terminal t1xr). Repo: /home/ivan/Work/infra/tamdoma/framework (main). Work alone; do not read map-A.md or other slots' map files.

Reading rule: read process text by named section for the step you answer. Locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake and locks

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/INTAKE.md (seeds #733, #734, #735, #736, #737, #741, verbatim).
- Locks (operator decisions, taken, not to be re-argued; only a finding at the Fix bar — a fact with evidence and a concrete consequence if built as written — counts): forks/seed-decision-734.md, seed-decision-735.md, seed-decision-736.md in that chart.
- Session signposts (A's picks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/forks/signposts.md section Taken.
- Live surfaces to inspect on main: .claude/skills/_shared/scripts/active-set.ts, .claude/skills/_shared/libraries/mockup-paragraph-coverage/, .spec/schema.md (mockup layouts), .claude/hooks/infrastructure/handoff-resolver.ts, .claude/skills/design-create-mockup/SKILL.md, .claude/hooks/validation/validate-spec-path.ts, .claude/skills/_shared/constants/batch-slot-pool.json, .claude/skills/_shared/scripts/make-batch-slots.sh, .claude/workflow/scripts/contracts-verify.ts (EFFORT_ORACLE, ExpectedModel), .claude/hooks/tests/skill-effort-pins.test.ts, declared-surfaces.test.ts, media-intake-spine.test.ts, .claude/skills/test-audit-design-impeccable/, .claude/skills/_shared/libraries/motion-vocabulary/index.js.

## Task

Map this chart independently: for each seed, the current state on main (does the defect still reproduce; cite file and function), the material forks whose answer changes the outcome (options, what each could break or invite later), questions a practitioner would ask, pitfalls over the work's lifetime and what removes each, any Fix-bar finding against a lock, the proposed leaf split with real dependencies only, and every external operation or pre-existing key part a done-criterion would rest on (what must be observed before handoff, and whether it costs a paid model launch). Note which done-tests need a live model run.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/slots/map-C.md, under 1400 words, cite paths. Then run: hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-lane-runs/slots/map-C.md"
