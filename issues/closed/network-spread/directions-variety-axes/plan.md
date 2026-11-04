# Plan: directions-variety-axes

Adds two required per-site fields — `lockup` (`integrated` | `separate`) and `pinning`
(`sticky` | `static`) — to `homepage-directions.json`, a shared spread rule enforced by
`check-homepage-directions.ts` and stated verbatim in `network-plan.md`, propagation
through `design-prep.ts` into the designer spec, and a package-level pinning check in
`check-site-design.ts` that reads the spec and verifies the chrome header's CSS position.

No model call is made; the leaf claims no change in model output. Open limit (kept real):
`lockup` is declared and handed to the designer but never machine-checked in the package —
no deterministic read of logo artwork exists — so its effect on generated designs is
unproven; the report states this.

## Read first

- `issues/open/network-spread/directions-variety-axes/{brief,design}.md`
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — validator + CLI
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — validation → plan repair → spec emission
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — subroutine agreement + spec keys
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_RULES` block, `checkPackageRender` header rules
- `.claude/skills/_shared/scripts/check-site-design.ts` — save-check entry
- `.claude/skills/design-satellite-homepage/subroutines/{units/network-plan.md,units/site-design.md,repairs/site-design-repair.md}`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — chain steps (`execChainDesignPlan`, `execChainDesignCheck`, `seedChain`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` — design-plan, site-packages, seed
- Tests: `design-satellite-homepage/test/{homepage-directions,design-prep,design-instructions}.test.ts`, `_shared/scripts/check-site-design.test.ts`, `satellite-network/test/homepage-chain-spine.test.ts`

## Decisions

- **D1 — field shape.** Each directions entry gains `lockup` and `pinning` as required
  string fields. `lockup` ∈ {`integrated`, `separate`}, `pinning` ∈ {`sticky`, `static`}.
  Missing or any other value is refused at any network size (a 2-site file with a bad
  value is refused: refusal is per-entry, independent of the spread rule).
- **D2 — spread rule.** `check-homepage-directions.ts` exports
  `DIRECTION_SPREAD_RULE`: "for a network of 3 or more sites each axis takes at least
  two values and no value covers more than two thirds of the sites". Enforced inside
  `validateHomepageDirections` per axis over the config site count n ≥ 3: every value
  must be declared (D1), distinct values ≥ 2, and no value covers more than
  `floor(2n/3)` sites. n = 10: 7 refused, 6 accepted. n < 3: no spread check.
  `network-plan.md` carries the rule sentence verbatim; `check-design-instructions.ts`
  compares `network-plan.md`'s rule text against the export (same block-equality
  mechanism SITE_PACKAGE_RULES uses: the file must contain the exported text).
- **D3 — propagation + repair.** `design-prep.ts` copies `lockup`/`pinning` from the
  validated entry into each emitted site spec (create, redesign and repair units share
  the one spec writer). A directions file lacking the fields fails validation, so prep
  emits only the network-plan handoff (existing `emitPlanOnly(violations)` path —
  violations name the missing fields); a file re-passed after the fields are added
  flows into specs with no further change. `check-design-instructions.ts` `SITE_KEYS`
  gains `lockup` and `pinning` so the new spec keys pass `--spec`.
- **D4 — shared pinning rule.** `site-design.ts` `SITE_PACKAGE_RULES` gains one rule
  line (`SITE_PACKAGE_PINNING`), stated once, carried verbatim into `site-design.md`
  and `site-design-repair.md` by the existing verbatim-block agreement.
  Shared constants exported for enforcement: the header selector set (first `header`
  element, else `.site-header`, else `.site-topbar` in chrome.html) and the pinning
  values — `site-design.ts` already owns the header rule family.
- **D5 — package pinning check.** `check-site-design.ts` reads the site spec at
  `join(dirname(siteRoot), '00-network', 'homepage-design-specs', basename(siteRoot) + '.yaml')`
  (the path `design-prep.ts` emits, line ~106 `siteSpecRel`). If the file is absent or
  carries no `pinning` key, the check stands down (non-network roots keep passing).
  If present: a `sticky` spec requires ≥1 CSS rule giving the header element
  `position: sticky` or `position: fixed`; a `static` spec refuses when such a rule
  exists; any other spec value is a `SITE_PACKAGE_PINNING` violation (fail closed).
  CSS scanned = declared `stylesheet` plus `<style>` contents in `chrome.html` (the
  leaf scope; templates are page markup, not chrome). Selector match = last compound
  of each comma-split selector targets the found header (tag `header`, or a
  `.site-header`/`.site-topbar` class on any element); `@media`-nested inner rules are
  found by continuing the brace scan inside the block; `@supports`-only variants still
  count (a package-level position rule exists, which is what the criterion names).
- **D6 — fixture posture.** Directions fixture declares both fields with both
  lockup values across the 2-site file (exempt from spread, still refused on a
  missing/bad value). All chain specs declare `pinning: static`, so the committed
  packages (no header position rules) pass unchanged — no `site-packages` edit, no
  audit-evidence re-capture. The sticky accept/refuse branches are proven at
  check level instead of in the spine (limit recorded).
- **D7 — spec fixture layout.** Specs live at
  `homepage-chain/seed/00-network/homepage-design-specs/site-{1,2}.yaml`, copied by the
  existing `seedChain()` 00-network copy — zero runner changes.

## Conflicts (design wins, noted for review)

None found. The brief's "no value covers more than two thirds" reads as `≤ floor(2n/3)`:
7/10 refused, 6/10 accepted, matching the criterion's 5/5 + 6/4 accept case.

## Interfaces

- `check-homepage-directions.ts` exports: `DIRECTION_SPREAD_RULE: string`;
  `ValidatedDirection` gains `lockup: string; pinning: string` (exact per-site values,
  already narrowed to the D1 unions by validation).
- `site-design.ts` exports (new): `PINNING_VALUES = ['sticky','static']`,
  `HEADER_PINNING_POSITIONS = ['sticky','fixed']`; `SITE_PACKAGE_RULES` gains the
  `SITE_PACKAGE_PINNING` line. `check-site-design.ts` imports them.
- Site spec YAML: `lockup`, `pinning` keys (string values from directions).
- `check-site-design.ts` CLI unchanged: `bun check-site-design.ts <site_root>`.

## Units and waves

Serial-solo: every wave holds one unit (each unit's prerequisite lands in the wave
before it), so A implements this plan directly under implement-issue's serial rule.

### Wave 1 — U1: directions fields + spread rule

Owns: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`,
`subroutines/units/network-plan.md`,
`test/homepage-directions.test.ts`,
`test/fixture-network/homepage-chain/design-plan/homepage-directions.json`,
`test/fixture-network/homepage-chain/design-plan/HAND-WRITTEN.md`,
`satellite-network/test/homepage-chain-spine.test.ts`,
`satellite-network/test/fixture-network/README.md` (line only if it stops describing the file).

### Wave 2 — U2: shared pinning rule + spec-key admission

Prerequisite: U1 (spread-rule export consumed by the network-plan agreement check).
Owns: `.claude/skills/_shared/libraries/site-design.ts`,
`.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`,
`subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md`,
`test/design-instructions.test.ts`, `.claude/skills/AREA.md` (one-line doc update).

### Wave 3 — U3: spec propagation + package pinning check

Prerequisites: U1 (ValidatedDirection fields), U2 (SITE_KEYS + shared constants).
Owns: `scripts/design-prep.ts`, `test/design-prep.test.ts`,
`.claude/skills/_shared/scripts/check-site-design.ts`,
`.claude/skills/_shared/scripts/check-site-design.test.ts`,
`homepage-chain/seed/00-network/homepage-design-specs/{site-1,site-2}.yaml` (new),
`homepage-chain/seed/PROVENANCE.md` (one line).

## Criterion → proof map

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun check-homepage-directions.ts` exits 1 on all-`separate`/10 and 7-`static`/10 and missing/unknown values; exits 0 on 5+5/6+4/10; 2-site file unheld by spread | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` (spawnSync the real CLI over tmp trees) | seconds | `check-homepage-directions.ts` or spread text changes |
| 2 | `design-prep.ts --root` emits spec YAML carrying `lockup`/`pinning`; `--spec` accepts them; field-less directions → plan-repair handoff naming sites; repaired file flows | `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` + `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | `design-prep.ts`, `SITE_KEYS`, or spec shape changes |
| 3 | `check-design-instructions.ts --check-subroutines` exits 1 on staged spread-text or pinning-text drift; committed design-plan fixture passes the real directions gate | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` + `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` | seconds | rule exports or subroutine docs change |
| 4 | `bun check-site-design.ts <site_root>` exits 1 on sticky-spec/no-rule and static-spec/rule trees; exits 0 with specs absent; committed packages pass under seeded static specs | `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` + `bun run test:satellite-fixture-network` (real chain `execChainDesignCheck` runs the real gate) | minutes (spine ~75 s cap) | `check-site-design.ts`, pinning constants, or fixture packages change |

`test:satellite-fixture-network` is a step pipeline; a failed run re-executes from the
failed step under the same run root (restart boundary = one chain step; the recorded
audit set still binds inputs, so a rerun costs the render minutes only).

## Checked conditions

- C1/D1: a missing `lockup`/`pinning` is refused even at n=2 — case "refuses an entry
  missing either field on a 2-site file" (validator, same invocation).
- C1/D2: `floor(2n/3)` bound — cases refuse 7/10 `static`, accept 6/10 `sticky`+4
  `static` with 5/5 lockup; n=3 file with 3 distinct pin values fails ≥2-value and cap
  checks identically to the letter of the rule.
- C1/D2: spread exemption — case 2-site file all-same values exits 0.
- C1/D1: unknown value — case `pinning: "pinned"` on one site exits 1 naming the site.
- C2/D3: propagation covers create AND repair — cases assert spec keys on a create unit
  and a review-request repair unit; traced reason both share `spec` writer at
  design-prep.ts:~590-640.
- C2/D3: field-less directions → plan repair naming each site — case asserts
  `network-plan.json` only + violations list names both missing fields.
- C3/D2: verbatim spread text — staged `network-plan.md` rule-text mutation refuses;
  current file (post-edit, containing the export verbatim) passes in the same run.
- C3/D4: verbatim pinning line — presence assertion on `SITE_PACKAGE_RULES`; drift is
  caught by the existing staged-mutation test (traced, no new case).
- C4/D5: sticky spec without a header position rule exits 1 naming
  `SITE_PACKAGE_PINNING`; static spec with `header { position: sticky }` exits 1;
  sticky spec + rule exits 0; absent spec file with a sticky-CSS package exits 0.
- C4/D5: `pinning: "pinned"` in a spec exits 1 (fail closed).

## Doc checklist

- `subroutines/units/network-plan.md` — spread rule + field schema (U1).
- `subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` —
  pinning rule line inside the verbatim block; `site-design.md` names `pinning` in the
  spec-fields list (U2).
- `.claude/skills/AREA.md` — check-site-design line mentions the spec pinning read (U2).
- `homepage-chain/design-plan/HAND-WRITTEN.md` — states both declared fields (U1).
- `homepage-chain/seed/PROVENANCE.md` — notes the seeded design specs (U3).
- No other agent or human doc changes.

## Planned red evidence

`akrogon run-check` runs against the test commit (product code unchanged):

- `check directions-axes-red: 1` (superseded, masked missing-field fixture) then
  `check directions-axes-red2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-directions-axes-red2-1793714190114-3720701.log`
  — red: "refuses a 10-site file where every site declares separate" (expected 1, got 0),
  "refuses a 10-site file where 7 of 10 declare static pinning" (expected 1, got 0),
  and "refuses an entry missing either field and an entry carrying another value"
  (expected 1, got 0; kinds-complete entries isolate the field violations).
  Green: 5/5+6/4 accept and 2-site exemption (kept-alive evidence).
- `check prep-axes-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-prep-axes-red-1793714151647-3679654.log`
  — red: spec `lockup`/`pinning` undefined on create and repair units; field-less
  directions emit `site-1.json`/`site-2.json` instead of `network-plan.json` alone.
- `check instructions-axes-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-instructions-axes-red-1793714153814-3689584.log`
  — red: `DIRECTION_SPREAD_RULE` export undefined; `SITE_PACKAGE_RULES` lacks
  `SITE_PACKAGE_PINNING`; spec with `lockup`/`pinning` keys refused (undeclared keys).
- `check pinning-axes-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-pinning-axes-red-1793714159990-3690219.log`
  — red: sticky-spec/no-rule, static-spec/rule, and unknown-value specs all exit 0.
  Green: static-spec/no-rule and sticky-spec+rule accept cases pass pre-change
  (nothing reads the spec yet); the refused cases above are the proving signal.
- `check pinning-nospec-violation: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-pinning-nospec-violation-1793714175271-3709225.log`
  — temporary violating edit (removed spec-presence guard, naive header-position scan
  over site.css) made "a site root with no declared pinning is not checked for it"
  fail (expected 0, got 1); the edit was discarded after the run.
- `check spine-axes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-spine-axes-1793714165505-3700112.log`
  — green: committed design-plan fixture with both fields passes the real
  `check-homepage-directions.ts` gate and the spine step-table test.
