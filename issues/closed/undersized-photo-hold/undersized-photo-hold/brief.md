# Brief: undersized-photo-hold

## What

The info-gathering photo-intake approval gate (`.claude/hooks/validation/validate-photo-intake.ts`) holds approval on each client photo whose longest side is under 1920 px, asking the operator for the full-size original, until the operator answers fix or proceed. The photo keeps its managed WebP derivative and its place in photo-map.json `entries`, so proceed uses it as is.

## Why

Client photos far below their display size reach production with no warning (Tamdoma/tamdoma-framework#385): intake converts and approves a 605x554 crop the same as a 4000 px original, and nobody is asked for the original while client contact is fresh.

## Done-criteria

1. In each of the four photo-intake blueprints, info-gathering approval holds while a photo entry's longest side is under 1920 px, with a hold message naming that photo, its dimensions and a request for the full-size original, and passes after the operator answers proceed, with the photo's entry and derivative still in photo-map.json.
2. A fix answer keeps the hold; replacing the photo with new bytes asks again, and an unchanged photo keeps its earlier answer.
3. A photo whose longest side is 1920 px or more raises no size hold, and no logo entry raises one at any size.
4. A photo-map.json whose entries lack `width`, `height` or `kind` is refused as a failed intake result with a message to rerun the photo intake optimizer, never passed.
