# Implementation report: forked-decisions

Base: `b800b57920d74f10898f0f475bb6433efe9086f9` (origin/main, fetch+rebase at pass start — branch already up to date).
Head: `0792d297224811cb5a4a99045d220536bcd2135b`.

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/hooks/scripts/scan-skill-shape.ts` | `forked_tools` blocking finding: `context: fork` + `AskUserQuestion` in `tools`/`allowed-tools` (string or array) is a violation. D1. |
| `.claude/hooks/tests/scan-skill-shape.test.ts` | Six planted-fork/inline/live cases (committed red by A before workers). D2. |
| `.claude/skills/dev-cf-workers-setup/SKILL.md` | `AskUserQuestion` removed; prose routes operator items to the readiness report. D3. |
| `.claude/skills/dev-cf-domain-purchase/SKILL.md` | Same removal; description/Purpose name the parent-recorded approval. D7/D9. |
| `subroutines/phases/per-network.md` | Legacy step 4: matrix shape → `PURCHASE_APPROVAL_MISSING` HALT → parent writes `legacy-purchase-approval.json` → re-dispatch registers via entry point. D7. |
| `subroutines/prep/operator-approve.md` | Matrix is an artifact the parent records, not an interactive ask; record field list verbatim. D7. |
| `subroutines/connectors/cf-registrar-register.md` | Connector never builds the POST; renderer lane `runRendererPurchase`, legacy lane `scripts/register-legacy-domain.ts`. D7. |
| `.claude/workflow/orchestrator/interaction-checkpoints.md` | Mid-Execution Question Protocol scoped to inline skills. D8. |
| `libraries/legacy-purchase-approval.ts` (new) | Record type, `legacyPurchaseApprovalPath`, `readLegacyPurchaseApproval` (MISSING on absent/unparseable/schema-invalid), `writeLegacyPurchaseApproval`, `buildLegacyApprovalMatrix`, `runLegacyRegistration`. D4/D5. |
| `data/legacy-purchase-approval.schema.json` (new) | Sidecar record boundary schema; `additionalProperties: false`. D4. |
| `libraries/purchase-approval.ts` | `checkAvailabilityRequest` + `registerDomainRequest` exported; no other change. D5. |
| `scripts/register-legacy-domain.ts` (new) | CLI entry point: input JSON → record check → availability → caps → one POST; `emit_matrix_path` writes the HALT matrix and exits 2. D5. |
| `test/purchase-approval.test.ts` | Thirteen legacy 0.3.0 cases + fixture params (committed red by A). D4 proof. |

Docs touched: `interaction-checkpoints.md` per the plan's doc checklist. No AREA.md affected.

## Worker landings

- `2ed9ccc5418` u1 scanner check → cherry-picked `26dbf3b27`
- `9a69f210af4` u2 contract text → cherry-picked `daa6ca023`
- `9382229d653` u3 legacy gate → cherry-picked `0792d2972`
- All worker worktrees removed; no cherry-pick conflicts.

## Commands run and results

| Command | Commit | Result |
|---|---|---|
| `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` | `0792d297` | `check forked-tools-scan: 0` — 46 pass. Red at plan time (3 planted fails). Log `implementation/check-forked-tools-scan-1792263719545-3776053.log` |
| `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` | `0792d297` | `check legacy-approval-gate: 0` — 29 pass, all 13 legacy cases green. Red at plan time (import missing). Log `...-1792263721448-3788198.log` |
| `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | `0792d297` | `check domain-purchase-fixtures: 0` — all PASS. Log `...-1792263723319-3795392.log` |
| `bun test ./.claude/skills/dev-cf-workers-setup/test/` | `0792d297` | `check workers-setup-contract: 0` — 22 pass. Log `...-1792263723703-3797000.log` |
| `akrogon verify` | `0792d297` | `verify leaf 0792d297...: green` — receipt `implementation/check-cheap-1792263756287-3812763.log` |

Worker-side checks: `check brief2-skill-grep: 1` (grep no-match = clean), `check brief2-handoff-schema: 0` (287 pass), `check legacy-gate-test: 0`, `check legacy-gate-fixtures: 0`, `check legacy-gate-selfcheck: 0`, `check forked-decisions-test/scan` (u1's per-worktree runs).

## Done-criteria proof map

1. **No AskUserQuestion listed** — `forked-decisions: live tree has no forked skill listing AskUserQuestion` green at `0792d297`; `akrogon verify` live scan clean (the two real skills no longer flag `forked_tools`).
2. **Framework tests refuse a planted fork** — three planted `context: fork` cases (string `tools`, array `tools`, `allowed-tools`) all exit 1 as `forked_tools` blocking violations; the inline-skill negative stays clean.
3. **Workers-setup contract** — review-level criterion; the five-class readiness and `MISSING_APPROVAL` runtime were already proven by `test:cf-workers-setup` (22 pass, unchanged). Contract text updated to name report/HALT, never ask.
4. **Legacy 0.3.0 record gate** — thirteen committed cases: missing/invalid record → MISSING with zero calls; domain/account/price/currency drift → STALE naming the site with no POST; missing caps → CAPS_MISSING; over-cap → NETWORK_TOTAL_SPEND_CAP_EXCEEDED; availability flip → DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE; non-new site → STALE; matching record → exactly one registration POST.
5. **0.4.0 unchanged** — all sixteen pre-existing renderer tests green, including the all-ready no-approval path; `run-fixtures.ts` green.

## Known limitations

- `buildLegacyApprovalMatrix` emits no caps (parent adds `max_network_spend`/`max_account_spend` when recording the operator's answer; a caps-free record correctly halts `PURCHASE_CAPS_MISSING`).
- Record `network_id` is not compared to the ledger's; plan and brief named no such check. Rows are keyed by `site_id`, which is network-unique.
- Premium status is not a separate legacy compare; a price change from a premium flip surfaces as `PURCHASE_APPROVAL_STALE`.
- CLI `emit_matrix_path` (exit 2) and the `DONE` path were smoke-checked by the worker (HALT path end-to-end); the POST path is proven through `runLegacyRegistration` with the stubbed fetcher, not a live registrar.

## Unverified criteria

None.
