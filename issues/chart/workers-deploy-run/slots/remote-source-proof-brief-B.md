# Fork notes brief, slot B: remote source proof

You are slot B. Write blind fork notes as defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (the five parts per question). This is your own position, not a review of anyone.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/remote-source-proof-B.md

## Permitted context
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/INTAKE.md (Scope, and Source #178 at lines 66-88). Code is at main 3bbc65b06; line numbers in the intake may have moved.
- Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md, Taken 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it.
- Related forks, questions only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/review-deploy-route.md and forks/headers-owner.md.
- Code: anything under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/ and the blueprint/phase files that run deployment-prep and bring-up.
- Do not open forks/remote-source-proof.md, any other file under slots/, or CHART.md. Do not open any .env file.

## Question
When static bring-up finds the source is not on the remote, does it stop with a repair step or push it, and does it reuse the verifyRemoteProductionCommit call EmDash bring-up runs?

### Carries
- systemic-structure Taken 4a (above).
- Operator wording in INTAKE: source proven on the remote before any Cloudflare change.

## Also answer
- What "on the remote" must mean exactly (which branch, which commit, which directory), with the code that would check it.
- Whether pushing from static bring-up would need operator consent, given what review_deploy and go_live already do.
- What a blueprint run looks like end to end under your pick (who commits, who pushes, when).
