# Final-shape check, slot C: answer-attribution

One defect, in a [corr] item. Everything else in the shape works against the code as inspected: `SiteInputs.siteType` is available at `collectSources` for the local_qa gate, `fillSchemaPayload` already rebuilds every node and strips references to removed `@id`s in a second pass, `hasSitePackage` exists, and every `url`/`sameAs`/`@id` value in the local_qa templates is an absolute own-host URL, so the host rule and its unparseable-value refusal break no current template.

## F1. Exact-`@id` removal and refusal key on a string neither the renderer nor the audit holds

Taken Q1 and Q3 match the author node by `@id` exactly equal to `<site base_url>#answer-author`. That string is baked into stored schema at plan time from the planned domain. At render time `fillSchemaPayload` receives a caller-passed `siteUrl` input, not the stored `site.base_url`, and existing callers pass values that cannot equal it: `prepareSiteDist` renders previews with `https://<siteId>.preview.invalid`, and the frozen-renderer expectation harness renders with `https://<siteId>.fixture.test`. On those paths the exact match silently removes nothing. The audit has the same gap: `audit-core.ts` holds no per-site stored `base_url` (its one site-url source is a build record's `site_url`, again the caller-passed value), so the exact-equality refusal has no named source for the string it compares against.

Bounded honestly: production `siteUrlFor` derives the domain from ledger or config, which normally equals the planned domain, and the surviving node's `url`/`sameAs` still trip the host rule in the audit. So the destination does not silently leak where the network audit runs. What breaks is the strip and the exact-id refusal themselves: they no-op wherever `siteUrl` diverges from the planned domain, which includes the leaf's own expectation-render proof surface, and the audit then halts naming an upgrade the site may already have taken.

What removes it: match the `@id` fragment `#answer-author` (parse the URL, compare the fragment) in both the renderer strip and the audit rule. Within one site's graph that fragment is unique by construction, and neither consumer needs a base-url string it does not have.

Evidence, all `[code]` inspected 2026-10-29:
- `arch-discover-page-schema/templates/local-qa-about.json`: `"@id": "{{site.base_url}}#answer-author"`; token bound in `arch-plan-satellite-network/scripts/schema-mapper.ts` `pageTokens` from `args.siteBaseUrl` (`https://` + planned `site.domain_name` in `network-plan.ts`). Recorded fixture value: `https://abqplumbinganswers.example#answer-author` under `fixture-network/sites/site-4/07-build/dist/`.
- `dev-render-satellite/scripts/site-dist.ts`: `fillSchemaPayload(..., siteUrl, ...)` signature takes the caller input; `prepareSiteDist` passes `` `https://${input.siteId}.preview.invalid` ``.
- `dev-render-satellite/test/fixture-ctx.ts` `fixtureSiteUrl` returns `` `https://${siteId}.fixture.test` ``, used by `test/record-expectations.ts` for expectation renders.
- `test-audit-satellite-network/scripts/audit-core.ts`: no site `base_url` anywhere; the sole site-url use is `record.site_url` in the reachability check.
