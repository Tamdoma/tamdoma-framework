# Fork notes brief: capture plan (stub-recordings live captures), 2026-10-16

Task: write your own blind fork notes for the two questions below, as defined in "Blind peer exchange" of /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts). Research it yourself; inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 1f2201dea), and Cloudflare/Wrangler documentation where it matters (cite URL and date read). Read-only: change no code, run no Wrangler or Cloudflare call. Never open, print or grep `.env` or `.env.*` files; use `--include` filters or `--exclude='.env*'` on every grep. Report credential variable names only, never values.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/capture-plan-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/capture-plan-C.md. Edit no other file.

## Intake
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/CHART.md (Destination only).
- Locked decision this serves: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/stub-recordings.md, section Taken (items 1a-5a and Binding). Read its Question and Taken only.
- The fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/capture-plan.md (Question and Carries).

## Question
Q1 (captures): Before handoff the door (A) runs real Wrangler calls to record each production argv a fake answers today, at each pin (Pages 4.54.0; Workers 4.143.1 for both `wrangler-version.txt` and `wrangler-emdash-version.txt`, which admin-emdash-fleet also uses), with its success case and each reported real failure. Produce the case list per pin directory from production callers (dev-cf-workers-deploy, dev-cf-pages-deploy, admin-emdash-fleet, dev-build-emdash run-upgrade, `.claude/workflow/scripts/lib/satellite-live-wrangler.ts`), and say for each reported failure how it is reproduced for real: what fixture, what identity, what cleanup and read-back, and the worst-case leftover if cleanup fails. Reported failures to locate yourself include: `whoami --json` refused on 4.54.0, `d1 export` refused for FTS5 virtual tables on 4.143.1, `kv namespace create` giving `Authentication error [code: 10000]` for a token without Workers KV Storage Edit, `deploy` stopping at "The following bindings need to be provisioned", `d1 execute --file` giving `{"D1_RESET_DO":true}` on foreign-key order, and `r2 object delete` printing "Delete complete" on a locked object while get still returns it. Say which identity the captures use (the registry the production callers resolve), and how many minutes the whole capture takes, labelled an estimate.
Q2 (re-capture home): where should the capture tool live so the operator can re-record after a pin bump or a new production argv: in the repo as a command a leaf lands, or only in this chart's folder? Say what the leaf must prove for its choice.

## Carries
- Stub recordings Taken (above), binding: recordings beside each pin keyed by tool, one shared replay helper, unrecorded argv fails, re-capture run by the operator, delete success decided by read-back.
- Chart-issues rules: proof fixtures are disposable by default with a named cleanup sequence and authenticated absence read-back; a fixture stays after its proof only by agreement before creation, naming purpose, owner, removal date, exposure and cleanup route; a cleanup failure never becomes retention afterward. A required probe that is declined holds the handoff; scope is not narrowed without the operator.

## Operator corrections, verbatim
- 2026-10-10: "My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- 2026-10-10 (stub-recordings 2a): "Keep in mind we're gonna move to CFCLI very soon. Look it up online. It's just been released reently. So this is just temporary until we fix everything, but make sure it works."
- 2026-10-15: "Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
