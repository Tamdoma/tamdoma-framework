---
skill: dev-extract-batch
result: DONE
coverage: complete
units:
  - unit_id: services-plumbing
    result: done
    outputs:
      - /.temp/unit-outcome-proof/extraction/site/src/data/services/services-plumbing.json
    findings:
      - "CORRECTED: meta.description was missing; set verbatim from meta-lookup.json for /services/plumbing/."
      - "CORRECTED: hero and service-intro entries had only `component`; added sectionId, parseStatus=structured, and blocks[] from the writer source."
      - "CORRECTED: hero heading set from the writer H1 'Plumbing | Proofline Services in Riverton'; hero paragraph stored as a block."
      - "CORRECTED: service-intro heading 'What We Cover' and H3 blocks Leak Repair and Drain Clearing added verbatim."
      - "NOTE: block `shape` left unset (optional); section-shape-contract not read, so shape_kind and required-field checks were not run."
inventory: []
local_plans: []
---

# Extraction review r1 b1

Reviewed services-plumbing against the writer source. Both marked sections (hero, service-intro) were present as keys but empty of content. Corrected in place from the writer source and meta lookup. Writer metadata after `<!-- METADATA -->` was excluded.
