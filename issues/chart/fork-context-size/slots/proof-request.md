# Proof request: the two pre-handoff probes (32a)

2026-10-04, HEAD 89714d0ae. Operator chose 32a: the door proves these two before handoff. Read forks/checks-acceptance.md and forks/delivery.md for context. You ran p9/p10, so you run these. Do not use `--dangerously-skip-permissions` anywhere. Work only in a scratch folder under your scratchpad. Write the record to the exact path in your prompt.

## P1 Near-280K arrival
A forked skill (`context: fork`) with ten `!` page lines, each printing a page of 27,900-27,990 JavaScript-length characters (total about 279,000, the most 31a allows once the fingerprint line is counted inside each page). Each page ends with one fingerprint line in the 31a shape: page N of 10, full length, sha256 of the full joined bodies. Put one fact only in page 10's body (e.g. a code word) and ask the forked worker to report it and the ten fingerprint lines.
Pass: child transcript's initial user prompt holds all ten pages in order, no `<persisted-output>`, joined bodies hash to the fingerprint, the worker reports the page-10 fact. Run on the installed current Claude Code and on 2.1.280 (as you did for p9).

## P2 Page-command permissions under framework settings and hooks
A scratch consumer with the framework's `.claude/settings.json` (its permissions and every hook, including PreToolUse Bash and Skill) and the `.claude/hooks` tree it needs, plus the P1 skill whose ten page lines use the planned command shape (`bun .claude/skills/_shared/scripts/inject-context.ts ... --page N` or the closest shape the injector will take, a scratch script at that path is fine).
Launch without the skip flag, in the permission mode the framework settings give (no `defaultMode` is set, so default). Print mode with the Skill tool allowed is acceptable if you state that an unanswered prompt would show as a denial there.
Pass: all ten page commands ran, no permission prompt or denial for any page line, no framework hook blocked or altered them. Record whether PreToolUse Bash hooks fired on the `!` lines at all.
If the framework hooks need state the scratch consumer lacks, say exactly what failed rather than stubbing the hook.

## Record (per probe)
Command and inputs, identity (Claude Code account reference only, no secrets), Claude Code version, date, observed result with transcript path, cleanup done, and limits: what the probe does not prove.
