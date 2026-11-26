---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings:
      - "No record states evaluation or return-to-sport test content, rehab timeline, referral need, accepted plan names or Medicare coverage."
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
    findings:
      - "Prep defect: areas-served cites locations/summit/geo-areas.md, which is not on source_paths. No town is named."
      - "Post-surgical rehabilitation is listed only in the research scope, not in a business record."
---

# Write batch b1

Wrote two pages in create mode.

- sports-injury now names the Maple Street Run Lab return-to-run program.
- summit now includes the Saturday Walk-in Screening. The sports-injury FAQ mentions it too.

## Open

The summit areas-served section does not meet its required topic (nearby towns patients come from). Prep needs to add `locations/summit/geo-areas.md` to the unit's `record_paths`, then that section can be rewritten.

The business records are marked as test fixtures that must never be published.
