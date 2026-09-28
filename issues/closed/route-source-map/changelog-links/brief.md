# Brief: changelog-links

## What
`cast-draft-changelog` uses an explicit `canonical_domain` input whenever supplied, and treats a linked page as changed when any file in its page-map `sources` changed.

## Why
`derive-canonical.ts:15-24` honours `canonical_domain` only with more than one deploy host, so a single workers.dev host overrides the production domain and every production link halts `nonCanonicalLink`. `link-check.ts:38-51` maps a link only to `src/pages/<route>.{astro,md,mdx}`, so a data-only change halts `linkUnmappedToChangedPage` (#98).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `deriveCanonicalDomain` normalizes a supplied `canonical_domain` through `normalizeHost` and returns it before reading deploy hosts or SITE. Without it, the current inference stays. Tests cover a bare hostname and an explicit HTTPS URL. (B)
2. `checkClaimLink` reads the project `.page-map.json`, finds the entry for the link's route, and passes when any of its `sources` is in the changed files. A missing map halts with a named code.
3. Fixture cases in `cast-draft-changelog/test/run-fixtures.ts`: one deploy host with `canonical_domain` set accepts a production link, a data-only change to `/povrat/` passes, a dynamic route entry passes. Negative cases: a link to an unchanged page halts `linkUnmappedToChangedPage`, a non-canonical host halts `nonCanonicalLink`.
4. `bun run test:cast-draft-changelog` passes and the report records the command and exit code.
5. The configured `checks` commands from `issues/config.yaml` pass.
