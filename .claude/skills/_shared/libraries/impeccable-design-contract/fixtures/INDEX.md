# Impeccable Fixture Index

| case | purpose |
|---|---|
| `01-pass-clean` | clean artifact produces no pass-1 blocking findings |
| `02-hard-fail-gradient-text` | `gradient-text` and `ai-color-palette` rules report advisory findings, non-blocking |
| `03-requires-calibration-nested-cards` | `requires-calibration` density rule is non-blocking |
| `04-non-renderable-svg` | non-renderable artifact resolves without pass-1 findings |
| `05-waived-finding` | waiver remains visible and removes the block |
| `07-hard-fail-side-tab` | `side-tab` rule reports advisory finding, non-blocking |
| `08-hard-fail-ai-color-palette` | `ai-color-palette` rule reports advisory finding, non-blocking |
| `09-hard-fail-overused-font` | `overused-font` rule reports advisory finding, non-blocking |
| `11-hard-fail-gray-on-color` | `gray-on-color` rule reports advisory finding, non-blocking |
| `12-requires-calibration-monotonous-spacing` | `monotonous-spacing` density rule is non-blocking |
| `14-requires-calibration-icon-tile-stack` | `icon-tile-stack` density rule is non-blocking |
| `15-client-font-exempted` | `client-fonts.json` exemption suppresses the `overused-font` advisory finding |
| `16-client-font-unlisted` | unlisted `overused-font` match reports advisory finding, non-blocking |
