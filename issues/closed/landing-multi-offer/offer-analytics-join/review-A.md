# Review A: offer-analytics-join

Base: `73a9111abcc9bb23309232d33373bb1632b6281f`. Reviewed head: `25bbf0ad0b644a2c28ca6c54d90e4b03a0a8a4ed` (11 commits). Blind initial review; no peer contact.

## Verdict: fix

One blocking finding (stale branch contract doc). All code, fixtures, gates, and blueprint changes verified against C1–C12.

## Fix

- F1: `.claude/skills/arch-create-analytics-config/kit/contracts.md` "Branch Artifact" section still documents `"decision": "apply-elected | declined"` with "`api/check-credentials` writes this file ... on BOTH the apply-elected and declined branches", and the Decision Matrix has no `offer-import` row. Realistic source: the next landing offer walk's agent consulting the skill's branch contract when writing or validating `analytics-apply-branch.json`. Consequence today: a valid `offer-import` branch (required by C5, accepted by both execute-phase gates, carrying `offer_slug`) reads as invalid per the contract, and an agent following the contract would never write the required third decision. Hits C5 and the update-docs-the-diff-makes-stale gap. Repair: add `offer-import` (+`offer_slug`) to the artifact schema, name `offer-import-preflight` as its writer, and add the matrix row. (SKILL.md Phase 3 needs no change: it scopes the 2-value enum to `check-credentials` output, which is still accurate.)

## Nits

- N1: volatile-strip/stable-sort/trigger-resolve compare helpers are triplicated across `serialize-gtm-import.js`, `verify-gtm-import.js`, and `verify-offer-import.js`. Deferred: each serves a different input dialect (desired-vs-before with `_trigger_ref`, import-vs-desired, before-vs-after with per-export ID maps); unifying risks behavior change. Promote to Fix if a volatile-key fix lands in one copy and not the others.
- N2: `validateOfferReferences` (offer branch) silently tolerates trigger IDs absent from the import file, and the diff resolves unresolvable IDs to themselves, so a hand-edited import with a typo'd trigger ID would pass both gates. Deferred: import files are serializer output, never hand-written in this flow, and serializer fixtures pin bytes; no realistic source for a bad ID today. Promote to Fix if any flow introduces hand-edited imports.

## Verification evidence (rerun at reviewed head)

- `bun run test:gtm-import-gate` → PASS (20 legacy + serialize-* + gate-* fixtures)
- `bun run test:analytics-apply-gate` → PASS (incl. `offer-import-pass`)
- `verify-consent-lifecycle.js --self-test` → PASS
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` → 1 pass, 151 expects
- `verify-offer-import.js --self-test` → PASS (11 diff dirs: 7 C4 + 4 missing-file)
- `verify-offer-tracking.ts --self-test` → 11/11 PASS, wall 37s (stable across 2 runs; aborts all collects, trace kept)
- `hooks:parity` 17/17, `contracts:verify` ok (2 pre-existing warns on unrelated doc)
- Implement-pass full suite cited (same head, diff unchanged): `hooks:verify` PASS (89s), `hooks:selftest` 1974/1974 (85s)
- `grep -rin "gtm api|admin api|googleapis"` over the 3 new subroutines → empty; no `issues/` paths on branch; no AREA.md in diff (no doc-behavior page check needed beyond contracts.md, which produced F1)

## Criterion trace (spot-checked in diff, all hold)

C1 rule sections cite the module with verbatim shared names; C2 halt codes/ID starts/shared drop byte-pinned by `serialize-*` fixtures with legacy self-test unchanged; C3 offer validators import the rules module (parity-asserted); C4 seven diff cases + name-keyed compare with volatile-strip proven by varied IDs/fingerprints; C5 three routes resolve, zero API, blueprint phases/checkpoints/verify-phase/contracts rows replaced (`AAO-LAND-001` → `OIV-LAND-001`), website blueprints pinned to `execute`; C6 gate lines + slug render assertions; C7 four missing-file cases; C8/C10 dynamic playwright import, S7 capture rule, consent modes; C9 marker contract + check; C11 no live import; C12 per above.
