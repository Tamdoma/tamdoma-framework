# Final shape: convert fork, A's autopilot pick 1a 2a 3a 4a 5a

Corrections from the rebuttal are marked [B F2], [B F3], [B F4].

## Leaf convert-fit-parity (Q1 1a)

1. Per-route JSON-LD. `write-profile.ts` captures every static route's `application/ld+json` blocks from the built static output into one generated route map in the EmDash profile; the kit EmDash layout emits the blocks mapped to the current route and nothing else for JSON-LD. Delete `findJsonLdGraph` and the single `SITE_GRAPH` / `[JSON_LD_GRAPH]` paste. Common-script extraction never copies `ld+json` (closed review N4), so the map is the only JSON-LD path. A route absent from the map (CMS-created later) emits no JSON-LD. Proof: crawl-compare json-ld equality on a fixture whose routes carry different graphs, red before.
2. Fit check `REPLACED_FILE_EXTRA` (`convert-fit.ts` `replacedFileFindings`): the fix text never advises deleting the import; an `astro:transitions` import names `dev-build-astro` version-migration router removal (which keeps per-navigation analytics through its baseline) as the route to clear it.
3. The replaced-file `src/data` exemption covers only `.json` files; a code module under `src/data` imported by a replaced file stays a `REPLACED_FILE_EXTRA` finding.
4. Out of scope (Off route): kit hero variants or extra hero fields, ClientRouter preservation, project section props. [B F2] Section-prop loss is not established as only a project-map gap: kit home/entry routes pass only hero and blocks, so route-derived values (breadcrumbs, component context) do not reach blocks; this leaf does not claim to catch or carry them. [B F3] crawl-compare rejects represented HTML differences (JSON-LD, headings, text, scripts) but does not prove navigation analytics execution; the router route relies on version-migration's own per-navigation analytics baseline.

## Leaf setup-doctor-truth (Q2 2a, Q3 3a, Q4 4a)

1. `cf-setup.ts` `listZones` requests `page=N&per_page=50` from 1 through `result_info.total_pages`; the envelope type declares `result_info`; a missing `result_info` or a failed later page fails discovery through the existing transport error path with operation, status and body. Dry-run returns the same paginated envelope shape.
2. Delete `githubAppItems`, its two `gh api` probes and their types; the doctor emits no `github_app_installation` item. The `cloudflare-github-app` doc anchor stays. Replace the closed-chart test expectation that a failing probe yields zero counts with an assertion that no app item exists.
3. Resolve every declared filesystem path once at the setup boundary with `resolveRepoPathField`: the handoff argument, `registry_path`, `log_path`, `readiness_path`, env template and guidance paths, smoke/provision `project_root` [B F4], `project_config_path`, `prep_handoff_path`, `bring_up_handoff_path`, `deploy_handoff_path`. Guarded smoke resolves its runner script path and sets the subprocess `cwd` to the repo root [B F4]. URL, hostname, `output_dir`, `repo_subdirectory` fields untouched; `readJsonFile` untouched. Proof: the real entry point run from a repo subdirectory with an unmodified `/.spec/...` handoff, including guarded downstream dispatch, under the resolver's test spec-root binding.

No blocked-by between the two leaves. No live account in done-criteria. B dissent kept: 1b preserve project layout; 5b four leaves.
