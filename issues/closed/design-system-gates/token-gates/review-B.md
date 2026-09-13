# Review: token-gates (slot B)

Base: `20816b5b316de5a424eba23bb91363577a4fd98d`
Reviewed head: `18ea3ad89ee88c15cf887b00d4859dc8ddc7c701` (code head `37a75d2cf901903fdd8efa2f665f9bc339af9b52`; `18ea3ad` only removes the misplaced `issues/` plan file from the branch)

## Scope checked

11 files, +294/−8. Verified against plan D1–D7 and brief done-criteria 1–3.

## Findings

### Fix

None.

### Nits

- **N1 — `posttool-skill.ts` wildcard support was a silent prerequisite.** Plan D3 specified `phases: ["*"]` but the runner only wildcarded the legacy `phase` string; the worker's one-line fix (`!includes(currentPhase) && !includes('*')`) is correct and minimal, and the selftest proves the gate now fires in every phase. Recorded as a nit because the plan under-specified the runner gap; the fix itself is right.
- **N2 — `--stamp` on a missing file exits 1 with a plain usage error, not a HALT code.** Consistent with `verify-satellite-tokens.mjs` arg-missing behavior; cosmetic.
- **N3 — Legacy list-form `contrast_verified` cleanup stops at the first blank line.** A list separated from its key by a blank line would leave orphan lines; no fixture or template produces that shape. Ceiling noted by the worker.

## Verification evidence

- `bun run test:token-contrast` → `[PASS] token-contrast fixtures verified` (missing role → `CONTRAST_SURFACE_FOREGROUND`; palette edit post-stamp → `CONTRAST_VERIFIED_STALE`; stamp→verify round-trips).
- `bun run hooks:selftest` → 1455 pass, 0 fail, 106 files — includes the updated `verification-gates.test.ts` (36 pass) exercising the wildcard gate end-to-end through `posttool-skill.ts`.
- `bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (warnings pre-existing).
- `tsc -p tsconfig.skills.json` → 323 error lines, identical to main baseline; zero in `verify-token-contrast.ts`.
- AREA.md check: `.claude/skills/AREA.md` names no per-skill script paths; nothing missing.

## Criteria trace

1. `finalize/brand-tokens.md` fails on missing foreground — gate runs `parseContrastTokens` on `${deliverable_dir}/tokens.yaml` in every phase; subroutine also stamps post-write. Covered.
2. `targeted/apply-change.md` re-runs gate and rewrites `contrast_verified` — Domain Notes bullet + digest staleness makes a skipped re-verify fail the post-skill gate. Covered.
3. Fixtures — `--self-test` covers all three cases, wired as `test:token-contrast` and into `framework:verify:core`. Covered.

## Verdict

ready
