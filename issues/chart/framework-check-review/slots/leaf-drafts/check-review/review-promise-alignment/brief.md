# Brief: review-promise-alignment

## What

The write-review-copy text says only what `check-review-edit.ts check` compares, and keeps every editing rule it does not compare as a rule. Today `kit/quickref.md` says "Keep the structure the lane names. `check-review-edit.ts check` proves it.", although the check does not compare website meta-mapping titles (G5) or landing and pitch approved exact-wording lines (G7, G9). `subroutines/lanes/satellite.md` names "every dilutor link target" though the check compares every body link target (G10), and the SKILL.md checklist says titles are byte-identical though the satellite title is compared by parsed value (G12). The leaf corrects those lines. No rule is dropped and nothing that blocks changes.

## Why

A reviewer who trusts "the check proves it" skips the self-check for exactly the items the check does not compare. The sibling leaf `review-suffix-promise` (merged 2026-11-11) fixed the same kind of over-promise for the website metadata suffix. This leaf covers the rest (issues/chart/framework-check-review/CHART.md Destination).

## Done-criteria

1. `kit/quickref.md` names, for each lane, what `check-review-edit.ts check` compares (website: frontmatter, section markers, one METADATA delimiter line, approved spans; landing: `##` headings and the page title; pitch: the structure outside prose fields, and no empty prose field; satellite: the link sentinel count, the set of body link targets, the page title value; every lane: no page goes missing) and says the reviewer keeps the other rules by reading. (D)
2. `subroutines/lanes/satellite.md` says every body link target is kept, not only dilutor targets.
3. The SKILL.md checklist and lane files claim byte identity only for what is compared byte for byte, and the satellite title rule says the title keeps its value.
4. Every editing rule that is in the text today (approved text never edited, titles never edited, including meta-mapping titles and landing and pitch approved exact-wording lines) is still in the text.
