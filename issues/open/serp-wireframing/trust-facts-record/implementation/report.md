# Implementation report: trust-facts-record

Slot A, implement, 2026-11-15. Mode: subagents, one wave of two units (U1, U2) in worker worktrees `trust-facts-record-u1` and `-u2`, both removed after cherry-pick.

- Base: 8939bc9980 (`origin/main`). Both refreshes (pass start and after the last unit) found the branch on current main, so the branch did not move.
- Committed head: c283301670.

## Commits

- df8d178fb6: criterion tests and fixtures (plan.synthesis).
- 99fd64a055 (U1, worker commit 8f5bcd6af5): `facts/trust.yaml` check, reader and `build-trust-facts.ts`.
- c283301670 (U2, worker commit 25d5c74de4): trust record steps in Phase 1, lane shape and halt case.

## Changed files and reasons

- `.claude/skills/write-content/scripts/map-unit-types.ts`: exports `PAGE_TYPES` (`TYPE_RULES` types plus `SECONDARY`), the one source of known pageTypes (D3).
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`:
  - Adds `TRUST_FILE`, `TrustFacts`, `TrustDisclosure`, `parseTrustFacts` and `readTrustFacts` (D1, D2, D4).
  - `refuseUnknownKeys` gains an optional prefix so a disclosure item's key is named. Existing messages are unchanged.
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts`: adds a present-only `CHECKS` row for `facts/trust.yaml` (D4).
- `.claude/skills/admin-add-business-records/scripts/build-trust-facts.ts` (new): prints only confirmed candidates. It refuses with nothing on stdout on `RECORD_EXISTS`, `INPUT_INVALID` and `NOTHING_CONFIRMED`, and on any parser refusal (D5, D6).
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`: trust sub-steps in Phase 1 step 4 before the check. The local blueprint also gets the shape line (D7).
- `.claude/skills/admin-add-business-records/SKILL.md`: `facts/trust.yaml` rendering and shape (D8).
- `.claude/workflow/orchestrator/halt.md`: says the trust record is optional and never halts, and how the lane adds it past `info-gathering` (D8).
- `.claude/skills/AREA.md`: names `build-trust-facts.ts` on the admin-add-business-records line. The file is still 40 lines.

No test or fixture was edited after planning.

## Criterion proofs (all on c283301670)

| Criterion | Command | Result |
|---|---|---|
| C1 | `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 1"` | 16 pass, `check c1: 0 .../implementation/check-c1-1794776825211-4030000.log` |
| C2 | `akrogon run-check --name c2 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 2"` | 2 pass, `check c2: 0 .../check-c2-1794776825390-4030435.log` |
| C3 | `akrogon run-check --name c3 -- bun test --isolate ./.claude/hooks/tests/trust-facts.test.ts -t "criterion 3"` | 8 pass, `check c3: 0 .../check-c3-1794776825678-4030556.log` |
| C3 (Buffalo) | `akrogon run-check --name c3-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "Buffalo trust"` | 2 pass, `check c3-spine: 0 .../check-c3-spine-1794776825949-4030733.log` |
| C3 (lane half) | existing `business-record-lane.test.ts` (whole file) | 11 pass, `check lane-after-u2: 0 .../check-lane-after-u2-1794776815520-4029219.log` |
| C4, C5 | `akrogon run-check --name c4-c5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | 16 pass, `check c4-c5: 0 .../check-c4-c5-1794776826725-4030901.log` |

Whole-file runs on the same head:
- trust-facts.test.ts: 26 pass, `check whole-trust: 0 .../check-whole-trust-1794776827564-4031281.log`.
- business-facts-check.test.ts: 29 pass, `check whole-facts: 0 .../check-whole-facts-1794776828044-4031726.log`.

Red-before evidence for every criterion is in `plan.md`.

## Configured checks

`akrogon verify` on c283301670: `verify leaf c2833016706f26ca6b2e2e1b762e5657102f379e: green` (24 s wall).

## Worker returns

- U1 (8f5bcd6af5): `check u1-trust: 0`, `u1-spine: 0`, `u1-facts: 0`, `u1-typecheck: 0` (`hooks:typecheck` and `skills:typecheck`). Limitations: none. Unverified: none.
- U2 (25d5c74de4): `check u2-scans: 0` (`skills:scan` and `contracts:verify`; the warnings come from pre-existing backlink-portfolio fixtures) and `u2-lane: 0`. Limitations: none.

## Known limitations

- `CUSTOM` covers home, about, contact and pricing alike, so a disclosure cannot target only the homepage. wireframe-skill-revamp owns placement.
- New pageType values from the future page plan become valid disclosure page types only when added to `TYPE_RULES`.

## Unverified criteria

None. No grants, paid calls or model launches.
