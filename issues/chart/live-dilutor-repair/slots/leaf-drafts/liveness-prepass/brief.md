# Brief: liveness-prepass

## What

`renderSites` checks every target's cited dilutor URLs before any build change. After the existing local pre-passes and immediately before the `renderer_upgrade` intent write, a pre-pass runs the existing dilutor liveness check over each target's `04-content/dilutors.json`. When any target fails, it raises one `RenderNetworkHalt` with no site, recorded through `recordPrepassFailure` as one failed `network-build` phase-log entry, whose message lists every failing site with its URLs and outcomes. Nothing else is written: no site output, no `renderer_upgrade` intent, no assignment change. The per-site audit still runs its own liveness check and stays the evidence owner. `dev_source` runs skip the pre-pass.

## Why

Tamdoma/tamdoma-framework#624: the render loop stops at the first site whose audit fails liveness, so later sites never render and their blocked URLs stay unknown. Each further blocked URL then costs another repair and content round. The same check run once before the build names every failure in one halt (session signpost 7a: check at the first cheap point).

## Done-criteria

1. On an audited render fixture with three targets where one site cites a URL a loopback server answers with a `cf-mitigated` challenge and another cites a URL it answers 404, `renderSites` throws one `RenderNetworkHalt` with code `DILUTOR_LIVENESS_UNVERIFIED` and a null site. Its message names both URLs, each with its site and outcome. One failed `network-build` phase-log entry with that code is recorded. No site output, no `renderer_upgrade` intent and no assignment change exist after the halt.
2. With only the 404 URL failing, the code is `DILUTOR_LIVENESS_FAILED`. A target whose `dilutors.json` cites no URL counts as `DILUTOR_LIVENESS_FAILED` for that site and is listed by site with no URL.
3. With every cited URL live, the render proceeds and each site's audit records its liveness evidence as before.
4. A target with no `04-content/dilutors.json` stops the pre-pass at once with a `RenderNetworkHalt` carrying the audit's own code and that site's id, recorded through `recordPrepassFailure`, with no other write.
5. A `dev_source` run sends no liveness request.
