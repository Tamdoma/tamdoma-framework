# A sourced-number check keyed on printed value accepts numeric misattribution

## Case

review-page-contracts added `assertSourcedNumbers`, which builds a map of printed digit sequences to their dossier `source_url`s and passes a printed number when any matching value's URL appears in the same sentence or a `Source:` footnote. The map is keyed on the printed string only, so a number attributed to the wrong provider passes: printing Valley Comfort's 4.6 as Sunward Air's rating is accepted when the valley-comfort URL is footnoted anywhere on the page.

## Evidence

`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertSourcedNumbers` (`sourcedNumbers` map keyed on `match[0]`); review-A Nit N2 in `issues/open/review-lane-provenance/review-page-contracts/review-A.md`. The check implements the D7 spec verbatim, so the ceiling is spec-inherent, recorded as a nit.

## Learning

A "every printed number must carry a source" check that keys sources on the digit string verifies presence, not attribution. When the claim's subject matters, the check needs entity-scoped matching (number + named entity in the same sentence) or the limitation must be documented explicitly; a value-keyed map silently widens "unsourced" coverage into "any sourced value anywhere."
