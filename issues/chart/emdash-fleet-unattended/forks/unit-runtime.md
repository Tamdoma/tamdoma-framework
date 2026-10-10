# Unit runtime

## Question
Does one systemd unit renderer quote ExecStart and start child bun through process.execPath, or set Environment=PATH?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- Both fixes sit in run-schedule-install.ts:57,79 (C systems rebuttal R6)
- process.execPath vs Environment=PATH (B,C) [map-merged](../slots/map-merged.md)
