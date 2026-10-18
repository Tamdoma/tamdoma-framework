# Slot B: leaf draft review, satellite-deploy-truth

Review as the implementer. The drafts are in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sdt/` (account-access, dilutor-liveness, pages-replay, url-serving: ISSUE.md plus brief, design, readiness, state). Decisions: the three `## Taken` sections in `issues/chart/satellite-deploy-truth/forks/`. CHART.md has the route. url-serving stays held for a live grant, so review it for correctness only.

Check:
1. Each done-criterion is checkable, proven by the cheapest real-boundary test, and has a deliberate break or red-first case.
2. Cited lines and interfaces are correct at origin/main 162fa4a30.
3. Owned surfaces are complete (nothing a criterion needs is missing, nothing extra). pages-replay incorporates your R3 and the account-access removal of whoami.
4. Proof records in readiness.yaml cover each external operation the brief names, with honest limits.
5. Anything that forces the implementer to guess.

Reply only with disagreements as F1, F2 and so on, each with evidence and the exact fix. Write `issues/chart/satellite-deploy-truth/slots/leaf-review-B.md`. Read-only. No `.env*`, no `.spec/orchestrator`, no Cloudflare calls.
