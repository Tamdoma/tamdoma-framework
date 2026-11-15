# selection-guard — blind notes, slot C

## 1. What happens to the hook?

### Pick: 1a
- Reason: The record shows helpers retry Bash after this refusal: of the 7 ledger rows (3 sessions), two sessions refused twice, once 6 seconds apart and once 22 seconds apart, the second attempts still Bash reads. The current message names the refusal and gives no way out. A message that says Fork Bash naming this file stays refused; read it with Read or Grep, and keep its name out of Bash commands ends that retry loop in the same turn, and changes nothing that blocks. Most refused commands were broad multi-part searches where the file was one target among several, so the message must say keep the name out of Bash, not only read the file elsewhere.
- Cost: Helpers still cannot read the file through Bash and must split chained commands that name it. A small leaf changes the message text. Tests assert only the code and the `[tamdoma][BLOCK][selection-writer]` prefix, so keeping code and prefix keeps them green.

### Rejected
- 1b: Saves the small leaf and keeps a known repeated cost: 7 false refusals in about 26 days, with proven immediate retries. Nothing is gained over 1a except not editing one message.
- 1c: Breaks the lock the operator already accepted. The final-shape check proved openings (an `install -m 755` copy runs in the same call, direct execution after any earlier `+x`, copies by `cp`, `cat >`, `tee`, `ln`), and it still refuses honest reads such as `grep -n "bun" select-mockup.ts`. It pays new launch paths and keeps false refusals.
- 1d: The identity idea is right, the price and reach are wrong for a guard hit 7 times a month. The marker must ride every helper Bash call, including calls that never name the script, because wrappers and copies do not name it either. Per the docs the fork cites, a rewrite with no permissionDecision can be denied by auto mode, and with `allow` every helper Bash call skips permission review: a far larger permission change than this fork. Shell facts add failure shapes: only `export X=1; <cmd>` reaches later parts of a chained command (a `X=1 cmd1 && cmd2` prefix does not), and `unset` and `env -i` remove it. No hook in this repo emits `updatedInput` today (the helper exists in hook-logger; every live PreToolUse call emits only `additionalContext` or `deny`), so 1d is also the first rewrite mechanism, plus a new env check inside `select-mockup.ts`, plus changed command text in transcripts.

### Evidence
- better-than-training · `.git/tamdoma-blocks.jsonl`, all 7 `selection-writer` rows parsed, 2026-11-13 · 3 sessions; commands are multi-part reads (grep, cat, sed, ls in worktrees and the main repo); sessions 773ba851 (19:48:35 and 19:48:41) and c0745bf5 (18:49:26 and 18:49:48) each refused twice.
- better-than-training · `.claude/hooks/pretool/pretool-bash-lease.ts` read in full, 2026-11-13 (earlier in this session) · refuses on `agentId` plus `/select-mockup\.ts/`; message is `[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present)` with no remedy.
- better-than-training · free pattern probe `/tmp/cprobe/probe-c.ts` (run `bun /tmp/cprobe/probe-c.ts`), 2026-11-13 · K1 passes direct exec, `timeout`, `env`, `find -exec`, one-call `install -m 0755 ... && /tmp/sm`, `cat >`, `ln`, `tee`; refuses `grep -n "bun" ...`, `git log -S bun -- ...`, `bun -e` file read, `bunx tsc --noEmit ...`. The real script was never run; `install` made a `-rwxr-xr-x` copy with the `#!/usr/bin/env bun` shebang, copy not executed. Same probe session: file is git mode 100644 and `-rw-r--r--` in the worktree, and its tail guards `main()` with `import.meta.main`.
- better-than-training · test search 2026-11-13 · `.claude/hooks/tests/selection-fields.test.ts:219` and `block-ledger.test.ts:198,199,207` assert the code `selection-writer` and the block prefix only; no assertion on the message tail found.
- better-than-training · call-site search 2026-11-13 · `writeHookSpecificOutput` in `.claude/hooks/infrastructure/hook-logger.ts` (section "Writes canonical hookSpecificOutput JSON") supports `updatedInput` and `permissionDecision`; live PreToolUse call sites (pretool-skill.ts, pretool-personal-browser.ts, index.ts) emit `additionalContext` or `deny`, none emits `updatedInput`.
- better-than-training · free shell probe, 2026-11-13 · `TAMDOMA_FORK=1 true && sh -c ...` second command sees unset; `export TAMDOMA_FORK=1;` child sees 1; `unset` and `env -i` children see unset.
- better-than-training · documented launch form in `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`, read 2026-11-13 · `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "..."`. This is the form a helper following instructions would use; 1a keeps it refused.

### Pitfalls
- P1 Message helps the wrong shape: refused commands were mostly broad chained searches, not single-file reads. Removed by wording the message to cover both: read this file with Read or Grep, and keep its name out of Bash commands. (Fork wording of 1a names only the first half.)
- P2 A fork with a restricted tool set has no Read or Grep to switch to. Removed by the leaf checking the recorded sessions (the refused agents finished their searches) or by the message adding a fallback: ask the main session for the file. Unproven either way in my evidence.
- P3 Message edit breaks an exact-text assertion. Removed by keeping `code: 'selection-writer'` and the `[tamdoma][BLOCK][selection-writer]` prefix; evidence above shows no test binds more.
- P4 The guard gets mistaken for a security boundary later. Removed by stating in the leaf what already holds: every option, including today's hook (an extensionless `bun .../select-mockup` passes both old and K1 rules; dummy-file probe proved bun resolves extensionless `.ts`), stops accidents, not a helper trying to bypass.

### Extra questions
- Q1a: Is this guard against honest mistakes only, or also against a helper actively trying to record a selection? All four options fail the second threat (1a and 1b via extensionless or built-up names, 1d via `unset`). If the answer is accidents only, then under a future cost re-weigh 1c's openings matter less than its remaining false refusals, and 1d's `unset` hole stops counting against it. The fork does not name the threat, and the lock was written as if launches must all stay refused.
- Q1b: Does Claude Code already pass an agent marker in the environment of a subagent's Bash calls? If yes, `select-mockup.ts` can check that directly and 1d loses its rewrite half, which removes most of my reason to reject it. Free to probe from a real fork session; I found no such variable named in this repo's hook code (the hooks get `agent_id` from hook stdin, hook-logger.ts parsing section). Model-knowledge that nothing else stronger exists: searches above found only the stdin route.

## 2. What value does --max-budget-usd get?

### Pick: 2a, USD 2
- Reason: The flag cannot hold a literal ceiling at any value: it stops after the turn in progress, and no margin guarantees that turn costs less than the margin. 2b buys a better chance, not the literal USD 2 the operator worded, and pays for it with the proof itself. Recorded sessions cost USD 0.57 to 0.72, so USD 2 is about three times normal: a runaway is still stopped, and a legitimately long run keeps the headroom to finish. Under 2b a run cut at USD 1.50 loses the proof the operator approved and still spent about USD 1.50. USD 2 as the flag value is also the plainest reading of the operator's number, with the overshoot disclosed instead of hidden behind a lower value.
- Cost: Total spend can pass USD 2 by one turn. The size of that turn is not bounded by the flag.

### Rejected
- 2b: Raises the chance the total stays under USD 2, but "most likely" is the honest ceiling, and the failure it adds is worse than the failure it removes: a stopped run is not retried, so the approved proof is cut after most of the money is spent. The money at stake between the options is about USD 0.50 plus one turn, against the chart's USD 15 cap.

### Evidence
- better-than-training · issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md P3 (2026-10-05, claude 2.1.289), read 2026-11-13 · cap 0.01 ended exit 1, `subtype: error_max_budget_usd`, `total_cost_usd: 0.084`: the stop lands after the turn in progress.
- better-than-training · recorded Sonnet sessions of this capture at USD 0.57 to 0.72, as carried in this fork's question 2 (D, 2026-11-13, in forks/named-removals.md `## Taken` item 3).
- better-than-training · `claude --help` on installed 2.1.323, 2026-11-13 · `--max-budget-usd <amount>` exists, print-mode only; run-harness-proof.md P1 ran it after the prompt with exit 0.
- better-than-training · `.claude/workflow/scripts/lib/session-trace.ts` read in full, 2026-11-13 (earlier in this session) · `SkillLaunch` has no budget field and `buildArgv` emits no budget flag; `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` calls `launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH })` once, with no retry.
- model-knowledge · a single Sonnet turn late in a long session can cost tens of cents or more, since cost per turn grows with context; no repo record I found prices one turn of this capture, so the overshoot size itself is unproven here.

### Pitfalls
- P5 The flag is set in the capture script but never reaches the process. Removed by the leaf also extending `SkillLaunch` and `buildArgv` in session-trace.ts, proven by the recorded `argv` in the capture's session.json showing `--max-budget-usd 2`. Without that, an unused field is silently dropped and the run has no cap.
- P6 Overshoot gets reported as the cap "not working". Removed by writing the expected behavior into the work order before the run: stop lands at the first turn boundary past USD 2; the result JSON's `total_cost_usd` is the record.
- P7 Budget stop reads as a capture failure instead of a stop. Removed by noting now: exit 1 with `error_max_budget_usd` in stdout means the stop fired, proof cut, no paid retry, per `## Taken` item 3.
- P8 The cap bounds this `claude -p` process only. The capture's `allowedTools` includes Bash (its LAUNCH constant), so a nested `claude -p` would sit outside the cap. Nothing in the prompt asks for one. Removed by the leaf stating this scope, or by dropping Bash from allowedTools if the proof does not need it. It computes hashes with `sha256sum` per the prompt text, so Bash likely stays; scope note is the removal.

### Extra question
- Q2a: If the run is stopped by the cap and the proof is cut, does the humanizer leaf land with the audit change marked unproven (as 2b words it), or does the whole change wait for a new operator yes on another paid run? `## Taken` item 3 says no paid retry; it does not say which of those two the leaf does next. The answer is the same cost either way under both 2a and 2b, and it decides what a stopped run means before money is spent.
