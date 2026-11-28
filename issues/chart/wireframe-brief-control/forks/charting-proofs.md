# Charting proofs

## Question

Q1. Do the pre-existing key parts the leaves rest on work at charting: the stage 6 replays, the override case, the three override callers, the assembly and gate replay, and the stage 6 recorder?

### Carries

forks/section-brief.md, forks/claim-hosting.md, forks/seed-decision-714.md. Standing design cheapest-sufficient-test rule.

## Findings

- 2026-11-19, door seat A on this host, no credential, framework a8cf0aa87, bun 1.4.4: `bun test ./.claude/hooks/tests/ia-spine.test.ts` → 131 pass, 0 fail. Covers the stage 6 replay (assembly and the traceability gate rerun on recorded cards and sidecars), `wf-c11` (stale override halts prep and assemble), stage 8 carry and stage 9. Cleanup: none needed, temp dirs only. Limits: recorded and hand cases only; proves none of the new behaviour.
- Stage 6 recorder `hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`: last real runs recorded in `wireframes/<case>/meta.json` (source e42d2fe4b, 2026-11-17; total_cost_usd buffalo 6.51, national 2.49, ecommerce 2.31; wall 17.5, 5.8, 4.9 minutes). Not observed at charting: a run is a paid model launch, and this host's permission classifier denied paid capture launches tonight (writer-follows-spec/forks/writer-spec-lock-findings.md). The claims-need-a-record leaf waits on this proof.

- 2026-11-24T11:49Z-11:54Z, door seat A t1xr, the operator's local Claude Code login (claude 2.1.331, no value read), framework 9948b97f87, akrogon release b39da300, grant `by: standing` (signpost 3b), N5 supplied: two paid recorder observations, each from its own throwaway detached worktree at 9948b97f87 (`bun install --frozen-lockfile`, clean tree as the drivers require). Budget: one case per recorder, the cheapest recorded one (stage 6 ecommerce 2.31 USD, stage 7 national 2.05 USD at the last recordings); the drivers take no budget parameter and each session is bounded by `session-trace.ts` `SESSION_TIMEOUT_MS` (1,800,000 ms). Reason: the leaf's criterion 1 rests on both recorder commands running on this host at the current head, last observed 2026-11-17 at e42d2fe4b; the pin-only N5 launch (local-page-plan/forks/recordings-and-split.md, second observation) proves the launch flags but not the commands.
  - Stage 6: `akrogon run-check --name wbc-capture-wireframes-ecommerce --holder <chart>/direct -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case ecommerce --evidence-root <scratch>/ev-wf`. Result: exit 0. prep-gate PREP_OK 1 pages, batch-create and wireframing "1 complete", finalize "PASS section traceability" (TRUST_FACT_GAP licences, insurance printed as findings). 3 sessions, parent claude-opus-5-5 medium and slot child claude-sonnet-5-5 high, both `--dangerously-skip-permissions`; 293 s, 2.39 USD. Log `direct/check-wbc-capture-wireframes-ecommerce-1795521258632-1296209.log`.
  - Stage 7: `akrogon run-check --name wbc-capture-seo-planning-national --holder <chart>/direct -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case national --evidence-root <scratch>/ev-seo`. Result: exit 0, check-seo-plan SEO_PLAN_OK pages=2, 1 session claude-opus-5-5, 259 s, 1.83 USD. Log `direct/check-wbc-capture-seo-planning-national-1795521224343-1296325.log`.
  - Cleanup: each driver's absence check printed case dir absent, evidence root absent, 0 trust entries; both worktrees removed with their re-recorded fixture files (nothing reached the main checkout); `git worktree list` holds no scratch entry.
  - Limits: recorders run on the pre-leaf prose, so they prove the commands, pins, dispatch and cleanup, never the leaf's claim rule or its output. One case per recorder: buffalo (6.51 USD, 17.5 min at the last stage 6 recording) and the other cases are not observed, nor the ia-spine suite on new recordings.

## Taken

A's record under full autopilot, 2026-11-19: the free observation above covers the key parts of override-keys-name-sidecar-sections and page-briefs-take-the-stem-brief. The recorder proof for claims-need-a-record waits on the operator's allowance of a paid launch on this host.

Re-read 2026-11-24 (A, door t1xr, signpost 9a of issues/chart/merge-suite-truth/forks/signposts.md): the claims-need-a-record grant no longer waits on operator approval. It is `by: standing` with the operator's 3b answer, the form the installed akrogon release 34742d4 uses after #152 retired `paid_budget` (slots/leaf-drafts/claims-need-a-record/readiness.yaml; the old count and USD bounds are the seat's to size). Its four blockers are closed (page-briefs-take-the-stem-brief, page-sources-follow-the-office, page-briefs-name-their-area, child-links-from-the-tree). The recorder proof still waits: capture-wireframes.ts and capture-seo-planning.ts launch `claude -p` with parents pinned claude-opus-5-5 medium (capture-wireframes.ts:114, capture-seo-planning.ts:82). The 2026-11-22 launch observation in issues/closed/site-review-rerecord-by-unit covers only claude-sonnet-5-5 medium. Door paid launches wait on need N5, observed denied 2026-11-23; not retried.

Re-read 2026-11-24T11:55Z (A, door t1xr, after N5 was supplied 2026-11-24): the recorder proof is done (Findings, 2026-11-24 paid observations). Both recorder commands named in the claims-need-a-record brief ran green at 9948b97f87 with the leaf's pins, so criterion 1's pre-existing key parts are observed and the leaf hands off.
