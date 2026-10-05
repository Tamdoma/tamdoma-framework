# Subroutine: units/service-page

Fixture unit subroutine for size-fit tests. Kept small and fixed: the pad
library carries the size contract, this file only has to exist so a
service-page unit resolves through the batch.units map.

1. Read the unit spec at spec_path.
2. Write the page to output_path following the section order the spec names.
3. Record the unit in the log under its unit_id.
