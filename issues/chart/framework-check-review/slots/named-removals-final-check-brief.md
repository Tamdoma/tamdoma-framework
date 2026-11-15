# Brief: named-removals final-shape check (round: operator reply 2026-11-13T12:14:55Z)

You are a consultant slot for the chart door. This is one focused check of a proposed final shape, not a new map and not a review of the whole round. Answer only what is asked under "Your task".

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text. You still choose your own evidence in code and records, and may locate other needed sections under the same rule.

## Context you receive

- Repo: /home/ivan/Work/infra/tamdoma/framework (HEAD 81ee7dd920). Do not edit any repo file. Free reads and free scratch probes outside the repo are fine. No paid call, no model launch.
- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/named-removals.md, sections `## Question` (the round as asked) and `## Taken` (the operator's answer). Read both.
- Operator reply, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`. Only "c2" belongs to this chart. It accepted `checks 1a 2a 3a 4a 5a 6a 7a, with a $2 hard stop on the paid test`.
- Lock carried from question 1 (B's challenge, accepted): 1a approves the repair intent only. The hook stays as it is until a rule keeps every known launch form refused. No general shell parser. No new permission for a form that cannot be classified.

## Proposed final shape, corrections marked

Everything in `## Taken` stands. Two corrections add mechanism. Each is marked **K1** or **K2**.

**K1 (question 1, the matching rule).** In `.claude/hooks/pretool/pretool-bash-lease.ts`, a call with `agentId` set is refused when the command text matches `/select-mockup\.ts/` AND matches `/\b(bun|bunx|node|nodejs|npx|deno|tsx|ts-node|npm|pnpm|yarn|chmod)\b/` anywhere in the command (no segment splitting). The main session is unaffected, as today. `chmod` is in the list because the script is tracked as mode 100644 with a `#!/usr/bin/env bun` shebang, so running it without an interpreter word needs a mode change first.

Free probe by A, 2026-11-13, pattern test only (no hook run, no ledger write): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1fc79b7a-d2e8-4b83-98cb-b76ab3dc2a06/scratchpad/q1probe/probe.ts with the seven real ledger commands in rows.json beside it. Run it with `bun probe.ts` in that folder. Result: 21 of 21 read forms pass (the 7 recorded rows among them), 34 of 34 launch forms refused (B's earlier `bun -e` form with a quoted `;` and `Bun.spawnSync(process.execPath, ...)` among them), 4 print-only or mixed forms stay refused.

Stated costs of K1:
- Stays refused (false refusal): a command that prints or searches for the launch text (`echo "bun ...select-mockup.ts"`, `grep -rn "bun .*select-mockup.ts"`), a read that also names a file such as `bun.lock`, and a read chained with an unrelated `bun` or `node` command.
- Newly passes: copying the file (`cp select-mockup.ts /tmp/x.ts`). Running the copy in a later call does not name the script, so neither rule sees it. The old rule caught the copy step by accident.
- Passes under both rules: a name built from a variable, and a mode change made in an earlier separate call by glob followed by direct execution.

**K2 (question 3, the USD 2 stop).** The humanizer leaf passes `--max-budget-usd 2` to the one paid capture's `claude -p` launch (`.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, launched through `launchSkillSession` in `.claude/workflow/scripts/lib/session-trace.ts`, which today builds `claude -p --output-format json --model ... --effort ...` with no budget flag). One invocation, no paid retry whatever the outcome. The capture keeps its own pin `claude-sonnet-5-5`, effort `medium` (its `LAUNCH` constant), as the round named. Earlier observation, issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md P3 (2026-10-05, claude 2.1.289): `--max-budget-usd 0.01` ended a `-p` run with exit 1, `subtype: error_max_budget_usd`, `total_cost_usd: 0.084`, so the cap stops the run after the turn in progress and spend can pass the cap by one turn. Recorded Sonnet sessions of this capture cost USD 0.57 to 0.72 (D, 2026-11-13).

Stated cost of K2: "hard stop" means the run ends at the first turn boundary after USD 2, not at exactly USD 2.

## Your task

For K1 and K2 only, answer:

1. Does the correction keep what the operator approved? Name any way it widens or narrows the approval.
2. K1: name any launch form an honest helper agent or an ordinary script could use that the rule passes, and any read form an honest helper commonly uses that the rule refuses. Prove each with a free probe you ran (command and result), or mark it unproven.
3. K2: name any reason the flag would not reach the launched session through `launchSkillSession`, or would not stop it, with file evidence.
4. Anything else in the proposed shape that conflicts with `## Taken` or the lock above.

Disagreements only. Write "agree" for a point you have nothing against. Tag each line with your evidence tier (better-than-training for code and records you read, model-knowledge only with the searches that found nothing stronger).

## Report

Write your return file, then run `hc send t3k "done <X>: <return path>"`, where X is your slot letter. Return paths:

- B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/named-removals-final-check-B.md
- C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/named-removals-final-check-C.md
- D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/named-removals-final-check-D.md
