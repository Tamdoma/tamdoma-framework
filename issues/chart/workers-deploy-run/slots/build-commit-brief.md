# Fork notes brief: build commit (remote-source-proof Q2 reopened)

Task: write your own blind fork notes for the question below, as defined in "Blind peer exchange" of /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts per question). Research it yourself; inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 3bbc65b06). Read-only: change no code, run no deploy, push or Cloudflare/GitHub write.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/build-commit-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/build-commit-C.md.

## Intake
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/CHART.md (Destination) and INTAKE.md (#178).
- Probe evidence that reopened the question: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/probe-p1-log.jsonl, from /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/probe-p1.ts (run 2026-10-16 on a throwaway repo and Worker, all cleaned up).

## Question
A build started through the API by branch (`client.triggerBuild(trigger, branch)`, the call static bring-up uses) succeeded and served the pushed commit, but its build record has `build_trigger_source: manual` and `commit_hash: ""`. So the taken Q2 check has nothing to compare.

Q2: How does bring-up make sure its first build compiled the pushed commit before it records the site live, and does that fix cover only static bring-up or every place that starts a build after a push?

## Carries
- Q1 taken (operator 2026-10-15 "1a"): static bring-up pushes the source itself, then proves the configured repo's production-branch tip equals the captured local HEAD (`verifyRemoteProductionCommit`, equality not ancestry) before any Cloudflare change; never force; dry run pushes and proves nothing. Probe P1 confirmed this behaviour.
- Q2 as taken (operator 2026-10-15 "2a"), verbatim binding: "After `pollBuild` succeeds, read `build_trigger_metadata.commit_hash` of that build and halt with a typed code when it differs from the captured commit. `persistLiveCommit` records the captured commit only after the match." Its condition: "If the field is empty for API-started builds, Q2 reopens with the operator." Foreclosed by the operator: accepting the race (2b).
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/review-deploy-route.md (Taken), /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md (Taken 4a: check everything outside the route before any real change, then each step's output before the next step consumes it).
- Any new outside call an option needs gets one real probe before handoff; name it in your pitfalls if your pick needs one.
