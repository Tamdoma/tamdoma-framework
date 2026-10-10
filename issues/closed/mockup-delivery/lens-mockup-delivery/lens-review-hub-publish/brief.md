# Brief: lens-review-hub-publish

## What
The mockup `lens-client-review` phase declares `route: default` (doctor, provision, publish) again in local-business-website, national-brand-website, ecommerce-website and advertising-landing-page, reverting e9e8fa5df's `site-review`, and a blueprint conformance check asserts the mockup publication route includes connectors/publish. The built-site `site-client-review` stays `site-review`. Gallery, staging and review evidence read the active set by explicit artifact identity, never a directory scan, glob or round number. Initial versus refine publish is decided by provenance. The review link always opens one hub at `/<client_slug>/` listing exactly the active designs, so the link stays stable through selection and refinement. A relayed client pick is saved through the selection script at relay, resolved against the published path and hash. The orchestrator rechecks the selection before refine dispatch and derives `chosen_variant_path` from it with the matching annotation snapshot.

It consumes selection-active-set's active-set reader (what is published) and selection script (where the relayed pick is saved).

## Why
Found while charting the mockup-delivery reports: e9e8fa5df pointed the mockup review phase at the built-site route, so mockups never publish, and after a selection or a non-3 count Lens shows designs the client should not see.

## Done-criteria
1. Each of the four blueprints declares `route: default` on mockup `lens-client-review`. A blueprint whose mockup publication route lacks connectors/publish fails the conformance check with the phase and blueprint named, while legal same-phase pull and earlier-phase resolve overrides still pass. Proven by `bun run contracts:verify`.
2. With three designs and a selection of one, staging and the gallery contain only the selected design and its assets, chosen by artifact identity. A stray HTML file in the mockups folder is never staged.
3. Live on the retained Lens Upload Verification project (A,B): the run starts only when the project lists 0 files and ensures the serving domain first. Publishing two designs, then one, prunes the excluded design's files from Lens, and the review link returned both times is the same hub URL, which lists one card after the second publish. Every recorded written path, the created review link and a domain the run created are then deleted, and the list, served URLs, review links and domains read back absent.
4. An interrupted mirror (upload failure injected after the first batch) is reported unresolved and prunes nothing.
5. A relayed pick naming a published design is saved through the selection script with the published path and hash. A failed annotation pull keeps the saved pick. A pick naming an unpublished path is refused.
6. Refine dispatch derives `chosen_variant_path` from the saved selection with the matching annotation snapshot. A caller-supplied path that differs is refused.
