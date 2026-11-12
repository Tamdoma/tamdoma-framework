# Design: site-address-lookup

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

### Replan contract (forks/replan-contract.md), taken by the operator

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3b | From now on, do these on autopilot."

The first three picks answer this round. The last sentence switches the session to autopilot and is recorded in INTAKE.md and the mode record.

- Q1: 1a. A free preview first lists what the replan will change per site. The operator starts the replan after reading it. Then the existing steps run from the plan step: changed pages are written again, the others are kept where the existing check allows, and design, build and review run at the size they have today. No new change tracking. Foreclosed: 1b (no preview), 1c (discard everything after the plan), 1d (plan files only).
- Q2: 2a. A replan may change whatever today's planner picks from the same inputs and seed. Only what a fix or a changed input touches moves, and the preview shows it. A replan never changes or buys a domain. Foreclosed: 2b (name, persona and domain frozen), 2c (missing fields only).
- Q3: 3b. The plan is rebuilt in full. Withdrawn links stay out of the fresh pick. Every other early record of the network is dropped: chosen replacements, open choices and any other change idea recorded before first deploy. Replacements come from the normal pick. Foreclosed: 3a (put recorded choices back on top), 3c (leave as today).

Reason: none stated beyond the picks. They match the round's recommendations.

Binding from the chosen options:

- The preview and the real run share one calculation of the proposed state (early records dropped, withdrawn links skipped, the effective domain). The preview writes nothing.
- The preview states the redo at the size each step really has, names links that still wait on a fresh fit check, shows old and new names and addresses in plain text, names every early record that will be dropped, and gives no dollar total.
- The route's entry at the plan step is declared in the blueprint and proven. No bypass flag.
- A configured name override stays binding on the planner.
- A missing input found by the free proof is added to the existing finished-unit check. No second checker.
- Withdrawn links are an input to the fresh pick. The proof shows a withdrawn top candidate never lands.
- The whole-route proof runs with an open choice, an applied one, an empty one and a sibling site with none, and shows that no page, evidence, outcome, saved choice or package keeps authority from a dropped record.
- The proof covers a replan that adds a page and drops a page, to show how many finished pages are redone.

Standing consultant points carried into the leaves (B rebuttal R1, R2): whether adding or dropping a page redoes more than the changed pages is unproven, and whether any never-deployed network holds ideas other than link repairs is unknown.

Drawings of the chosen options, as shown:

```text
1a
preview: "site 2: 3 pages
changed, name same"
   |
you start the replan
   |
changed pages written
again, rest kept
```

```text
3b
new plan
 + broken links stay out
 + new replacements picked
 (old choices and other
  early notes dropped)
```

### Where each decision lands for this leaf

- Scope Q3 (3a, #592 is work of this chart): applies. This leaf is the planner half. The built-page proof that closes #592 is owned by `renderer-address-binding`.
- Scope binding "the first leaf's proof runs only the plan route on a prepared copy, never fresh init, with a passing baseline arm before each changed arm": applies. Criterion 1 is the baseline arm.
- Scope Q1 and Q2 (the replan route and the whole-network rule): excluded here. Owner: `predeploy-replan-route`.
- Address Q1 (1a, one shared lookup): applies. This leaf builds the function and moves the planner to it.
- Address bindings that apply: the lookup lives next to the existing domain helper, an invalid recorded ledger name is an error, `PLAN_UPDATE_INPUT_REFUSED` stays unchanged, config bytes, config hash and persona seeds do not change, no new blocking check.
- Address Q2 (2b, the renderer writes the address at build) and its bindings about the schema graph, the built bytes, the renderer release and the #592 close proof: excluded here. Owner: `renderer-address-binding`.
- Replan contract Q2 (2a, a replan never changes or buys a domain) and the binding "a configured name override stays binding on the planner": apply. The function reads and never writes a domain.
- Replan contract Q1 and Q3 and their other bindings (preview, shared calculation, early records, withdrawn links): excluded here. Owner: `predeploy-replan-route`. The later-step proof is owned by `replan-walk`.
- Edges (the live test, the refusal, recovery): excluded here. Owner: `predeploy-replan-route`.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret or outside call is involved.
- Every test here is the proof of one done-criterion. Criterion 2 is new behavior: its test is red on the base and one deliberate break (the planner reading the config again) turns it red. Criterion 3 is a consequential negative written here at charting.
- The cheapest sufficient test is the planner's own entry on a network built in a temp project the way the existing planner tests build theirs (their own config and pool writers, one init with an in-memory hosting ledger). Charting proof P13 shows that setup plans cleanly and replans byte-identically today. That is temporary setup inside a test, not machinery. No leaf-built runner or fixture factory.
- The committed homepage-chain seed is not used: it does not plan cleanly as committed (`PLAN_FIT_STALE`, then `ANCHOR_MIX_UNPLACEABLE`), and this leaf does not repair it.
- No model or outside stage runs.
- "Never fresh init" in the scope binding is read as: every arm under proof runs only the plan command on an already planned network. The one init inside the test's setup builds that network and is not an arm.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`: the new exported function beside `effectiveSiteDomain`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: `effectiveSite` and the schema producer input `siteBaseUrl`.
- The planner's own tests under `.claude/skills/arch-plan-satellite-network/test/`.

Literal interfaces:

- Ledger name: `sites[].domain.name` of the network ledger, written by `writeSiteDomain` in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` through the CLI subcommand `write-site-domain` (flags `--network`, `--site`, `--mode`, `--name`, `--status`).
- Config name: `effectiveSiteDomain(config, siteId).preferred_name`, which applies `per_site_overrides` first.
- The function takes the config, the ledger and the site id and returns the bare domain name. Open for the plan: its exact name and whether it returns the name or the whole domain record.
- Test network: built in a temp project the way the planner's existing tests build one (charting proof P13).

State this leaf changes, and who relies on it:

- The address the planner writes into plan files moves from the config name to the shared lookup.
  - `effectiveSite` in `network-plan.ts` feeds `siteBaseUrl` of the schema producer. Decision: it uses the lookup.
  - The update-run input check in `network-plan.ts` compares the config name from `effectiveSiteDomain` with the ledger name and stops with `PLAN_UPDATE_INPUT_REFUSED`. Decision: unchanged. It keeps comparing the config name with the ledger name and does not go through the lookup.
  - `init.ts` in the same skill calls `effectiveSiteDomain` when it creates the ledger. Decision: unchanged and outside this leaf.
  - Open for the plan: whether any draw or seed in `.claude/skills/_shared/scripts/site-draws.ts` or the persona producer takes the site's address as input. Criteria 1 and 6 must hold either way.
- Open for the plan: which existing rule defines a valid domain name for criterion 3 (the ledger's `SiteDomainRecord` validation or the purchase library's own check). No second rule is written.
- Open for the plan: whether `domain-purchase-core.ts` imports anything the renderer bundle cannot carry. If it does, the function goes into a module both can import and is re-exported beside `effectiveSiteDomain`, because `renderer-address-binding` imports it into the renderer.

Exclusions and their owners:

- `siteUrlFor` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` and everything in the renderer: `renderer-address-binding`.
- The preview and the replan route: `predeploy-replan-route`.
- Other code that reads the ledger name on its own (`admin-satellite-approve/scripts/resolve-gate.ts`, `dev-cf-pages-deploy/scripts/run-network.ts`, the deploy preflight, the status report, the publish cadence scripts): unchanged, not this chart.
- Purchase keeps its existing behavior: the approved name and mode come from each ledger site's `domain` record. Unchanged. A replan never changes or buys a domain.

Dependencies: none.

### Review corrections

Slot B reviewed the draft as an implementer (chart `slots/leaf-review-B.md`). Corrections made, all agreed (A,B): the test network is the planner tests' own setup and not the homepage-chain seed (F1), the proof records say what was really run (F2), and the purchase exclusion names the ledger record as purchase's source (F3). No held disagreement.
