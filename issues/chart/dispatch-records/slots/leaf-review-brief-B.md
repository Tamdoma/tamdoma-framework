# Slot B leaf review brief: dispatch-records

Review the five draft leaves in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/dr/` as the implementer who will build them: `ISSUE.md`, then per leaf `brief.md`, `design.md` and `readiness.yaml` for fork-terminal-stop, completion-replay, denied-dispatch, retry-ownership and typed-entry-refusal. Read-only. Do not run Claude Code probes, edit nothing except your return file, and exclude `.env*` from every search.

Sources of truth:
- Fork records with their Taken sections: `issues/chart/dispatch-records/forks/*.md`.
- Probe evidence: `issues/chart/dispatch-records/probes/EVIDENCE.md`, the hook logs in `probes/hook-logs/`, and the unmodified probe transcripts in `probes/transcripts/` (gzipped, read with `zcat`).
- Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- Code at HEAD `04adae8c4`. The hook code is unchanged since `e5c0d452d` apart from `scan-skill-shape.ts`.

Check first the picks A made after your rebuttal, which you have not reviewed yet:
1. The lifecycle ledger fed by PostToolUse Agent, Bash and SubagentHandback plus SubagentStart, and the child test "latest event is a stop that passed this rule, with no SubagentStart after it" (terminal-evidence Taken 1.3 and 2, p12 rows 22 to 38).
2. The handback test applied only when the stop's `permission_mode` is `auto` (Taken 1.1, p11).
3. The handback message as the evidence the HALT and failed-status checks read (Taken 4, H5).
4. No child-to-parent cascade (Taken 6, p11 rows 16 to 19).
5. `toolDenialKind` as the denial sensor, `interrupted` and `cancelled` excluded, and nested denial through the agent transcript (never-started-dispatch Taken 2, H2, p14).

Then check each draft as an implementer:
- Each done-criterion is an observable result the leaf can prove with the cheapest sufficient test and no live run, and none names a test.
- Every criterion follows from the binding decisions, and no decision is dropped.
- Owned surfaces, literal interfaces, states and consumers match the code. Name a function the draft misses or misplaces.
- A dependent leaf names the output it consumes from its blocked-by leaf, and no dependency is missing or invented.
- The fixture approach in fork-terminal-stop's standing-design interpretation: test payloads take rule fields verbatim from logged rows, and fields the logger dropped follow the captured SubagentStop fixture. Say whether that is sufficient proof or a hand-patched recording.
- completion-replay keeps `--step <phase>` (walk-resume/residue-verdicts states the same literal interface) and adds an exact-attempt selector. A record suspended on a running shell stays unresolved under the replay.

Write one disagreement-only return to `issues/chart/dispatch-records/slots/leaf-review-B.md`. For each item, give the draft file and line, agree or disagree, and when you disagree, the evidence (file:line, probe log row, transcript line or doc quote) and the exact change you want. Agreements take one line. Context: autopilot mode. A applies your changes with slot tags or records your dissent in the leaf design.
