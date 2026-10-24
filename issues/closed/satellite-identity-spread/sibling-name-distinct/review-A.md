# Review A — sibling-name-distinct

Base: `70541b90a287e78ab4197943eab49f2ab910e5d6` (AKROGON_BASE)
Reviewed head: `c3c0ba1fa` (citation-only commit on `867c5b0f1`)

## Evidence

- Green check logs at head `867c5b0f1` (head `c3c0ba1fa` adds no code):
  `check name-rule: 0`, `check name-10site: 0`, `check name-update-peer: 0`,
  `check name-override: 0`, `check name-preview-parity: 0`,
  `check name-parity-check: 0` under `implementation/`; `verify cheap: 0`
  `check-cheap-1792589706998-3322119.log` (`verify leaf 867c5b0f1: green`).
- Full touched suites at head: 310 pass / 0 fail across
  arch-define-entity, arch-plan-satellite-network, arch-discover-providers
  test dirs (run during implement; unchanged since).
- Diff read in full: 9 files, +595/-32.

## Criteria trace

1. #322-shape clash-free — `criterion 1` test uses the sim-verified
   `aesthetics-1-d2840` config; green, 3× patient_teacher preserved.
2. Rule examples — table is the eight verbatim binding pairs; green.
3. Non-clashing sites unchanged — byte-identity baseline; site-4's recorded
   name clashed with site-3 and is correctly reallocated
   (`Methodical Sewer Desk`); trailer cites the contradiction.
4. Update avoids peer names; kept names kept — reserved peers → kept →
   overrides; `PLAN_KEPT_OVERRIDE_MISMATCH` mirrored; green.
5. Overrides reserved; clashing overrides halt naming both — failure message
   embeds both site ids; green.
6. Exhaustion is `0 clearing of N` + blockers; 20-site allocation green.
7. Failure rides `failure`/blocked/`drawReport` → `failedDraw` and
   `POOL_DRAWS_FAILED`; `checkPools` exit 1 with need/have in stderr; green.

## Nits

- N1 `arch-plan-satellite-network/SKILL.md` narrates `PLAN_DRAW_MISMATCH` for
  recorded cells but omits the new business_name clause and the
  `BUSINESS_NAME_CLASH`/`BUSINESS_NAME_EXHAUSTED` codes. Doc gap only; no
  done-criterion names skill-page wording. Promotion evidence: an operator
  reading that page could not tell which code fires on a name failure.
- N2 Design correction 3 says the name function takes "parsed pool data,
  not paths"; `businessNameCandidates` takes `HandoffInputs` (with
  `pool_paths`) and reads files itself. Plan D2 names the implemented
  signature, criterion 6 is proven through it, and no pool-path seam was
  added; the wording drifted, the intent did not.
- N3 `SNAPSHOT_READ_FAILED` on the kept-scan now enters `run_failures`,
  which blocks every affected site; the old emit-path failure blocked only
  later sites (`EMIT_RESOLUTION_FAILED`). network-plan halts identically;
  only the build-pools per-site status line differs.
- N4 `site-draws-preview.test.ts:149` casts `persona` to
  `{ business_name: string }` — flagged by `tsc -p tsconfig.skills.json`
  (needs a double cast), and `business-name.test.ts` uses the
  `{ timeout }` options form tsc also flags. The skills typecheck is red at
  base with unrelated errors, so this adds noise, not breakage; bun runs
  both forms (the options form already exists in
  `dev-cf-workers-deploy/test/deploy-core.test.ts`).

## Verdict

`nits` — all seven criteria proven green at head, no Fix-class defect found.

`akrogon phase sibling-name-distinct merge --slot A --verdict nits`
