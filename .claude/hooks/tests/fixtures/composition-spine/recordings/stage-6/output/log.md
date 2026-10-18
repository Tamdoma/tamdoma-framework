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
      - "cta: section H2 'Ready When You Are' mapped to headline (only allowed key); H3 'Schedule Plumbing Service' kept as a block heading with the body paragraph as block content, so the body text appears in both body and blocks[0].content. Owning agent to confirm preferred mapping."
      - "Spec table first markdown row (header position) treated as data row: rows [[Drain, 2 inch], [Vent, Through roof]]. Price table header (Service, Price) used as item keys."
  - unit_id: drain-cleaning
    result: done
    outputs:
      - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
    findings:
      - "service-extras skipped: extras and promise sources absent (conditional)."
      - "cta: same H2-as-headline and H3-as-block mapping as plumbing."
inventory:
  - .temp/proof-34b/spine/out-extract/services/plumbing.json
  - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
---

Extracted four consumer entries for plumbing and three for drain-cleaning. Writer files truncated at the METADATA boundary.
