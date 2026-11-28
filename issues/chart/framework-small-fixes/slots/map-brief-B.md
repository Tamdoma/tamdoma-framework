# Map brief, slot B: framework-small-fixes

You are slot B, an independent consultant to the chart door (slot A, hc terminal t1xr). Map this chart blind: do not read any other slot's map file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-small-fixes/slots/ until you have written yours.

## Task

Write an independent territory map for the six reports in this chart. For each report:

1. Check whether origin/main already fixes it (snapshot of origin/main b7b3010176 extracted read-only at /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/main; the live repo is /home/ivan/Work/infra/tamdoma/framework, whose working tree matches origin/main for every path below).
2. Name the root cause at the layer that owns the invariant, with file and function (no line-number-only claims).
3. Propose the smallest fix that removes the cause, preferring deletion over added checks, and say what it could break or invite later.
4. List the material forks (questions whose answer changes the leaf), practitioner questions and pitfalls, each pitfall with what removes it.
5. Name the done-criterion proof: the cheapest sufficient deterministic test at the real boundary.

Then propose the split: which reports share a cause and become one leaf, which are independent leaves, any report that should not be charted (with the reason under the signposts' rule 3a), and any real dependency between leaves.

## Inputs

- Intake (reports verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-small-fixes/INTAKE.md
- Session signposts and locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-small-fixes/forks/signposts.md (read `## Taken` and the hard limits; picks 1a, 3a, 4a, 5a, 6a, 7a, 8a bind this chart). No seed decision belongs to this chart.
- Operator instruction in force: "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."
- Live surfaces (paths in the snapshot /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/main and the live repo):
  - #889: .claude/skills/_shared/libraries/motion-vocabulary/index.js (and its scripts/, fixtures/)
  - #912: .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/ (matcher.ts, pairing.ts, writer-extractor.ts, mockup-extractor.ts, types.ts, coverage-core.ts) and .claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md; render counterpart closed #771
  - #927: .claude/skills/admin-activate-workspace/SKILL.md, plus any other `context: fork` positional skills using $ARGUMENTS only inline
  - #933 and #940: .claude/skills/admin-factory-update/scripts/run-factory-update.ts (gitTry, failBoth), test/fixture-harness.ts, test/*.fixtures.ts, SKILL.md Transition section; lesson history learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md
  - #934: .claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md step 5, connectors/browser-automation, the installed blepsis (`command -v blepsis`)

## Limits

Read-only. No live changes, no paid calls, no writes outside your return file.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the code files above are the subject). Name sections, never line ranges, when citing process text.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-small-fixes/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-small-fixes/slots/map-B.md"
