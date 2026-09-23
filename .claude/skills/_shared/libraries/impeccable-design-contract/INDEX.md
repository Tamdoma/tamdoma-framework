# Impeccable Design Contract Index

## Source And License

This contract adapts the deterministic anti-pattern vocabulary from `pbakaus/impeccable` at commit `aee6ce9352b842217b3f57c78296a7a4fa35a7f3` under Apache-2.0. The upstream license blob is `bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9`, and `upstream-provenance.json` records the vendored file inventory. Tamdoma stores provenance on every active rule so framework-authored extensions cannot be mistaken for vendored Impeccable rules.

## Rules

| rule_id | category | severity | pass | upstream_band | file |
|---|---|---|---|---|---|
| side-tab | slop-border | advisory | 1 | P0 | rules/side-tab.md |
| gradient-text | slop-color | advisory | 1 | P0 | rules/gradient-text.md |
| ai-color-palette | slop-color | advisory | 1 | P1 | rules/ai-color-palette.md |
| overused-font | slop-typography | advisory | 1 | P1 | rules/overused-font.md |
| gray-on-color | quality-color | advisory | 1 | P1 | rules/gray-on-color.md |
| nested-cards | slop-layout | density-capped | 1 | P1 | rules/nested-cards.md |
| monotonous-spacing | slop-layout | density-capped | 1 | P2 | rules/monotonous-spacing.md |
| icon-tile-stack | slop-component | density-capped | 1 | P2 | rules/icon-tile-stack.md |

```yaml
resolver: impeccable_design_contract
source:
  upstream_repository: https://github.com/pbakaus/impeccable
  upstream_commit: aee6ce9352b842217b3f57c78296a7a4fa35a7f3
  upstream_license: Apache-2.0
  license_sha: bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9
  retrieved_at: 2026-08-08
  local_contract: .claude/skills/_shared/libraries/impeccable-design-contract/
rules:
  - rule_id: side-tab
    category: slop-border
    severity: advisory
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/side-tab.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: gradient-text
    category: slop-color
    severity: advisory
    upstream_band: P0
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/gradient-text.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: ai-color-palette
    category: slop-color
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/ai-color-palette.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: overused-font
    category: slop-typography
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/overused-font.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: gray-on-color
    category: quality-color
    severity: advisory
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
    file: rules/gray-on-color.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: nested-cards
    category: slop-layout
    severity: density-capped
    upstream_band: P1
    provenance: pbakaus/impeccable
    binds_to_pass: 1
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
    file: rules/monotonous-spacing.md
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
    file: rules/icon-tile-stack.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: false
      calibration_finding: true
```

## Severity Contract

`hard-fail` rules block pass 1 on any unwaived match. They use `threshold.state: not_applicable` and require no calibration values.

`advisory` rules are loaded and reported in pass 1 and never block. They are named-avoid hints with `failure_output.blocks_phase: false`.

`density-capped` rules emit calibration findings while `threshold.state: requires-calibration`. They do not block phase advancement until a later calibration issue replaces `requires-calibration` with a calibrated threshold state.

## Pass Contract

The contract runs a single deterministic pass: source-artifact checks against rules where `binds_to_pass == 1`.

## Cumulative-Signals Caveat

The density-capped rules are not proof of AI generation by themselves. They are calibration signals. The validator must surface them, but `requires-calibration` findings stay non-blocking until framework-owned evidence establishes thresholds.

