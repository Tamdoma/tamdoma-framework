# Final-shape check: build-routes (slot C)

Three objections, all on [C] lines. Rest of the [C] text matches what the rebuttals agreed and breaks no lock or Taken answer I can find.

## O1: Q1 [C] param transform is not the transform its example shows

The line defines `<param>` as "the family name with non-alphanumerics removed" but examples `SERVICE-LOCATION -> serviceLocation`, which also lowercases the first segment and camelCases the rest. Removal alone gives `SERVICELOCATION`. Left ambiguous, two implementers pick different names, and family names differing only by punctuation or case (`SERVICE-LOCATION`, `SERVICELOCATION`) map to one file name either way, which the line does not address. The name only has to satisfy Astro's param rule (build error measured in my rebuttal, slots/build-routes-rebuttal-C.md Q1: name must match `/^[a-zA-Z0-9_$]+$/`), so state one exact deterministic transform, for example lowercased with non-alphanumerics removed, and name the collision outcome.

## O2: Q1 [C] overstates what `DUPLICATE_ROUTE` catches

The line says duplicate routes, "including a member route equal to a static page route", are caught before the build, no new check. `_shared/scripts/family-membership.ts` `resolveFamilies` groups writer-manifest units by the raw `u.route` string as map key (verified in my rebuttal round), so `/about` and `/about/` are different keys and slip through, back to the measured warn-and-drop. It also cannot see static routes that are not writer units: finalize emits the 404 and thank-you/form-error pages with `unit_id: null` bindings outside the writer manifest (`dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, binding gathering). Qualify the claim to identically spelled routes among writer units, and name slash variants and finalize-generated routes as a known limit for forks/blocks.md instead of "caught".

## O3: Q2 [C] fork question presupposes one collection

The fork "asks how one collection serves exact IA routes with distinct entry identities". The probe evidence already in the chart may rule one collection out: emdash 1.0.1 `node_modules/emdash/src/schema/url-pattern.ts` `compileUrlPattern` allows one segment per placeholder and `src/query.ts` `resolveEmDashPath` looks up by `params.slug` only, so a mixed-depth family (`/<service>` plus `/<service>/<town>`) fits no single pattern with distinct identities. Asking how a converted family serves its IA routes, with splitting into two collections left open, keeps the fork from being constrained to an impossible shape.
