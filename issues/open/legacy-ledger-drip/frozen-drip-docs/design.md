# Design: frozen-drip-docs

## Binding decisions, verbatim

### Operator decision QA-A1, 2026-09-28 (legacy-route-retirement, `git show 3086c7430d:issues/open/legacy-route-retirement/remove-legacy-route/design.md`)

"the old networks are frozen as deployed. No migration to v2, no move tool, no move checks. They stay live, get no new content or fixes, and can still be shut down. Reason: they do not need changes, and a move costs days plus a new look."

### Freeze kept, issues/chart/legacy-ledger-drip/forks/freeze.md `## Taken`

Operator, 2026-12-21, verbatim: "1a"

Keep the freeze on my-aesthetic-doctor-2026-q3 and hoboken-nj-aesthetics-2026-q3 as decided 2026-09-28 (QA-A1). The two docs that contradict the code (README.md:156 and admin-satellite-publish-cadence/SKILL.md:43) are corrected to say what `run-drip-cadence.ts` does on a 0.3.0 ledger (`--apply` refuses `DRIP_APPLY_FROZEN_LEDGER`, `--dry-run` still reads), and Tamdoma/tamdoma-framework#1090 closes on the 2026-09-28 decision. Reason, the round's recommendation the operator took: "they do not need changes" is the operator's knowledge, and the report saying otherwise came from an agent reading code. Foreclosed: 1b, lifting the freeze for quarterly content, and with it needs rows N1 and N2. Accepted cost: content owed on these sites, if any, stays outside the framework.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means: no new test. The engine behaviour the docs describe is already caught by the kept fixture T7 in `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (run by `bun run test:drip-cadence`), so the proof is that recorded run plus the reviewing seat reading the two changed passages against `run-drip-cadence.ts`.

## Leaf architecture

- Owned surfaces: the drip-engine paragraph of `.claude/workspaces/seo/satellite-network/README.md` and steps 4 and 5 of `.claude/skills/admin-satellite-publish-cadence/SKILL.md`.
- Source of truth: `run-drip-cadence.ts`, the `args.apply && !isCycleLedger` refusal before `configHashOf`. The docs follow it. The code is not edited. T7 in `run-fixture.ts` covers both paths: refused `--apply` with the 0.3.0 ledger untouched, and a 0.3.0 `--dry-run` that still projects full sites.
- Exclusions: no code, schema or test change. The other 0.3.0 refusals (republish, approve, audit, domain purchase, deploy) are correct and untouched. `runbook.md`'s line "content generation refuses" is correct policy and untouched. No new 0.3.0 route of any kind (forks/freeze.md, 1b foreclosed).
- State or precondition changes: none. Readers of these docs (agents running the cadence skill) stop expecting a 0.3.0 receipt.
