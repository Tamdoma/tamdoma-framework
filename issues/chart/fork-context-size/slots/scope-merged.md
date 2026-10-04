# Merged: scope (Q18, Q19)

Sources: scope-A.md, scope-B.md, scope-C.md. 2026-10-04, HEAD 89714d0ae, Claude Code 2.1.289.

## Q18

(A,B,C) Claude Code only. Record the exclusion once, beside the page-line rule in `skill-shape-contract.md` (C). Nothing runs framework skills under Codex or Pi:
- (A,B,C) No adapter, no AGENTS.md generator, the updater copies Claude paths only (`run-factory-update.ts:266-282`, B).
- (B,C) `~/.codex/skills`, `~/.agents/skills`, `~/.pi/agent/skills` hold akrogon and blepsis skills, none from the framework.
- (C) Codex and Pi sessions on the framework repo edit `inject-context.ts` as source. 3 Codex sessions in consumer repos never touched framework skills.
- (A,B,C) The only consumer AGENTS.md (Dnd Energy) is empty.
- (B,C) There, a framework skill would get its body with a raw `!` line and no context. That is a larger, different gap (no delivery, hooks or gates), not #122.
- (B) akrogon and blepsis skills stay outside the exclusion.

## Q19

Agreed:
- (A,B,C) Changelog dates fork skills (2.1.0), `bashOutputMaxChars` (2.1.261, not needed by paging), auto-mode `!` permission rules (2.1.271). Per-command ceiling with ordered pages, cancel on non-zero exit, and PostToolUseFailure on that cancel have no changelog entry. They are proven only on 2.1.289 (p9-p11).
- (B,C) A floor already exists: `HOST_VERSION_FLOOR = '2.1.280'` (`hooks/infrastructure/effort-guard.ts:10`). It is checked after the run from transcript versions (`effort-evidence.ts:207-208`). `hooks/scripts/effort-preflight.ts` prints it and always exits 0. A missed it.
- (A,B,C) One floor in one place, not two.
- (A,B,C) Settings break paging on any version: `disableSkillShellExecution` (2.1.91) stops every `!` line, and a `bashOutputMaxChars` below 28,000 cuts every page. The live check must name them (C). Page size stays a constant and never reads the setting (C).

Split:
- S1 Floor value: raise to 2.1.289, the tested host (A, B 2a), vs keep 2.1.280 (C O4). B 2b: keep 2.1.280 only if paging is proven on 2.1.280. C: raising fails the effort guard for 2.1.280-2.1.288 with no evidence paging breaks there.
- S2 Blocking check before the worker starts: yes (A, B: refuse older or unknown hosts before launch) vs no (C: a version cannot promise B4/B5, and only the live check answers "does the host still behave this way").

A after reading B and C: drop the 2.1.289 pin. Keep 2.1.280, add a paging probe on 2.1.280 to proofs owed (B 2b), and raise the floor only if that probe fails. Still undecided on S2.

Missing:
- (C) What the live check reports for host reasons (settings, ordering, cancel), as opposed to size reasons.

## After rebuttals

Sources: scope-rebuttal-B.md, scope-rebuttal-C.md.

- S1 settled (A,B,C): floor stays 2.1.280. C ran p9 and p10 on `@anthropic-ai/claude-code@2.1.280` (transcripts stamped 2.1.280): 232,440 chars delivered in order, nothing persisted, PostToolUseFailure on the failing line after 40 ms, no SubagentStop, no fork. Limits: test skills, print mode, not the consumer permission mode, slot release read in code only. 2.1.281-2.1.288 not probed. Correction: the three behaviours are proven on 2.1.280 and 2.1.289.
- S2 still split. B: refuse a host below the floor before the worker starts, keep the live check too. C: no. Hook inputs carry no version, `claude --version` reads PATH (C saw a 2.1.280 session while PATH printed 2.1.289), and "refuse unknown" would break on every new release.
- A check of C's R2/R3: the parent session transcript stamps every line with the running version before any Skill call. This session's lines read 2.1.286 while `claude --version` prints 2.1.289. `pretool-skill.ts:99,106` already reads `transcript_path`. So a pre-launch check can read the true running version without a new hook or a version list. A recommends: refuse only below the floor, never on newer or unknown-newer versions.
