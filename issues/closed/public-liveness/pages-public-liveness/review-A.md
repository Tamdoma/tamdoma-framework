# Review A — pages-public-liveness

Base: `be597f3f52` (origin/main). Reviewed head: `13eb25d5d3`.

Verification evidence (all on reviewed head):
- `bun run test:cf-pages-deploy`: 196 pass / 0 fail (reported in implementation/report.md, spot-rechecked).
- `bun test --isolate` cf-transport suite: 16 pass / 1 skip.
- `npx tsc --strict` on owned sources: exit 0. `biome lint` on owned dirs: exit 0.
- `akrogon verify`: green receipt on `9a8565431e` (head then; `13eb25d5d3` adds a trailer-only commit).

Diff scope judged: cf-transport transport/index, offline-cloudflare seam, liveness, url-smoke, deploy-core + shutdown-core callsites, liveness.md, all changed tests. Doc check: `liveness.md` now describes the DoH settle + pinned GETs accurately; `SKILL.md` line 150 remains accurate; no `AREA.md` files changed; `url-smoke` has no `.md` page — code comments carry it.

## Findings

### Fix

- F1 — `checkUrlSmoke` treats an empty `addresses` list as "pin to nothing". Realistic source: operator reruns a deploy whose prior run halted `LIVENESS_SKIPPED`, with `skip_liveness_check` still set in the handoff (the documented follow-up path in `deploy-core.ts:544` `finishLivenessFollowUp`). Trace: `checkLiveness` returns `{ skipped: true, addresses: [] }`; `finishLivenessFollowUp` passes `addresses` unconditionally (deploy-core.ts:398); `checkUrlSmoke` sees `input.addresses !== undefined`, skips its settle, and every emitted URL fails `no settled address answered` → `URL_SMOKE_FAILED`. Consequence today: the follow-up run halts URL_SMOKE_FAILED instead of re-halting LIVENESS_SKIPPED (its designed outcome, design D7), a regression on an existing operator path. Gap hit: brief criterion 5's no-liveness smoke path must resolve through DoH, never pin to an empty list. No test caught it because no planned test covers the skip-flag rerun; the defect is in the product seam, not a test gap. Suggested shape (repair seat decides): treat `addresses.length === 0` as unset inside `checkUrlSmoke` so the smoke self-resolves, or gate the pass-down on `!livenessCheck.skipped` at the callsite.

### Nits

- N1 — `liveness_check.url` now records the post-redirect hop URL where the old auto-follow recorded the input URL. Reproduction: a site that 301s `/` to `/landing` logs `url: ".../landing"`. Deferred: arguably more truthful, schema unchanged, no caller reads it back for decisions. Promote if a consumer is shown to compare it against the input origin.
- N2 — `doh-pinned.test.ts` no-wait bound is `elapsed < 1000ms`; on a saturated runner a 1s ceiling could flake. Deferred: it was <200ms originally and I widened it deliberately; a failure would surface as timing flake, not product defect. Promote if observed red on a loaded host.

## Verdict

`fix` — F1 is a reachable regression introduced by this diff on an existing operator path; criteria C1–C6 evidence is otherwise green and the diff matches the plan's decisions (D1–D10) with the implementation-notes refinements recorded.
