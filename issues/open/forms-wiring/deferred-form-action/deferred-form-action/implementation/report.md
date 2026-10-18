# Implementation report — deferred-form-action (#248)

## Base and head

- Base: `origin/main` `54e11496320a27c0ee5b94220a15cd54b9631168`
  (refreshed 2026-10-18; prior base `7d2e3b415`, prior head `ef464974f` — clean rebase, no conflicts).
- Head: `b844a3ce6` (`test(deferred-form-action): plant claiming refs on gate12 section bindings`).

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `c9a9c5fb3` | 7 new cases under `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-*` | Red-first fixtures from plan D1–D3; shown red before product change (log `check-action-check-1792292406942-3976375.log`). `Test-Change:` trailer carried. |
| `68b5bc41f` | `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` | D1–D2: exported `PROVIDER_MARKERS`; literal-action check skips `targetVerdict` when the action prop is a marker and a bound, non-blank submit prop exists on the binding. |
| `007c1aa1d` | `.claude/skills/design-create-compositions/scripts/lib/action-check.js` | D3: marker provenance branch — forms.yaml entry matching `(provider, normalized source)` then `form_key` → receipt `protection` must be `ready`; named findings for each failure shape. |
| `c1c5c01b6` | `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`, `.claude/skills/design-create-compositions/SKILL.md` (composition-validator Gate 13) | D5: names the `{literal: "formspark"}` marker and its Gate 13 resolution. |
| `7d71a35f7` | `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` | In-branch repair: the marker's form signal is binding-side. The live consumer's component map carries entries without `status: 'matched'`, so component Props are unreadable and props-keyed detection missed the form (live red `unresolved-ref action=formspark` despite the skip). |
| `b844a3ce6` | `.claude/workflow/scripts/lib/blueprint-fixture.ts` | In-branch repair: planted gate12 section bindings claimed no units, so `unbound-unit` masked the marker behind exit 1. Each non-form binding now binds its writer fragment by ref. `Test-Change:` trailer. |

## Commands run and results

- `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — 35/35 PASS on `b844a3ce6` (`check-action-check-1792297303575-1859291.log`). All 7 marker cases PASS; 27 pre-existing cases unchanged.
- `bun test .claude/skills/design-create-compositions/test/action-function-regressions.test.ts` — 16/0 on `b844a3ce6`.
- `bun run hooks:typecheck` — clean on `b844a3ce6`.
- `akrogon verify` — green on `b844a3ce6` (`check-cheap-1792297335543-1861314.log`).
- Live proof (criterion 3), head `b844a3ce6`, run 2026-10-18:
  `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --case real-site-form-marker --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-declared-surfaces`
  Log `check-live-marker-1792297931156-1872405.log`; report `consumer-declared-surfaces/.temp/formspark-build-wiring-proof/report.json`. 11/12 green (minutes-scale run).

## Criterion → proof

1. **Marker on form action + submit binding passes Gate 12.** `marker-deferred-ok` fixture PASS; live `gate-12-marker` PASS (exit 0; the only line is the `UNVERIFIED ... delivery-unverified formspark` record, expected pre-provision).
2. **Each fail-by-name.** `marker-link-href`, `marker-unknown-provider`, `marker-missing-submit`, `marker-final-declaration`, `marker-unready-receipt` fixtures PASS with their named findings.
3. **Real build at this leaf's head wires the marker to the receipt endpoint.** Live run on `b844a3ce6`: `page-wired` (`contact.astro` posts to `https://submit-form.com/DflCxYxDi`), `built-page` (`dist-mpa/contact.html` contains the real action), `form-keys-published`, `forms-yaml-entry`, `get-only-budget`, `no-browser-submit`, `retained-form-identity`, `read-back-ready` all PASS. The prep log records `{literal: "formspark"}` plus `submitLabel` read as provision intent.

## Worker returns

- U1 (`brief-1.md`) → `51dc3f603`, cherry-picked as `68b5bc41f`.
- U2 (`brief-2.md`) → `e684c16e6`, cherry-picked as `007c1aa1d`.
- U3 (`brief-3.md`) → `d462e3bd4`, cherry-picked as `c1c5c01b6`.
- U4 (live proof) run by A; all worker worktrees removed.

## Known limitations

- `post-build-gate-clean` in the live case stays red on shared fixture-fidelity gaps unrelated to this leaf: `NAV_CLOSURE_SPEC_INVALID` (planted `_navigation-spec.json` predates the `desktop.items` schema), `HREF_TARGET_MISSING /about` (kit nav template links `/about`, no such page planted), architecture parity (planted `home` slug vs `index.astro`, component-name variants), `SCHEMA_PLANNED_ROUTE_MISSING` (plan keys use slash routes; dist emits `file` format), `verify-content-specimen` (no `comp-rich-text` in the fixture library). The forms-capture-cases leaf merged with the same assertion red.
- `forms-yaml-entry` was red on the pre-refresh run (`ef464974f`): that run's batch worker skipped the `forms/formspark` subroutine and omitted `source_ref`. Green on the rebased-head rerun — agent-side nondeterminism in the build leg, not a leaf-diff behavior.
- Earlier live runs collided with a sibling leaf's run over the shared pool root `consumer` (both used `pool[0]`); `--consumer-root` avoids it. `sweepAbandonedLanes` emptied `consumer-spine` mid-inspection on a shared parent.

## check.fix — 2026-10-18 (F1 repair)

- B's F1: criterion 2's final-HTML `action="formspark"` rejection had no proof — `marker-final-declaration` exercises composition JSON only.
- Repair (one commit, head `13cd08fd4`): new runner case `real-site-form-marker-final` in `run-formspark-build-wiring-proof.ts`. It plants the local-business site, seeds the ready receipt, writes a matching `forms.yaml` entry (real endpoint), authors `contact.astro` with `action="formspark"` via the `CompSectionForm` action prop, builds it (`astro build`), then runs the real `form-integration` validation dispatch.
- Live evidence, head `13cd08fd4`, `implementation/check-live-final-marker-1792298347960-2277858.log` — `case real-site-form-marker-final: pass`. The validator's verdict names the defect: `FAIL — form[action] is action="formspark", a placeholder, not a URL`; provenance chain otherwise clean (`form_id`, `owner`, `workspace_id`, `protection: ready`). Written artifact in the consumer: `.spec/workspaces/website/deliverables/testing/landing-validation/2026-10-18-f3-marker-final-form-integration.md`.
- Earlier same-name run (`check-live-final-marker-1792298298637-2272895.log`) passed on `4419012e2` with an extra `form_id` finding; `form_id` added to the planted entry so the rejection names only the action. First run (`check-live-final-marker-1792298249350-2258545.log`) failed `marker-rendered` because a slotted raw `<form>` is swallowed by `CompSectionForm` — corrected to the action prop.
- `akrogon verify` green on `13cd08fd4` (`check-cheap-1792298382097-2286776.log`); fixture suite 35/35 PASS; typecheck clean.
