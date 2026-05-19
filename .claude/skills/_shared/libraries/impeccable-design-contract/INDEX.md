# Impeccable Design Contract Index

## Source And License

This contract adapts the deterministic anti-pattern vocabulary from `pbakaus/impeccable` at commit `642f03d5a10eb3deb91bd511241e387e23b9aa39` under Apache-2.0. The upstream license blob is `bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9`, and `upstream-provenance.json` records the vendored file inventory. Tamdoma stores provenance on every active rule so framework-authored extensions cannot be mistaken for vendored Impeccable rules.

## Rules

| rule_id | category | severity | pass | upstream_band | file |
|---|---|---|---|---|---|
| side-tab | slop-border | hard-fail | 1 | P0 | rules/side-tab.md |
| gradient-text | slop-color | hard-fail | 1 | P0 | rules/gradient-text.md |
| ai-color-palette | slop-color | hard-fail | 1 | P1 | rules/ai-color-palette.md |
| overused-font | slop-typography | hard-fail | 1 | P1 | rules/overused-font.md |
| pure-black-white | quality-color | hard-fail | 1 | P1 | rules/pure-black-white.md |
| gray-on-color | quality-color | hard-fail | 1 | P1 | rules/gray-on-color.md |
| nested-cards | slop-layout | density-capped | 1 | P1 | rules/nested-cards.md |
| monotonous-spacing | slop-layout | density-capped | 1 | P2 | rules/monotonous-spacing.md |
| everything-centered | slop-layout | density-capped | 1 | P2 | rules/everything-centered.md |
| icon-tile-stack | slop-component | density-capped | 1 | P2 | rules/icon-tile-stack.md |
| color-theory | color-judgment | advisory | 2 | P2 | heuristics/color-theory.md |
| typography-laws | typography-judgment | advisory | 2 | P2 | heuristics/typography-laws.md |
| layout-rhythm | layout-judgment | advisory | 2 | P2 | heuristics/layout-rhythm.md |
| motion-restraint | motion-judgment | advisory | 2 | P3 | heuristics/motion-restraint.md |
| surface-confirmation | surface-judgment | advisory | 2 | P3 | heuristics/surface-confirmation.md |
| persona-red-flags | persona-judgment | advisory | 2 | P3 | heuristics/persona-red-flags.md |
| hero-eyebrow-chip | slop-typography | advisory | 2 | P2 | heuristics/hero-eyebrow-chip.md |
| repeated-section-kickers | slop-typography | advisory | 2 | P3 | heuristics/repeated-section-kickers.md |

```yaml
resolver: impeccable_design_contract
source:
  upstream_repository: https://github.com/pbakaus/impeccable
  upstream_commit: 642f03d5a10eb3deb91bd511241e387e23b9aa39
  upstream_license: Apache-2.0
  license_sha: bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9
  retrieved_at: 2026-05-19
  local_contract: .claude/skills/_shared/libraries/impeccable-design-contract/
rules:
  - rule_id: side-tab
    category: slop-border
    severity: hard-fail
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/side-tab.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: gradient-text
    category: slop-color
    severity: hard-fail
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/gradient-text.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: ai-color-palette
    category: slop-color
    severity: hard-fail
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/ai-color-palette.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: overused-font
    category: slop-typography
    severity: hard-fail
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/overused-font.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: pure-black-white
    category: quality-color
    severity: hard-fail
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/pure-black-white.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: gray-on-color
    category: quality-color
    severity: hard-fail
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/gray-on-color.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: nested-cards
    category: slop-layout
    severity: density-capped
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/nested-cards.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: monotonous-spacing
    category: slop-layout
    severity: density-capped
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/monotonous-spacing.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: everything-centered
    category: slop-layout
    severity: density-capped
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/everything-centered.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: icon-tile-stack
    category: slop-component
    severity: density-capped
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    pass_2_applicability: applicable
    file: rules/icon-tile-stack.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
  - rule_id: color-theory
    category: color-judgment
    severity: advisory
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/color-theory.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: typography-laws
    category: typography-judgment
    severity: advisory
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/typography-laws.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: layout-rhythm
    category: layout-judgment
    severity: advisory
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/layout-rhythm.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: motion-restraint
    category: motion-judgment
    severity: advisory
    upstream_band: P3
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/motion-restraint.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: surface-confirmation
    category: surface-judgment
    severity: advisory
    upstream_band: P3
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/surface-confirmation.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: persona-red-flags
    category: persona-judgment
    severity: advisory
    upstream_band: P3
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/persona-red-flags.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: hero-eyebrow-chip
    category: slop-typography
    severity: advisory
    upstream_band: P2
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/hero-eyebrow-chip.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: repeated-section-kickers
    category: slop-typography
    severity: advisory
    upstream_band: P3
    provenance: pbakaus/impeccable
    binds_to_pass: 2
    pass_2_applicability: applicable
    file: heuristics/repeated-section-kickers.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
```

## Severity Contract

`hard-fail` rules block pass 1 on any unwaived match. They use `threshold.state: not_applicable` and require no calibration values.

`density-capped` rules emit calibration findings while `threshold.state: requires-calibration`. They do not block phase advancement until a later calibration issue replaces `requires-calibration` with a calibrated threshold state.

`advisory` rules bind to pass 2 and never run as deterministic pass-1 checks. In this issue pass 2 ships in HALT mode until the runtime can enforce the structured-output schema.

## Pass Contract

Pass 1 runs deterministic source-artifact checks against rules where `binds_to_pass == 1`.

Pass 2 asks what still feels generated after pass 1. It must run only when the pass-2 handoff can enforce structured output. Until then the validator emits `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`.

## Cumulative-Signals Caveat

The density-capped rules are not proof of AI generation by themselves. They are calibration signals. The validator must surface them, but `requires-calibration` findings stay non-blocking until framework-owned evidence establishes thresholds.

