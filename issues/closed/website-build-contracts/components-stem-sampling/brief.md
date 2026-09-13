# Brief: components-stem-sampling

## What
Sample component content shapes per template stem instead of per page.

## Why
Intake A58. `design-create-components/subroutines/prep/content-shape-extraction.md:124` and `phases/whole-skill-default.md:144` still sample per page, so 188 pages produced 188 samples for a handful of stems.

## Done-criteria
1. Content-shape extraction samples one representative page per template stem plus every CUSTOM page; the sample list is written to the prep output and consumed by the build.
2. A fixture site with three stems and two CUSTOM pages yields five samples.
