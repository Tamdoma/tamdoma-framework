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
      - "Emitted service-body, trust-stats, service-extras, cta (service-extras present in content)."
      - "cta entry has only headline/body/ctaText/ctaHref, so the writer H2 'Ready When You Are' is the headline and the H3 'Schedule Plumbing Service' is kept as a markdown heading at the start of body."
      - "Page H1 not projected: the service template declares no hero consumer."
      - "Spec table (Drain/Vent) has no header row; the markdown header line is kept as the first row."
  - unit_id: drain-cleaning
    result: done
    outputs:
      - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
    findings:
      - "Emitted service-body, trust-stats, cta. service-extras skipped (extras and promise sources absent, conditional)."
      - "cta entry has only headline/body/ctaText/ctaHref, so the writer H2 'Ready When You Are' is the headline and the H3 'Schedule Drain Cleaning' is kept as a markdown heading at the start of body."
      - "Page H1 not projected: the service template declares no hero consumer."
      - "Spec table (Line/Method) has no header row; the markdown header line is kept as the first row."
inventory:
  - .temp/proof-34b/spine/out-extract/services/plumbing.json
  - .temp/proof-34b/spine/out-extract/services/drain-cleaning.json
local_plans: []
---

# dev-extract-batch b1

Extracted two service pages from the composition-spine fixture. Writer files were truncated at the METADATA boundary. trust-stats stats were copied verbatim from the composition props.
