---
skill: write-satellite-batch
result: PARTIAL
coverage:
  residue:
    - "spine-beta failed: assemble-page exited non-zero"
    - "spine-gamma not run: round ended before dispatch"
units:
  - unit_id: spine-alpha
    result: done
    outputs:
      - spine/out/alpha.json
  - unit_id: spine-beta
    result: failed
    findings:
      - "assemble-page exited non-zero for spine-beta"
  - unit_id: spine-gamma
    result: not_run
---

# Ordinary batch round 1

Alpha written. Beta failed during assembly. Gamma never dispatched.
