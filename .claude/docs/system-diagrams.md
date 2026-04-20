# System Diagrams

## Phase Completion

```text
skill phase
  |
  v
execution log + outputs
  |
  v
deterministic deliverable verification
  |
  +--> block if missing outputs / placeholders / failed shared promotion
  |
  v
[optional test-verify phase]
  |
  v
checkpoint or next phase
```

## Blueprint Pattern

```text
work phase
  -> deliverable + handoff + log
  -> [optional explicit test-verify phase]
  -> [optional checkpoint]
  -> next phase
```
