---
skill: write-satellite-batch
result: FAILED
coverage: complete
units:
  - unit_id: spine-beta
    result: done
    outputs:
      - spine/out/beta.json
  - unit_id: spine-gamma
    result: failed
    findings:
      - "spine-gamma output failed the payload shape check"
---

# Ordinary batch round 2

Retry round carrying only failed and unresolved units. Beta written. Gamma
attempted and failed again.
