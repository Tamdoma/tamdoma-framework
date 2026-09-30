# Implementation report: offer-walk-binding

Delegated mode, 5 units in 3 waves (W1: U1+U4, W2: U2+U3, W3: U5). All worker worktrees removed before the full suite. No `Implementation notes` appendix was needed: the plan carried every implementation-only constraint (D1-D15).

- Base: `633e9b22046d03d2540198eac737f433f8005951`
- Committed head: `b34bdc4e308058e10149981cbe7c12e58906751c`
- Lane commits: `ac4042005` (U1), `048c9c5af` (U4), `d60ffdb95` (U2), `74e7c3b91` (U3), `1958a485a` (U5), `b34bdc4e3` (checksums).

## Changed files and reasons

- `.claude/hooks/infrastructure/phase-actor.ts` (U1): `PROJECT_BINDING_VALUE_PATTERN` plus `parseBlueprintProjectBinding` beside `parseBlueprintBindings` (D3).
- `.claude/hooks/types/contracts.ts` (U1): `'project_binding'` resolver source (D2).
- `.claude/hooks/infrastructure/handoff-resolver.ts` (U2): `projectBinding` plumb-through, one-shot bound-project normalization in `draft()` with `--project` refusal, `assertProjectBindingAgrees`, project-keys-first block in `resolveImmediateEntry` (D1, D2).
- `.claude/hooks/tests/handoff-resolver.test.ts` (U2): `blueprint_bindings`-aware state helper, 11-test `project-binding` describe incl. real-manifest D10 coverage (crit 2, 3).
- `.claude/hooks/infrastructure/walk-receipt.ts` (new, U3): `WalkReceipt`, `buildWalkReceipt`, `walkReceiptPath` with segment sanitization; `blueprintHandoffForRecord` moved here to avoid duplication (D4).
- `.claude/hooks/tests/walk-receipt.test.ts` (new, U3): pure-module table tests (crit 5 shape, `finished` mapping, null case, sanitization).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (U3): project-value validation, receipt build+write before record deletion with refuse-on-failure, `receiptPath` on entered result, approval-site retention guard (D5, D6).
- `.claude/workflow/scripts/enter-blueprint.ts` (U3): `receipt: <path>` line only (D5).
- `.claude/hooks/posttool/posttool-core.ts`, `.claude/workflow/scripts/advance-phase.ts` (U3): final-advance retention guards (D6).
- `.claude/schemas/blueprint.schema.yaml` (U4): optional `bindings` (no `item_fields`) and `project_binding`, no version bump (D8).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (U4): gated `project_binding`-in-`bindings` post-check (D8).
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` (U4): 3 binding tests (crit 1).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (U4): `offer_slug` frontmatter binding plus `### Later offer` paragraph (crit 1, 9).
- `.claude/hooks/tests/phase-advance-replays.test.ts` (U5): workspace-aware helpers, `test-adv-offer` / `test-adv-offer-ext` fixtures, 5 replay tests (crit 4-8).
- `.claude/hooks/checksums.json` (A): surgical update of the 11 touched hook-tree entries only; full regen pulled base drift so it was reverted (D15).

Docs: only the blueprint file itself changed, per plan; no skill, subroutine, or operator doc needed edits.

## Commands run with pasted results

Worker changed-test command (each wave, `AKROGON_BASE=633e9b2...`): `bun run hooks:parity && bun run contracts:verify` — green on every unit (parity 17/17; contracts `ok`, pre-existing `test-audit-backlink-portfolio` warnings only).

- U1: `hooks:typecheck` clean; `bun -e` pattern assert (`offer-a` accepted, `../x`/`Offer A`/empty rejected). Full log: worker worktree removed; output pasted in wave return.
- U2: targeted file red (9 fail with resolver stashed) then green 62 pass / 0 fail.
- U3: new file 4 pass / 0 fail; read-only replays 43 pass / 0 fail (no D6 fallout).
- U4: targeted file red (2 fail) then green 7 pass / 0 fail.
- U5: targeted file 48 pass / 0 fail (43 baseline + 5 new).

Lane after each cherry-pick: `hooks:parity` 17/17 plus `contracts:verify` ok (4 runs).

Final gate on `b34bdc4e3` (all as A, worktree clean):

```text
$ bun run hooks:typecheck            -> clean (tsc --noEmit -p tsconfig.hooks.json)
$ bun run contracts:verify           -> contracts: ok
$ bun run hooks:parity               -> 17 pass, 0 fail
$ bun run hooks:selftest             -> 1970 pass, 0 fail, 11185 expect() calls, 127 files [86.63s]
$ bun run hooks:verify               -> exit=0 (typecheck, state-fixtures typecheck, selftest,
                                        parity, context-loading PASS 94 skills, mojibake PASS,
                                        image-prop-wiring PASS)
```

Wall time: `hooks:selftest` 86s; `hooks:verify` minutes-sized (completed inside the 600s command window; rerun exit=0 confirmed).

## Known limitations

- L1 stands (plan): intermediate advances still delete per-phase records, so multi-phase walk receipts capture only records present at re-entry.
- U3 moved `blueprintHandoffForRecord` into `walk-receipt.ts` (dedup, no behavior change); typecheck plus full suite green.
- U5 AC3 seeds its completed record via `setHookField` (refusal/unchanged-state test; the real end-to-end write is proven by AC2). U5 AC4 walks both slugs through the real hook+CLI path despite an imprecise line in its return note.
- U5 AC3 chmod refusal is unverifiable as root; passes as the normal user.

## Unverified criteria

None. All 10 acceptance criteria are asserted by the suites above.

## Repair round 1 (review-B F1 + F2)

- Before (reviewed head): `b34bdc4e308058e10149981cbe7c12e58906751c`
- After: `37ca7c8d231cb6d030451097d692de0b79b553c5`
- Commits: `84763ecb4` (U6: `boundProject` provenance for `[project_slug]`, pre-resolution conflict sweep), `e9f1ffd75` (U7: sweep reads phase-resolved input so inferred-phase values are enforced), `37ca7c8d2` (surgical checksums for the 2 touched files).
- Plan notes R-D1/R-D2 appended to `plan.md`; repair briefs `implementation/brief-6.md` (U6) and `implementation/brief-7.md` (U7 remainder, after A spotted the sweep missing inferred-phase inputs during pre-landing inspection). No locked decision changed.
- Worker red proofs: F1 `offer--a`/`offer-a-` collapsed to `/offer-a.md` paths pre-fix, byte-exact post-fix; F2a/F2b optional/F2b undeclared returned RESOLVED pre-fix, throw `PROJECT_BINDING_CONFLICT` post-fix; U7 inference case RESOLVED pre-fix, throws post-fix.
- Verification on the repair head: targeted file 66/0, typecheck clean, parity 17/17, contracts ok, `hooks:selftest` 1974 pass / 0 fail (127 files, 84s), `hooks:verify` exit 0.
- Incident: first post-repair selftest run failed environmentally (`/tmp` inode exhaustion, 0 pass / 127 file-errors) plus a transient log-write failure; freed ~10.9k stale user-owned test-sandbox entries older than 3h (explicit keep-list for foreign/live dirs), inodes 100% to 59%, then the suite passed. No code or test change resulted from the incident.
