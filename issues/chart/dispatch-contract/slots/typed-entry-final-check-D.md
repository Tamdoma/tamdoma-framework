# Final-shape check, fork typed-entry, option a, slot D

Read 2026-11-12 at HEAD d8314d882d. Evidence is tier better-than-training (code and docs read today). Paths are under `.claude/`.

- Log-location pointer and remover (1): buildable, with two corrections.
  - C1 The pointed sentence is a template: `.spec/workspaces/<active>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md` (`workflow/orchestrator/mini-blueprint-plan.md`, locate step). The write hook accepts only a `YYYY-MM-DD` date and a slug of lowercase letters, digits and hyphens (`hooks/validation/validate-spec-path.ts`, workspace log pattern). The agent builds the slug from free text. The done-criterion must test a filled path made the way the entry tells the agent to make it, including a request with capitals, spaces or underscores. A test of one hand-picked good path proves nothing about the entry.
  - C2 The template needs an active workspace (`<active>`). The merged notes had "no active workspace: the entry stops with the resolver's own message". Taken dropped it. B's draft with no `.spec` workspace returned RESOLVED, so the resolver does not stop on its own. Carry the stop into the entry text, or say which path the entry uses with no workspace.
- Cut of the live typed run: accepted as a cut, with one correction.
  - C3 Probe H1 proves the expansion and the skipped PreToolUse. It does not prove that the agent dispatches the planner instead of planning in its own context, and no test in the done-criteria covers that. The leaf should state this as a named limit, and name the live typed run as the first use of N1 if the operator grants it. My standing dissent reduces to this.
- Everything else in Taken: none. Typed text passed as data is covered by remover (5). The safest form is a handoff file passed with `--existing-handoff`, not free text inside a shell `--overlay` argument (`workflow/orchestrator/invoke-contract.md`, draft command).

Verdict: accept a with corrections C1, C2 and C3.
