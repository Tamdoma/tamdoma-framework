# Brief 2: doc propagation of `us` default / `[]` fail-closed

## 1. Goal

Propagate the leaf `us-jurisdiction-default` semantics (plan D5, D7) through
the remaining owned doc surfaces: `us` is the documented default no-opt-in
region value, `[]` stays fail-closed consent-required, and "deny when in
doubt" is conditioned on opt-in regions, Clarity, or ad tags. Worktree:
`/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/us-jurisdiction-default`.

## 2. Numbered acceptance criteria

1. `kit/contracts.md` ~:383-386 distinguishes absent `regions` (resolved by
   the analyze-requirements Step 2 jurisdiction check; `[us]` is the default
   no-opt-in value for a US-only audience) from explicit `regions: []`
   (consent-required, fail-closed). ~:456 keeps deny-for-opt-in-or-unknown.
2. `kit/quickref.md` ~:187 makes the same absent-vs-`[]` distinction and
   names `[us]` the default no-opt-in value.
3. `libraries/consent-patterns.md` :12-16 conditions the "when in doubt,
   default to denied" rule on an opt-in region, Clarity enabled, or ad tags
   configured, and states a confirmed US-only GA4-only config
   (`regions: [us]`) resolves `default: granted` without a warning. The
   US-only example ~:235-238 uses `regions: [us]`.
4. `SKILL.md` ~:224 notes the Step 2 jurisdiction check runs on both entry
   paths (supplied and derived requirements); ~:381 keeps
   granted-for-opt-in-or-unknown as Bad. Frontmatter `version: "3.1.0"` ->
   `"3.2.0"`.
5. `dev-build-astro/subroutines/analytics/consent-lifecycle.md` :112 adds
   `us` to the regions enumeration; :121-129 names `[us]` the default
   no-opt-in value; ~:190 keeps `[]` consent-required.
6. `dev-build-astro/subroutines/analytics/apply-config.md` consent table
   ~:189-191 names `[us]` the default no-opt-in value; example ~:283 uses
   `regions: [us]`.
7. `bun run hooks:parity && bun run contracts:verify` green with
   `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/kit/contracts.md` — :145-175, :375-390, :450-460
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` — :180-195
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md` — :1-20, :215-250
- `.claude/skills/arch-create-analytics-config/SKILL.md` — :215-230, :375-385
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — :105-135, :185-195
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — :185-200, :275-295
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — Step 2 as landed by brief 1 (the semantics these docs describe)
- `issues/open/consent-jurisdiction-path/us-jurisdiction-default/plan.md` — D5 (registered checkout, read-only)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

All edits are doc text; no code interfaces. Semantics to describe (already
landed in analyze-requirements.md by brief 1):

- `regions` enum `[eu, us_ca, uk, br, us]`; `[us]` = documented default for a
  US-only audience, no opt-in jurisdiction.
- Absent `regions` key -> Step 2 jurisdiction check derives `[us]` from
  US-only business evidence or asks the blocking question / halts
  `MISSING_INPUT` unattended.
- Explicit `regions: []` = apply to all = consent-required (fail-closed).
- "Deny when in doubt" applies when regions contain an opt-in jurisdiction,
  Clarity is enabled, or any ad tag is configured; GA4-only `[us]` ->
  `mode: none`, `default: granted`.

Keep each edit minimal: adjust the cited lines/blocks, do not rewrite
sections. `contracts.md:160` example `regions: [eu, us_ca]` stays (input
contract example, not a default statement). `consent-patterns.md` Global
example `:247` keeps `us_ca`. `analyze-requirements.md` Step 0c map keeps
`[us_ca]` — do not "fix" it here.

## 5. Do-not, reasons and exceptions

- Do not edit `analyze-requirements.md`, `config-schema.yaml`, or any file
  under `test/` — briefs 1 and 3 own them.
- Do not edit `verify-consent-lifecycle.js` or `clarity-decision.md` —
  outside the design's owned surfaces (plan L1).
- Do not delete the "deny when in doubt" rule — foreclosed; it is
  conditioned, not removed.
- Do not add `us` to fixture files under `dev-build-astro/scripts/fixtures/`
  or `test/mpa-navigation/` — `us_ca` remains valid there; not owned.
- Return a mismatch with evidence to the plan author instead of changing
  scope or an interface; the exception is a revised brief from B authorizing
  that change. These exclusions exist because the design is locked and
  sibling briefs own the other surfaces.

## 6. Ordered steps

1. Read the read-first files; confirm current text at the cited regions.
2. Edit `contracts.md` (criterion 1), `quickref.md` (criterion 2).
3. Edit `consent-patterns.md` (criterion 3).
4. Edit `SKILL.md` (criterion 4).
5. Edit `consent-lifecycle.md` (criterion 5), `apply-config.md` (criterion 6).
6. Run the changed-test command (criterion 7).

Advisory size: 6 files, under 24 turns.

## 7. Commands

```bash
export AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. No other suite; B runs the full suite separately.

## 8. Done-when, evidence and report

All six files edited per criteria, changed-test command output pasted green.
Limitations and unverified criteria remain explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
