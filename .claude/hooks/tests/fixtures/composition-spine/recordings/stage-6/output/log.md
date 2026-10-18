---
skill: dev-extract-batch
result: DONE
coverage: complete
units:
  - unit_id: plumbing
    result: done
    outputs:
      - .temp/proof-34b/spine/out-extract/services/plumbing.json
    findings:
      - "cta: the writer section has an H2 (Ready When You Are) and an H3 (Schedule Plumbing Service). cta allows no heading key, so the H3 became headline and the H2 is kept as a heading-only block. Owner may prefer the H2 as headline."
      - "service-body: both spec tables have no header row in the source, so both rows are kept in rows."
      - "service-extras: image src values are the writer paths (/public/crew.png, /public/heater.png) verbatim. Slot names licensed-crew and service-promise are derived from the H3 units that carry the images."
  - unit_id: drain-cleaning
    result: done
    outputs:
      - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
    findings:
      - "cta: same H2/H3 handling as plumbing."
      - "service-extras not emitted: extras and promise sources are absent (conditional, INFO skip)."
inventory:
  - .temp/proof-34b/spine/out-extract/services/plumbing.json
  - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
---

Extracted both service pages into per-consumer entries (service-body, trust-stats, service-extras for plumbing only, cta).
