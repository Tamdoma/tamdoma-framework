# Implementation report: open-event-items

Slot A implement, 2026-11-21. Refresh: leaf rebased onto `origin/main` `54fddd087bae` (no drift); committed head `2f785910c336`. Subagents mode, one wave of two units.

## Changed files and reasons

- `.claude/skills/arch-create-analytics-config/scripts/open-event-items.ts` (new, `7243d155ca`): computes the open set (gtm `customEvent` `{{_event}}` `arg1` minus `GTM_BUILDER_EVENTS`; ga4-direct `goals[].ga4_event` minus `GA4_DIRECT_BUILDER_EVENTS` minus `on: click` `custom_events` names; storefront item on raw `inputs.ecommerce_platform`), writes the whole `client-side-tracking.md` events section and the dated block into `notes.md` Follow-up Required and the log Handoff Notes; marker pair per file, rerun replaces only the block; exports both constants; `--date` override.
- `.claude/skills/arch-create-analytics-config/SKILL.md`: Final step runs the script on the plan route after the log write; `context_loading` drops `goal-event-mapping.md` from `output/write-deliverables`.
- `subroutines/output/write-deliverables.md`: Step 5 loses the platform-examples bullet and names the events section script-owned; Step 9 separates writer Follow-up lines from the script block.
- `kit/templates/client-side-tracking.md.j2`: all free slots removed; marker pair kept under `## DataLayer Events Required`.
- `kit/templates/implementation-guide.md.j2`: GTM head snippet copy and `GTM container loading in head` checklist line removed; offer-import section untouched.
- `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `subroutines/decisions/container-type.md`: `container.load` removed.
- `libraries/goal-event-mapping.md`: three platform example sections removed; `custom` hint row reworded; `{{dlv - ecommerce.transaction_id}}` and `__TRIGGER_REF__{trigger_ref}__` kept.
- `.claude/docs/analytics-tracking.md`: platform-code-generation claims replaced with the open-item rule.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (`2f785910c3`): `analytics-config` phase gains `inputs.ecommerce_platform: custom`; Phase 4h prose states the storefront open-item rule.

## Wave and worker returns

- U1 (`brief-1.md`, worker commit `da9fcd487c`, cherry-picked as `7243d155ca`): script + 9 doc/template files. Reported 5/5 planned tests, contracts (272 expects) and csp-spine stage-1 green; `tsc -p tsconfig.skills.json` clean. One mismatch during the run, resolved by A's Test-Change below.
- U2 (`brief-2.md`, worker commit `4863b796ae`, cherry-picked as `2f785910c3`): blueprint input + prose. Reported resolver case and `analytics-preflight-election` (8285 expects) green. One mismatch, resolved by A's Test-Change below.

## Test-Change corrections (A, planned-test expectation errors found by workers)

- `b1c29fdbdb` — `test/open-event-items.test.ts`: the ga4-direct agreement literal required single-quoted `'generate_lead'`; ga4-direct.md sends it via the documented thank-you seed in backticks. Backticked doc reference now counts as sent. Cited: brief criterion 3 + real ga4-direct.md.
- `3b4fe0353a` — `handoff-resolver.test.ts`: removed the `resolved_fields` `blueprint_phase` provenance assertion; the resolver produces it only for manifest-required keys and `ecommerce_platform` is optional. Kept the `draft_handoff.inputs.ecommerce_platform === 'custom'` assertion the criterion locks.

## Proof results (all on head `2f785910c3`, base `54fddd087bae`)

| Criterion | Command | Check log | Result |
| --- | --- | --- | --- |
| C1–C4 | `bun test ./.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` | `check impl-open-items: 0` `check-impl-open-items-1795278200640-925852.log` | 5 pass / 0 fail (literal lines, one-block rerun, bound/unbound, constants agreement, storefront presence/absence) |
| C5 | `bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t "ecommerce_platform"` | `check impl-resolver-ecom: 0` `check-impl-resolver-ecom-1795278201342-925855.log` | pass — resolved handoff carries `ecommerce_platform: custom` |
| C5 | `bun run contracts:verify` | `check impl-contracts-verify: 0` `check-impl-contracts-verify-1795278207846-927084.log` | exit 0 (pre-existing unrelated warnings) |
| C6 | `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` | `check impl-contracts: 0` `check-impl-contracts-1795278204257-926499.log` | 5 pass / 0 fail, 272 expects |
| C6 | leaf grep chain (`plan-removed-text`) | `check impl-removed-text: 0` `check-impl-removed-text-1795278204128-926497.log` | all removed literals absent; offer-import section pinned green by the contracts test |
| C7 | `bun test ./.claude/hooks/tests/csp-spine.test.ts -t "stage 1"` | `check impl-csp-stage1: 0` `check-impl-csp-stage1-1795278206670-926922.log` | 3 pass / 0 fail; no recording file changed |
| sanity | `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` (full) | `check impl-resolver-full: 0` `check-impl-resolver-full-1795278211720-927594.log` | 139 pass / 0 fail |
| checks | `akrogon verify` (head `2f785910c3`) | receipt | `verify leaf 2f785910c336e00b0ae49c761c82e1fbf9858d75: green` |

## Known limitations

- The SKILL.md subroutine table never carried `container.load.*` key inputs (only `container-type.md` did); nothing to remove there — noted by U1.
- `open-event-items.ts` is not yet named by a `package.json` script; the leaf test is the suite, run directly. No `checks` config change was requested.

## Environment

No credentials consumed; `env_names: []`, no `Missing:` lines; no paid or live call.

## check.fix · 2026-11-21 (slot A)

Prior reviewed base `54fddd087bae396f725591f5dd5ffdc8f04bb4d2`, prior reviewed head `2f785910c336e00b0ae49c761c82e1fbf9858d75`. Refresh rebased onto `origin/main` `6c41df5204`; handed-off base `6c41df5204dd4388ce05b8d054e482157a3a467c`, handed-off head `d1e4e2eed5058af7637e8e49187ee81435a2b646`. B repaired product F1 (`8fa74e7d56` repro, `26f8ef51aa` fix) and F2 (`636d5314d7` repro, `2d8afdba7b` fix) in check.repair.

### Repairs to the handed items

- **F1 proof** — `ga4-direct/expected.json` now expects `cta_click` as an open item (real component emits it only via `on: click` bindings); the stale `not.toContain('**cta_click**')` assertion removed; the agreement test tightened to emission literals (`gtag('event', '{e}'` or `event: '{e}'`) in `ga4-direct.md` or its named `kit/thank-you.astro` seed, `gtag('config'` for `page_view` — quoted/backticked references no longer count as senders. GTM exemption proof unchanged.
- **F3** — C1 assertions now scope open items to `## Follow-up Required` / `## DataLayer Events Required` / `## Handoff Notes` via `sectionText`; new fixture `ga4-direct-unbound` (sign_up binding removed) drives the new `ga4-direct opens an unbound sign_up goal` case; deliberate breaks recorded below.
- Commits: `d1e4e2eed5` (Test-Change trailers for the test file and fixtures).
- `plan.md` gained a dated `## Implementation notes` entry recording the D2 correction and the new proof cases.

### Deliberate-break evidence (each break on the dirty tree, script reverted after)

| Criterion | Break | Run | Result |
| --- | --- | --- | --- |
| C1 section placement | log block appended under `## Summary` instead of `## Handoff Notes` | `check break-c1-section: 1` `check-break-c1-section-1795278845986-1302929.log` | 1 fail — section-scoped check catches misplacement |
| C2 `on: click` qualifier | all `custom_events` rows treated as bindings | `check break-c2-on-filter: 1` `check-break-c2-on-filter-1795278849025-1303930.log` | 1 fail — `email_click` dropped |
| C3 constants | `cta_click` re-added to `GA4_DIRECT_BUILDER_EVENTS` | `check break-c3-constant: 1` `check-break-c3-constant-1795278851910-1304475.log` | 4 fails — agreement test and open-set cases |
| C4 raw-inputs gate | storefront emitted unconditionally (post-default semantics) | `check break-c4-default: 1` `check-break-c4-default-1795278855033-1305881.log` | 1 fail — no-key case |

### Proof rerun on head `d1e4e2eed5`

| Proof | Result |
| --- | --- |
| `bun test ./.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` | `check fix-open-items: 0` — 8 pass / 0 fail |
| `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` | `check fix-resolver: 0` — 139 pass |
| `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` | `check fix-contracts: 0` — 5 pass, 272 expects |
| `bun test ./.claude/hooks/tests/csp-spine.test.ts -t "stage 1"` | `check fix-csp-stage1: 0` — 3 pass |
| removal grep chain | `check fix-removed-text: 0` |
| `bun run contracts:verify` | `check fix-contracts-verify: 0` (pre-existing unrelated warnings) |
| `akrogon verify` | `verify leaf d1e4e2eed5058af7637e8e49187ee81435a2b646: green` |

No grants; no covered or paid operations ran.
