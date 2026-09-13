# Brief: injector-and-routes

## What
One script, `.claude/skills/_shared/scripts/inject-context.ts`, prints everything a forked skill needs at dispatch: principles, kit quickref and contracts, the libraries mapped to the selected subroutines, and the subroutine documents of the selected route. The route comes from the skill's own frontmatter (`routes:` map), the phase's route name, and handoff data. Every SKILL.md and `_template` carry one injected block calling it. A replay script reproduces the exact injected prompt for any past handoff.

## Why
Workers on the Agent lane read their instructions at runtime, one file per turn, and each turn resends the whole context (36 turns and $1.74 per page). Injection at dispatch cut that to 3 turns and $0.37 per page in the website repo. Today the framework has no injector and no `!` line in any skill, and the route can come from three places including the model's own choice.

## Done-criteria
1. `.claude/skills/_shared/scripts/inject-context.ts` exists, resolves the repo root from its own file location (never cwd or CLAUDE_PROJECT_DIR), reads the skill's frontmatter `routes:` and `context_loading`, the route name passed as an argument (absent means `default`) and the handoff at the given path, and prints principles, kit files, mapped libraries and the route's subroutine documents. A listed file that does not exist exits non-zero with the path in the message.
2. The consumer-repo script at the D & R Maintenance project was read and each difference from this repo was handled, recorded in the leaf log: route input (skill routes instead of handoff.subroutines), the workspace-to-principles map matches `.claude/skills/_principles/`, and the flat `libraries.required` fallback.
3. `routes:` is a documented frontmatter field in `.claude/skills/_template/SKILL.md` and `.claude/workflow/skill-shape-contract.md`: a map of route name to ordered subroutine list, `default` required for every skill with a subroutines folder. Every skill with subroutines declares at least `default`. The hook-side schema check for the field is out of this leaf (handoff-contract-slim).
4. Every SKILL.md under `.claude/skills/` (excluding `_shared`, `_principles`) and `_template` contain one injected block: the handoff `cat` and one `!` line calling inject-context.ts with the skill name, the handoff path from `$ARGUMENTS` and the route name. Batch skills are not created here.
5. `.claude/skills/_shared/scripts/replay-injection.sh <handoff>` prints declared versus injected documents for that handoff by running the same `!` lines.
6. A test under `.claude/hooks/tests/` (or a script check wired into contracts:verify) runs the injector against a fixture skill and handoff and asserts the printed sections, the missing-file error, and that dev-build-astro with route `default` prints only its `always` libraries plus the route's mapped libraries.
7. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
