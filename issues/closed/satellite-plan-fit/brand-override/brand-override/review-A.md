# Review A: brand-override

Base: `4df23a318` (origin/main). Reviewed head: `c17c1b67d`. Diff: 4 files, +49/-1 — schema property (+5), `network-plan.ts` type + forward (+5/-1), two committed test cases (+40).

## Verdict

`nits` — implementation matches plan D1–D5 exactly; both proofs green on the reviewed head; no Fix found.

## What was checked

- **Diff vs plan**: schema `business_name_override` optional `string`/`minLength 1`, not in `required`, no `pattern` (D1); `EffectiveSite` carries the field from the site entry (D2); conditional spread keeps the key absent for override-free sites (D3); `working_title` untouched (D4); boundary errors keep the `instancePath` contract (D5).
- **Forward path**: `configSite` → `effectiveSite` → `generatePersona inputs.business_name_override` → `generate-persona.ts:549` returns it verbatim. `grep` confirms `network-plan` is the only `generatePersona` caller besides the skill's own CLI entry, which already accepts the key in its handoff file.
- **Byte-identity**: key absence leaves the handoff surface unchanged; `renderBusinessName` draws from pools exactly as before; `persona.json` carries no timestamps; the test compares planned bytes to the no-override `probePersonas` bytes.
- **Boundary**: `assertValidSatelliteConfig` is the load boundary for `runInit`/`runPlan`; new cases prove `''`/`42` halt `SATELLITE_CONFIG_INVALID` naming `/sites/0/business_name_override`, distinct from the unknown-property guard.
- **Docs/index**: no `AREA.md` names the touched paths; no doc enumerates site config fields; `arch-define-entity/SKILL.md` already documents `business_name_override` on the handoff side and needs no edit. No documented behavior changed.

## Verification evidence

- `check brand-override persona boundary: 0` — 13/13 pass, log `implementation/check-brand-override%20persona%20boundary-1792273148908-2269638.log`
- `check brand-override persona forwarding: 0` — 35/35 pass, log `implementation/check-brand-override%20persona%20forwarding-1792273153516-2270135.log`
- `verify leaf c17c1b67d…: green`, receipt `implementation/check-cheap-1792273189153-2271228.log`

## Findings

**Nits**

- **N1 — `arch-define-entity/SKILL.md` derivation wording predates the field.** Its handoff doc says to "pass business_name_override from operator entity_intake.display_name / legal name", but `entity_intake` has no `display_name`/`legal_name` field, so no automatic derivation exists. Deferred: the claim is a caller guidance note, not a contract; the leaf's explicit site field satisfies the doc's intent (never invent display names) and rewording it is a doc judgment outside the owned surfaces. Promotes to a Fix if a caller actually reads `entity_intake.display_name` expecting the forward, or a sibling leaf chooses the entity_intake route and the two paths diverge.
- **N2 — No `per_site_overrides` path for brand.** A brand correction requires editing the site entry, which changes `configHash` and reseeds every site's persona. Deferred: identical to any site-entry edit today — the reseed is inherent to the config-hash design, not introduced by this diff, and the design scoped the field to the site entry. Promotes to a Fix if a real operator workflow needs brand replay on one site without network-wide reseed.

No operator actions. No unresolved questions blocking a verdict.
