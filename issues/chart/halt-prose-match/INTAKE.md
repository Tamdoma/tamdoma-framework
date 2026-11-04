# Intake: halt-prose-match

## Scope

Destination: framework. The skill completion hook reads a worker's prose reply and records a HALT when the prose contains "no halt:", so a passing gate cannot close (#545).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#545
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#545

# Skill completion hook records a HALT when a worker's prose reply contains "no halt:", so a passing network-review-verify gate cannot be closed

Source: Tamdoma/tamdoma-framework#545
URL: https://github.com/Tamdoma/tamdoma-framework/issues/545

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Network `sbb-greenwich-ct-2026-11`, blueprint `satellite-network-v2`, 2026-11-03. The `test-audit-satellite-network` gate run `2026-11-03-review-verify-sbb-greenwich-ct-2026-11-r8` passed: `repairs: []`, 10 passing `review_results`, and a log with `result: DONE`, `coverage: complete` and stamp `{"status":"completed",...,"repairs":0}`. The worker's reply began: "The rendered-review gate passed with no halt: the repairs envelope is empty and all 10 site reviews pass."

The PostToolUse hook reported:

```
Skill test-audit-satellite-network blocked: HALT — file: none, field: none — halt: the repairs envelope is empty and all 10 site reviews pass.. Log: …review-verify-r8.md
```

After that:
- `advance-phase.ts --from network-review-verify --gate-handoff …-r8.json` refused: "gate record … carries failure_evidence and is neither superseded nor accepted".
- `recheck-completion.ts` returned the same blocked message as unresolved.

## Location

`.claude/hooks/posttool/skill-completion.ts:335`:

```ts
const haltOrFailedMatch = typeof evidence === 'string' ? evidence.match(/HALT:[^\n]*|status:\s*failed/i) : null;
```

Used at lines 361 (failure evidence) and 405-406 (`blockedResult(..., 'HALT', ...)`).

## Reproduction

A forked skill whose final reply contains the lowercase text "halt:" anywhere, such as "passed with no halt: …". Seen once. The same run's log is clean.

## Expected behavior

Not provided. The operator expected a run whose log reports DONE and complete, and whose reply only mentions that no halt fired, to close as completed.

## Urgency

It blocks the phase gate on a passing run. Workaround: re-dispatch the gate as a new round, telling the worker not to write the word "halt", so the new record supersedes the false one. That costs one extra verify run.

## Suspected cause

Supported hypothesis: the halt signal regex `/HALT:[^\n]*/i` is case-insensitive and unanchored. It matches any "halt:" in free prose, including a negation like "no halt:", and the match then becomes failure evidence and a `HALT` blocked result. Line 406 tests `/^HALT:/i` on the matched text, which also passes for lowercase "halt:".
Whose view: agent.
Files read: `.claude/hooks/posttool/skill-completion.ts` lines 12, 162, 268, 306, 335-407. This is the consumer's vendored framework copy, not the upstream source.
Not inspected: `recordSkillHalt` (line 871 onward) and whether other hooks share the pattern.
Related reports: Tamdoma/tamdoma-framework#341 (closed) is a different gate-close failure (LOG_FACTS_UNRESOLVED). No covering report found. Searched "no halt failure_evidence" (limit 5) and this account's reports from the last 2 days, all states.

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
