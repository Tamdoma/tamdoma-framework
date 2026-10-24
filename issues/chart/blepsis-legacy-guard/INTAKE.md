# Intake: blepsis-legacy-guard

## Scope

Blepsis runtime legacy guard (destination repo blepsis) and the framework tests that set a fresh per-run runtime dir.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#299
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#299

# Spine test fails with legacy-runtime-unmigrated: blepsis checks ~/.tamdoma/browser-core even when BLEPSIS_RUNTIME_DIR points at a fresh per-run dir

Source: Tamdoma/tamdoma-framework#299
URL: https://github.com/Tamdoma/tamdoma-framework/issues/299

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Leaf `preflight-transition` (epic `emdash-live-adoption`) failed at `check.repair` on 2026-10-18 with reason "F1 verification red: browser session unavailable (legacy-runtime-unmigrated)".

The unchanged spine test ran twice. Each time the full-stage case stopped in conversion at script-execution: 16 gates passed, then the browser gate failed with `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: legacy-runtime-unmigrated`. The adapter reported legacy state at `/home/ivan/.tamdoma/browser-core/runtime` (`browser-profile`, `render-*`). The per-run `bc-sp` runtime dir did not exist yet.

The product change was not at fault. Seat B correctly stopped for absent proof machinery, and the leaf needed the operator to act.

The operator expected nothing to use browser-core at all, only blepsis. The legacy folder was a leftover from before the blepsis port. The real blepsis runtime `~/.blepsis/runtime` already existed and was in use.

## Location

- `.claude/skills/dev-build-emdash/test/spine.test.ts:12`, which sets `BLEPSIS_RUNTIME_DIR ??= path.join(os.tmpdir(), "bc-sp")`.
- The blepsis guard `assertRuntimeSettled` in `scripts/cdp-core.mjs:97-115` (Tamdoma/blepsis checkout `/home/ivan/Work/infra/blepsis`, HEAD 5126527).
- Leaf evidence: `issues/open/emdash-live-adoption/preflight-transition/preflight-transition/review-B.md` (check.repair 2026-10-18 section).

## Reproduction

1. Keep `~/.tamdoma/browser-core/runtime` with a `browser-profile` or `render-*` entry.
2. Run any framework test that sets `BLEPSIS_RUNTIME_DIR` to a directory that does not exist yet, e.g. `spine.test.ts`.

The first browser launch fails with `legacy-runtime-unmigrated`. Seen on both spine runs in the leaf.

## Expected behavior

A test or caller that sets its own `BLEPSIS_RUNTIME_DIR` is not blocked by a legacy folder it never uses, and an old browser-core folder on one machine cannot fail a leaf's verification.

## Urgency

The leaf failed and waited for the operator overnight. Any leaf whose proof uses a fresh `BLEPSIS_RUNTIME_DIR` fails the same way on a machine that still has the legacy folder.

Workaround used: the operator deleted `~/.tamdoma/browser-core` (and stale `browser-core` skill copies in `~/.claude/skills` and `~/.codex/skills`, plus the untracked `.claude/browser-core/node_modules`) and resumed with `akrogon phase preflight-transition check.repair`.

A separate client-acceptance failure in the same leaf (HTTP 500 instead of 403 at `client-acceptance.test.ts:316`, workerd RPC failure) is not covered here.

## Suspected cause

Supported hypothesis:

- **Main condition:** `assertRuntimeSettled` returns early only when the target runtime dir already exists (`cdp-core.mjs:106`). Otherwise it always checks the fixed legacy path from `resolveLegacyRuntimeDir()` (`cdp-core.mjs:72-74`) and throws when that path holds `browser-profile` or `render-*` (`cdp-core.mjs:107-114`). This happens even when `BLEPSIS_RUNTIME_DIR` points at an unrelated, fresh per-run dir.
- **Contributing condition:** `spine.test.ts:12` uses a per-run dir that does not exist before the first launch. That is exactly the case the guard blocks.

Whose view: both. The operator says browser-core should not be used at all. The agent traced the guard.

Files read:
- `spine.test.ts:1-20`
- blepsis `scripts/cdp-core.mjs:60-120`
- blepsis `README.md:41` and `SKILL.md:109`, which document this behavior as intended
- the leaf's `review-B.md`

Not inspected: other framework tests that set `BLEPSIS_RUNTIME_DIR` (e.g. `simple-banner.test.ts`, which the spine comment mentions), and blepsis `scripts/migrate.mjs`.

Related reports:
- Tamdoma/blepsis#1 (closed), section 4 "A new runtime dir is refused while legacy files remain". It handled residue files only, and its done-when also accepted an error that names the leftovers. The profile/render case with an override dir still blocks, so it does not cover this. It was found by a search in Tamdoma/blepsis ("legacy runtime", all states, limit 8), outside this repo.
- Tamdoma/tamdoma-framework, all states, limit 8: "legacy-runtime-unmigrated", "BLEPSIS_RUNTIME_DIR" and "blepsis legacy runtime" found none.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

From the shared opening map ([map-merged](../satellite-audit-blockers/slots/map-merged.md), [rebuttal B](../satellite-audit-blockers/slots/map-rebuttal-B.md), C9 section, no B disagreement) and A's re-inspection on 2026-10-19 at blepsis bab86d5:

- Confirmed (A,B). `assertRuntimeSettled` in `scripts/cdp-core.mjs` checks `<dest>.migrating`, returns when `dest` exists, then scans the fixed `~/.tamdoma/browser-core/runtime` for `browser-profile` or `render-*` even when `BLEPSIS_RUNTIME_DIR` names an unrelated dir.
- Deliberate for the default runtime (A,B): `README.md:43`, `SKILL.md:123`, `tests/unit/legacy-guard.test.mjs`.
- Prior operator lock (blepsis `issues/chart/linux-op-failures/forks/repair-contracts.md`, Q4, operator 2026-10-04 `4a`): residue alone never blocks, profile or render entries block a missing destination. Foreclosed then: "4b override bypass". The #299 report adds new evidence: the operator expected nothing to use browser-core, and a per-run test dir failed a leaf overnight.
- `scripts/migrate.mjs` `runMigrate` moves the legacy runtime into `resolveRuntimeDir()`, so an override can be a migration destination (A).
- Framework callers spawn `blepsis` from PATH (`.claude/skills/_shared/libraries/page-measure.mjs`), and `~/.local/bin/blepsis` resolves to the blepsis root checkout `/home/ivan/Work/infra/blepsis/blepsis` (A). Only `spine.test.ts:12` uses a not-yet-existing dir; `route-fidelity.test.ts` and `simple-banner.test.ts` set existing dirs (A).
- Pre-creating the spine test dir alone leaves every other fresh-override caller exposed (A,B).
- No outside account operation (A,B). blepsis `checks`: `npm test`, `npm run typecheck`; no `merge_checks`; grounding none.
