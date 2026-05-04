# Cross-Cutting Validator Fixture

## Rendered Surface

This fixture snapshots the disavow-requires-two-signals report surface as a validator-leak proof. The rendered disavow claim resolves through [disavow-justification-stance] and contains no unresolved placeholders.

| entry | detector_families | rendered_state |
|---|---|---|
| domain:two-detector.test | toxicity-tiering, ahrefs-spam-signals | rendered |
| domain:single-detector.test | ahrefs-spam-signals | No corroborating [16] or [08] signal - disavow withheld. |

## Sources

- [disavow-justification-stance]
