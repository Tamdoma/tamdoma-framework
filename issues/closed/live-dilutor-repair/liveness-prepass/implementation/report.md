# Implementation report: liveness-prepass

Serial-solo run (plan holds one unit per wave, so A implemented without workers).

## Changed files

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (+94): the liveness pre-pass between the site-package pre-pass and the `renderer_upgrade` intent write, per plan D1–D5. `runNamedCheck('check-dilutor-liveness', handoff)` per target inside `if (!devSource)`; `CheckResultHalt` collected into one `RenderNetworkHalt` (code `DILUTOR_LIVENESS_UNVERIFIED` when any row is `challenge`/`unverified`, else `DILUTOR_LIVENESS_FAILED`; null site; message one `<site> <url> <outcome>(<reason>)` per non-live row, `<site> (no cited dilutor URLs)` for a zero-row halt); a non-`CheckResultHalt` `AuditHalt` becomes `RenderNetworkHalt(own code, siteId, message)` at once; both paths recorded through `recordPrepassFailure`. Added `runNamedCheck`, `AuditHalt`, `CheckResultHalt` to the existing audit-core import plus a local `LivenessRow` interface (audit-core untouched, per plan D1).
- `.claude/skills/dev-render-satellite/SKILL.md`: the halt line now names the liveness pre-pass codes, the `DILUTORS_*` early stop and the dev_source skip.
- `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`: committed at plan (`3d9db3b9bf`), unchanged here.

## Base / head

- Refresh: base `1ad01e58c0` → `f3bd730ecc` (origin/main at implement start), head `3d9db3b9bf` → `1721821d02`; rebase clean, test commit replayed.
- Committed head under proof: `1721821d02`.

## Commands and results

- `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` on `1721821d02` — 5 pass, 0 fail, 3.77s. `check impl-proofs: 0`, `implementation/check-impl-proofs-1794611572858-577660.log`. Proves criteria 1–5 (criterion 2's reachable part; see limitation).
- `bun run hooks:typecheck` — clean (tsc --noEmit -p tsconfig.hooks.json).
- `akrogon verify` — `verify leaf 1721821d02c2b0a2cd53fad218d3bc13934fb25f: green` (all `checks.cheap` commands on fresh checkout).
- Deliberate breaks (implementation-era red, per plan condition checks):
  - `if (!devSource)` guard removed → criterion 5 red (`RenderNetworkHalt: dilutor liveness pre-pass failed: site-1 http://127.0.0.1:35359/challenge challenge`). `check devsource-break: 1`, `check-devsource-break-1794611583515-582705.log`. Guard restored.
  - `continue` after collecting a `CheckResultHalt` replaced by `throw` → criterion 1 red (halt propagates as `CheckResultHalt`, never aggregates site-3). `check collect-break: 1`, `check-collect-break-1794611593808-585021.log`. `continue` restored.
- Plan-time reds (before product code, on plan head `3d9db3b9bf`): all five criteria red — crit1/crit2/crit4/crit5 threw `NETWORK_BUILD_FAILED` instead of `DILUTOR_LIVENESS_*`/`DILUTORS_MISSING`; crit3 hit each URL once, expected twice. Logs under `implementation/check-crit{1,2,3,4,5}-*.log`.

## Proof per criterion

1. One UNVERIFIED `RenderNetworkHalt` (null site) naming both failing URLs, one failed `network-build` entry, no site/intent/assignment write — green on `1721821d02` (crit1 assertions + tree snapshot + `operator_intents` empty).
2. 404-only → `DILUTOR_LIVENESS_FAILED` on halt and recorded entry — green. The "cites no URL" clause: unprovable on this head (see limitation); the check's zero-row `FAILED` rule is preserved verbatim per C2.
3. All-live → render proceeds, audit readiness carries `check-dilutor-liveness` pass with two live rows, each URL probed twice (pre-pass + audit) — green.
4. Missing `dilutors.json` → `RenderNetworkHalt('DILUTORS_MISSING', 'site-2')` recorded once, site-3's URL never probed — green.
5. `dev_source` — zero loopback hits; audited companion on the same URL throws `DILUTOR_LIVENESS_UNVERIFIED` — green.

## Known limitations / unverified

- Criterion 2, second sentence ("a target whose `dilutors.json` cites no URL counts as `DILUTOR_LIVENESS_FAILED`"): unreachable through `loadDilutors` on this head — `write-network-link-plan/dilutors.schema.json` requires `pages minItems:1` and `dilutors minItems:1`, so a no-URL manifest parses out as `DILUTORS_INVALID` (criterion-4 path) before the check sees it. `plan.md` conflict C1 records this for review; the check's `rows.length === 0 → DILUTOR_LIVENESS_FAILED` rule is kept verbatim and the pre-pass lists a zero-row halt by site with no URL, so the locked behavior holds if the schema ever admits that state.
- Every build now probes each cited URL twice (pre-pass + per-site audit). Accepted cost per Q6.

## check.fix — 2026-11-14 (blocked)

Refresh: base `f3bd730ecc` → `15b0555a5b`, head `1721821d02` → `e167e326d6`, rebase clean. F1 (B) is unfixable inside locked surfaces: criterion 2's no-URL sentence conflicts with `dilutors.schema.json` `minItems:1` and design C2; every resolution edits a locked decision. Blocker recorded in `review-A.md`; pass ends `failed` per the locked-decision stop rule. No commits this pass beyond the refresh rebase.

## check.fix round 1 — F1 resolution (2026-11-14)

Operator decision: brief criterion 2 amended — the "cites no URL" clause dropped, because `dilutors.schema.json` `minItems:1` makes that state unrepresentable and a no-URL manifest already halts `DILUTORS_INVALID` on the criterion-4 path. Schema, design C2 and the check's zero-row `FAILED` rule stay unchanged. No code or test changed; the committed head `e167e326d6` already satisfies the amended criteria (the clause was unreachable and untested). Existing proofs stand: 5/5 criterion tests green, `akrogon verify` green on `1721821d02` (same tree as `e167e326d6` post-rebase).
