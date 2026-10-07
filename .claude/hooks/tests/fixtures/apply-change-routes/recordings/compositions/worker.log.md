## Summary
Changed `variant` from `base` to `alt` on the `comp-section-service-area-grid` section in `custom/homepage.json`. No other prop or file changed.

## Deliverables
- .temp/apply-change-proof/compositions/composition-maps/custom/homepage.json

## Decisions
- Applied the requested value `alt` as given. The composition contract lists `base | image` as variant values, so `alt` may fail the variant validity rule if the component map has no such variant. Validation was not run, per the apply-change scope.

## Affected Files
.temp/apply-change-proof/compositions/composition-maps/custom/homepage.json

## Handoff Notes
Verify that `alt` exists for `comp-section-service-area-grid` in `_component-map.json` before downstream use.
