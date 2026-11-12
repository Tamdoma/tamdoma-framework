# Design: renderer-address-binding

## Binding decisions, verbatim

Copied from chart `issues/chart/in-flight-plan-upgrade`. Each block is the fork's `## Taken` section as recorded. Where a `## Taken` section points at the avoidance mechanisms under its Findings, that list is copied below it.

### Scope (forks/scope.md), taken by the operator

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3a |"

The round was shown twice. The operator asked for the simpler version ("elid") and answered that one. Both versions carried the same options.

- Q1: 1a. One supported way to replan a network before it first goes live, built on the existing plan run. A free test first shows which first-build cases fail today, and only those are fixed. The route states what must be redone after a replan. No converter. Foreclosed: 1b (converter per old shape with a plan version marker), 1c (close with no work).
- Q2: 2a. Whole network. Once any site of a network was deployed, or a deploy attempt is unresolved, this route replans no site of that network. Foreclosed: 2b (per site), 2c (approval as the cutoff). Adding per-site reach later needs this decision reopened by the operator.
- Q3: 3a. #592 becomes work of this chart. #583 stays its own report and is added to the end of the session's chart list as topic-theme-fit (signposts original, 2026-11-11). Foreclosed: 3b (#583 not charted this session), 3c (both here), 3d (neither).

Reason: none stated beyond the picks. They match both slots' recommendations.

Binding from the chosen options:

- The first leaf's proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm before each changed arm.
- "Was this network deployed" reuses `deployedSiteIds` plus the pending deploy file. Invalid evidence is an error, never "not deployed".
- The route refuses the whole network, with every site's bytes unchanged, when any site was deployed or a deploy attempt is unresolved.
- #592 closes only on proof that covers the built page, not the plan file alone.

Drawings of the chosen options, as shown:

```text
1a
old plan
   |
run the plan step again
   |
new plan + "redo these
pages" list
```

```text
2a
[live] [site2] [site3]
nothing changes
```

### Address (forks/address.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11 (not operator words). Mode entry: CHART.md `## Mode record`, 2026-11-11T13:32:45Z.

- Q1: 1a. One shared lookup decides a site's address: the ledger first, then the config with its override rule. Planner, preview and renderer use it. Reason: three lookups with three rules are the cause of #592, and one lookup removes the split (signpost 1a, remove a whole class of repeat failures first). Rejected: 1b (config alone, halts `CONFIG_HASH_MISMATCH` and breaks the config lock), 1c (planner left on config, plan and preview keep an address the site never uses).
- Q2: 2b. The renderer writes the site's current address into the framework-generated site-owned URLs of the structured-data graph at build. Reason: every other host in the built site is already bound at build, so the built page can no longer carry a stale host whatever steps came before, with no new check and no replan (signpost 3a, replace a fragile part with a simpler one, and signpost 1a). Rejected: 2a (through the plan, #592's own steps skip the replan and it would need a new blocking check), 2c (paths only, needs two stored shapes while live networks keep the old one).

Standing consultant dissent: none. B's three rebuttal points are accepted and bound above.

Binding from the chosen options: the avoidance mechanisms listed under Findings.

Drawing of the chosen options, as shown:

```text
1a + 2b
ledger address (config as fallback)
        |
   one lookup
   /         \
planner     renderer
(schema     (canonical, sitemap,
 file)       structured data)
```

Avoidance mechanisms of the recommended options, binding once taken:

- One shared lookup, ledger first, then `effectiveSiteDomain` with its override rule, used by planner, preview and renderer. It lives next to the existing domain helper.
- A populated but invalid ledger name is an error and never falls back to the config name.
- The existing update-run refusal `PLAN_UPDATE_INPUT_REFUSED` stays unchanged.
- Config bytes, config hash and persona seeds do not change, shown by the proof.
- The build binds only site-owned positions of the schema graph, ids and references together, never a host pattern. The own origin is identified from the graph's site-owned nodes.
- An unchanged address leaves every built byte as it was on the same renderer. No URL is re-serialized when no change is needed.
- The proof includes a client or provider value that shares the old origin and shows it unchanged.
- The fix ships as a new renderer release through the existing freeze and pin steps. The #592 close proof names the minimum fixed renderer and the existing adoption pin. No automatic re-pin, no edit to frozen bundles.
- No new blocking check. A leaf that wants a blocking own-host audit goes to the operator.
- Not covered and stated in the leaf: an absolute link to the site itself inside a written body.

### Where each decision lands for this leaf

- Scope Q3 (3a, #592 is work of this chart) and the binding "#592 closes only on proof that covers the built page, not the plan file alone": apply. Criterion 1 is that proof.
- Scope Q1 and Q2 (the replan route and the whole-network rule): excluded here. Owner: `predeploy-replan-route`.
- Address Q2 (2b): applies in full, with every binding about the schema graph, unchanged bytes, the external value that shares the old origin, the renderer release, no new blocking check and the uncovered body links.
- Address Q1 (1a): the function is built by `site-address-lookup`. This leaf moves the renderer to it. The binding "an invalid recorded ledger name is an error" applies through criterion 5.
- Address binding "an unchanged address leaves every built byte as it was on the same renderer" is criterion 3. Criterion 4 is a separate control across two releases, limited to inputs where both lookups agree.
- Address binding "`PLAN_UPDATE_INPUT_REFUSED` stays unchanged": excluded here. Owner: `site-address-lookup`.
- Replan contract (preview, shared calculation, early records, withdrawn links) and Edges (live test, refusal, recovery): excluded here. Owner: `predeploy-replan-route`. No replan is needed for an address change alone, which is what criterion 1 shows.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret or outside call is involved. No model stage runs.
- Every test here is the proof of one done-criterion. Criterion 1 is a bug fix: its test fails on release 1.16.0 and passes on the new release. Criteria 2 to 5 are consequential edge cases written here at charting.
- The cheapest sufficient test is a real build through the renderer's own entry on a temp copy of a committed fixture network that the renderer's existing tests already build. No plan run is needed: the fixture's schema file already holds its planned host. This is cross-component wiring (ledger, lookup, renderer, built files) that a unit test of `fillSchemaPayload` alone does not show, so the build is the proof and a unit test is added only where the graph logic needs it.
- The release uses the existing freeze step and its existing expectation recording. Recording expectations for the new version is test input made by the existing step, not machinery. No frozen bundle is edited.
- The whole-site search for the old host in criterion 1 is a regression proof on the fixture. It is not evidence about written bodies of customer sites.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: `siteUrlFor` and `RENDERER_VERSION`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: `fillSchemaPayload`.
- The new frozen folder under the renderer's `renderers/` directory, made by `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`.
- The renderer's own tests under `.claude/skills/dev-render-satellite/test/`.

Literal interfaces:

- The shared lookup function from `site-address-lookup` (ledger name first, then `effectiveSiteDomain` with its override rule, an invalid recorded name is an error).
- Release: `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` freezes the source `RENDERER_VERSION` (1.16.0 today, so the release needs a new version) and refuses an existing version with `RENDERER_VERSION_FROZEN`.
- Adoption: the intent file `00-network/renderer-upgrade.json` with `to_version` and `site_ids`, passed as `run-sites.ts --network <id> --upgrade <file>`. `resolveRendererVersion` keeps a site's recorded version unless the file lists the site. One writer of that file already exists: `design-satellite-homepage/scripts/design-prep.ts` lists sites whose recorded renderer is below the current one. It stays as it is. This leaf adds no automatic re-pin.
- Fixture: a committed network the renderer's existing tests build. Charting proof P6 rendered sites of `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed` by calling `renderSiteDist` directly. Open for the plan: which committed fixture builds through the real entry (`run-sites.ts`).

How the own origin is found (decision): from the site-owned nodes of the stored graph, which are the publisher or organization node and the page nodes. The rendered schema has no literal `site.base_url` field. No host pattern is matched across the file. It must work on a schema file written by an older plan, with no replan. Open for the plan: what the build does when the site-owned nodes of a stored graph do not agree on one origin.

No re-serialization (decision): when the recorded origin equals the current address, no URL is rewritten and no JSON is re-serialized, so criterion 3 holds byte for byte.

State this leaf changes, and who relies on it:

- `siteUrlFor` moves to the shared lookup. Today it reads the ledger name, then the config name without the override rule.
  - Intended difference (decision): for a site with no ledger name and a config override, the lookup gives the override's name where today's `siteUrlFor` gives the base config name. That is correct override handling, shown by criterion 5, and is outside the control of criterion 4.
  - `staleBuildInputs` in `.claude/skills/_shared/libraries/build-record.ts` compares the recorded `site_url` with a site URL its caller passes in (the approval gate and the deploy preflight). Open for the plan: confirm each caller's site URL equals the lookup's answer for such a site. If they differ there, the leaf reports the case and does not change the callers.
- Structured-data URLs in built pages move from the stored host to the current address.
  - The head values (canonical, og:url, og:image), `sitemap.xml` and `robots.txt` are already set at build in `site-package-render.ts`. Unchanged.
  - No existing check before review compares site-owned URLs with the site's address. None is added. A leaf that wants a blocking own-host check goes to the operator.
- Sites pinned to an earlier renderer keep the old behavior until their pin moves. That is the existing pin rule, shown by criterion 6.

Exclusions and their owners:

- The lookup function and the planner's use of it: `site-address-lookup`.
- The preview and the replan route: `predeploy-replan-route`.
- An absolute self-link inside a written body: not covered, by decision.
- Report #606 (planned domain availability is checked late): not this chart.

Dependencies: `site-address-lookup` (blocked-by). Output consumed: the shared lookup function.

### Review corrections

Slot B reviewed the draft as an implementer (chart `slots/leaf-review-B.md`). Corrections made, all agreed (A,B): the old-host search and the external value that shares the old origin are separate arms (F4), the same-renderer no-op rule and the cross-release control are separate criteria and the override case is an intended difference (F5), and the proof record says the probe called `renderSiteDist` directly (F6). No held disagreement.
