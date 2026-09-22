# Intake: factory-update-simplification (blind map round)

## Operator note (verbatim, 2026-09-21)
We need to simplify the /admin-factory-update skill. Today it's just too slow, clunky and takes a ton of time. The main intent is to be able to update from the upstream (which is this framework repo) without touching the state of the actual consumer project (which is in .spec and root workspace folders). It needs to be fast (instant if possible), without so much hassle. If the whole architecture of the skill is wrong, I'm open for changes. Consult with slot B consultant (codex). We need to come up with a solution that follows our hierarchy of importance: 1. Simplicity, clarity, elegance, 2. cost, 3. speed, 4. quality (quality is simplicity, clarity, elegance) without straying away from my intent: updating machinery from upstream, while preserving project-specific state as fast and as precise as possible.

Mid-round additions (verbatim):
- "I'm updating a consumer "All American Carpet Cleaning" right now, and it's literal hell."
- "but all of them are. The devs are complaining the updating process is slow, and full of bugs."

## Live surfaces to inspect (framework repo: /home/ivan/Work/infra/tamdoma/framework)
- .claude/skills/admin-factory-update/SKILL.md and scripts/ (run-factory-update.ts 928 lines, root-artifact-merge.ts 938, reconcile.ts 1199, risk-scan.ts 393, schema-version-check.ts, analyze-schema-versions.ts, delta-scan.ts) and test/ (8286 lines total in the skill)
- .github/workflows/release-branch.yml (release = main tree minus issues/, commit-tree with parents prev-release + main)
- .gitignore (spec tree ignored; issues/worktrees, issues/run, issues/seeds ignored; **/CLAUDE.md ignored but root CLAUDE.md is tracked)
- .claude/docs/getting-started.md (install = git clone of the framework repo; update section), .claude/docs/commands.md, architecture.md (protected root artifacts)
- Tracked top-level paths in the framework: .claude (4275 files), issues (1858), integrations, learnings, shared, docs, tsconfig.*.json, package.json, bun.lock, bunfig.toml, biome.json, akrogon.yaml, .mcp.json, .github, .gitattributes, .env.example, README.md, CLAUDE.md, muse-audit.md
- Prior locks (2026-09-18, chart issues/closed/framework-update-single-skill/chart/): one runner script with typed halts; all gates on candidate tree then one commit; issues/ restored with `git checkout --no-overlay <pre> -- issues`; full reconciliation plan in code; all five prompts kept; forwards for one release. The operator now says the architecture may change, so these are context, not locks.

## Live consumer evidence (read-only; do not write there)
- Consumer: "/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning" (git; remotes origin=project repo, tamdomasource=framework, push blocked)
- reflog: "add issues" commit 28 min ago, merge commit of 5234db466 (framework main HEAD) 8 min ago, so about 20 min wall time for one update
- report under the consumer's spec administration logs, admin-factory-update/2026-09-21-22c894bc986c-5234db466863.md: 4534 changed files; "Schema unbumped" listed 13 of 14 schemas (consumer 7 weeks behind); reconciliation repaired 0, completed 2
- Consumer-only edits to framework-owned paths since merge-base: 57 files, whitespace/eol only (git diff -w shows nothing)
- Other consumers (clinique-la-roya, corporate-site, north-fork-radiance under /home/ivan/Work/personal/MDConsultingNY; /home/ivan/Work/infra/tamdoma/website) all share the framework root commit; some lack the tamdomasource remote; tamdoma/website is 1159 commits behind release
- Measured: `bun run test:factory-update` (14 fixture files) = 16 s wall

## Task for this map
Produce a proportional territory map for the destination "framework machinery updates from upstream fast and without hassle, consumer state untouched": material forks that change the outcome, practitioner questions, and pitfalls grounded in the inspected surfaces. Use the research tiers (operator, practitioner, primary docs/code, model-knowledge with searches named). Recommend, do not decide. Name concretely what could be deleted. Consider at least: plain git merge vs overlay checkout (`git checkout --no-overlay <release> -- <paths>`) vs subtree/vendoring; which prompts/gates carry a real decision; whether reconciliation of workspace runtime state belongs in the update at all; whether the LLM is needed at all (script vs skill); what "consumer-owned" means path by path (spec tree, issues, root workspace folders like website/, CLAUDE.md, package.json, bun.lock, .env, akrogon.yaml, wrangler.jsonc); line-ending noise; remotes repair; the report/log.

## Operator addition (verbatim, 2026-09-21, during merge)
"tell slot b cosnultant to do deeper research too. I'll keep writing my thoughts as well. One: the charting needs to include measuring the improvements, e2e testing by copying the previous version of, for example All American Carpet Cleaning's older commit and then redoing the factory-update skill. These types of tests and recursive self improvement, but within the bounds of the task per issue / leaf."

## Operator addition (verbatim, 2026-09-21, after rebuttal)
"I'm also totally open on any update architecture, we don't necessarily need to fix the current one, as long as the outcome is the same."

## Operator addition (verbatim, 2026-09-21)
"Plugin only comes into play as an option ONLY if the functionality stays."
