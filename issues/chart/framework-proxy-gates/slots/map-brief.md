# Brief: opening map (framework-proxy-gates)

You are a consultant to chart door A (address t1xr). Work blind: do not read other seats' map files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/slots/.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/INTAKE.md. Audits: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/slots/audit-B.md (P1-P18, B1-B13, keep list) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/slots/audit-C.md (C1-C10). Signposts for this door session: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-model-judgment/forks/signposts.md, section "## Taken". Rule: /home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md, section "Standing design lines", the line starting "A script decides only what has one right answer". Leaf shapes: /home/ivan/.akrogon/current/skills/chart-issues/assets/shapes.md, section "## Leaf files".

Repo: /home/ivan/Work/infra/tamdoma/framework (main). Open seeds in issues/seeds/ (for example 641, 643, 644, 645, 647, 656, 658, 659) and GitHub Tamdoma/tamdoma-framework issues.

Task: apply operator D3 strictly. For each P and C item (except those the intake says are owned elsewhere), decide whether a recorded refusal of correct output exists now (an issue, seed, chart record or verify log), citing it. Only those groups are in scope. For in-scope items, verify the audit's claim against current code (path:line) and say whether the check has a named one-right-answer source (keep), is a sourceless proxy (remove, or hand its number to the model as evidence), or is a protection check (keep).

Reading rule: read process text by named section, batch independent reads, bound output to those sections, read held content at most once, never line ranges. The full source is allowed when the source is the subject of the work.

Return, under 120 lines, with codes:
- E1..: evidence table, one line per P/C item: in scope yes/no, the recorded refusal cited, or none.
- M1..: material forks with options, pick, reason, cost, rejected options, evidence (tier, path:line, date), pitfalls with what removes each.
- S1..: proposed leaves (destination framework): what each delivers, done-criteria under shapes.md and the model-choice line, blocked-by only for real dependencies, and which issues each would carry in sources.
- Q1..: questions for the operator that only the operator can answer.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/slots/map-<your letter>.md, then run: hc send t1xr "done <your letter>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-proxy-gates/slots/map-<your letter>.md"
