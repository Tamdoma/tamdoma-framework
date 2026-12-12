# Intake: consumer-install

## Scope

Instructions shipped to client projects that cannot work there: launch lines that name a framework `.env` nobody defined (#1038), and two authoring steps found beside them. #1037 moved to chart consumer-tests on 2026-12-10 (A's split).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1038
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1038

# Skill launch lines use `<framework>/.env` but nothing defines `<framework>`, so forked workers search the disk for a framework .env

Source: Tamdoma/tamdoma-framework#1038
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1038

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

Skill launch lines tell agents to run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local ...`. No framework file says what `<framework>` is. In a snapshot install (`framework:update`, release 2621e58, where `.claude` is a real directory and not a symlink) there is no separate framework checkout, so agents cannot resolve it.

On 2026-12-07 (satellite-network-v2, network-human-gate through network-deploy), both forked workers (`dev-cf-domain-purchase`, `dev-cf-pages-deploy`) reported they could not find the framework .env and dropped the flag. The purchase worker searched the filesystem for env files. The Claude Code safety classifier blocked that command, so the run returned with "SECURITY WARNING ... Blocked by classifier". Both runs still succeeded on the project .env.

## Location

16 files use the placeholder (`grep -rln "<framework>" .claude --include=*.md`), including:
- `.claude/skills/admin-satellite-approve/SKILL.md:45`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md:176,184,192` and `subroutines/phases/per-*.md`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md:137` and `subroutines/phases/*.md`
- `.claude/workspaces/seo/satellite-network/runbook.md:13,94`
- `.claude/docs/secret-env-operator-setup.md:105`

## Reproduction

In a snapshot-installed consumer project, run satellite-network-v2 to per-site-domain-purchase and network-deploy. The forked workers read the `<framework>/.env` launch line and look for the file. Seen on both workers in one run.

## Expected behavior

Every launch line resolves to a path an agent can use without searching.

## Urgency

Low to medium. Deploys and purchases still work because Bun skips a missing env file. The cost is wasted worker turns, a classifier block and a security warning on a paid purchase run. The handoff rule "never read another project's .env" also conflicts with a path that might point outside the project. Workaround: ignore the flag and use the project's `.env` and `.env.local`.

## Suspected cause

Agent view. `<framework>` assumes a consumer `.claude` that is a symlink into a framework checkout. The hook spells out that assumption: `.claude/hooks/infrastructure/hook-state-checkpoint.ts:290-295` computes `frameworkRoot = path.resolve(import.meta.dir, '..', '..', '..')`, with a comment about walking "through a consumer's .claude symlink". In a snapshot install that resolves to the project root, so `<framework>/.env` is the project's own `.env`. The skill text never says so. `secret-env-operator-setup.md:104-108` gives the load order but no definition. A grep of `.claude/workflow` and `.claude/skills/_shared` for a definition found none.
Files read: the paths above, as installed copies in the consumer repo, not the framework source.
Not inspected: whether symlink installs still exist, and whether any framework-only `.env` value is required somewhere.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "<framework>/.env", "framework .env snapshot install", "env-file framework root consumer", "launch line env-file", "frameworkRoot .env" and "framework env-file", limit 5 to 10 each.

## Agent findings

- #1038, A, B and C: delete the flags everywhere a client runs the line. Cost: an install by symlink would lose a framework `.env`; none of 46 installs on this machine is one.
