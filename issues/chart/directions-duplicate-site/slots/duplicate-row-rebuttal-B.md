# Slot B rebuttal: duplicate-row

R1. The reason under “1a” is not mine: “a second row for one site is never
valid work, so the refusal cannot block honest output.” A model can honestly
append a correction and leave an obsolete row. The refusal then blocks a
usable last-row plan until repair. Contract-invalid does not mean dishonest.

My reason is the demonstrated inconsistency: unused rows affect spread checks,
and successful output combines fields from different rows. Evidence:
`.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:validateHomepageDirections`;
my pure three-site case in `slots/map-B.md`, F3, where the duplicate file
refuses but the effective plan passes. Do not attribute a zero-false-block
claim to B. Model frequency and repair cost remain unmeasured.

R2. L1’s “one violation per repeated site_id” must not require one diagnostic
per distinct duplicated identity. I proposed one diagnostic for each occurrence
after the first. Three rows for one site therefore produce two duplicate lines.
That follows directly from filling the existing `directionIds` Set while
walking entries, without another Set or count table.

Evidence: `slots/duplicate-row-B.md`, D2, explicitly says “Record it for each
occurrence after the first.” The existing coverage block in
`check-homepage-directions.ts:validateHomepageDirections` needs membership,
not an additional diagnostic-deduplication state. The leaf should not require
an exact duplicate-message count either.
