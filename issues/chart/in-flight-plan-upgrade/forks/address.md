# Address: which source decides a site's address

## Question

Background: a planned site's address (its domain) is stored twice. The network config holds the first choice. The ledger holds the current choice, and the operator changes it there with `write-site-domain`. The planner writes the config address into the site's schema file as full URLs. The renderer reads the ledger address first. Report #592: the operator changed three planned addresses in the ledger and rebuilt, and the built pages still carried the old hosts.

Q1. Which source decides a site's address when the plan is made?

- 1a One shared lookup, ledger first and config as the fallback, used by the planner and the renderer alike. A changed ledger address reaches the plan files on the next replan.
- 1b The config alone. An address change is a config edit followed by a replan.
- 1c Leave the planner on the config address. Only the built page is fixed (Q2).

Q2. How does a changed address reach the built page?

- 2a Through the plan. The operator changes the address, replans (the preview shows the address change), then rebuilds. The renderer keeps trusting the URLs in the schema file.
- 2b At build. The renderer writes the site's current address into the site-owned URLs the framework generates (the structured-data graph: the site's own publisher or organization node, page URLs and ids, and references to them), whatever host the schema file holds. No replan is needed for an address change alone.
- 2c In the data shape. Plan files stop storing the host for site-owned URLs and store paths only. The renderer adds the host.

Reshaped 2026-11-11 after the exchange: 2b first said "every site-owned URL of the built page". B withdrew mandatory handling of absolute self-links in written bodies for lack of evidence that they occur, and both slots accept the narrower promise.

### Carries

- Scope fork, taken 2026-11-11 (forks/scope.md): #592 is work of this chart and closes only on proof that covers the built page. No converter. A live network's recorded plan is never rewritten.
- Replan contract fork, taken 2026-11-11 (forks/replan-contract.md): a free preview lists what a replan changes and shows old and new addresses in plain text. The preview and the real run share one calculation of the proposed state, including the effective domain. A replan never changes or buys a domain.
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks.
- Mode: autopilot since 2026-11-11. A answers this fork by the evidence and the signposts. A new blocking check is the operator's to approve, so an option that needs one makes the chart wait.
- Earlier locks: configs stay byte-identical, hashes and seeds hold (satellite-config-evolution). Stored plan values of served networks are drift-locked, fix at the consumer (lesson 2026-10-29). Report #518 (closed 2026-11-06, delivered by working-title-name) covered replacing a planned domain after the plan step, with the correction that `config_hash` must stay unchanged.
- Related fork paths: forks/scope.md, forks/replan-contract.md. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/address-A.md, slots/address-B.md, slots/address-merged.md, slots/address-rebuttal-B.md. A and B picked 1a and 2b independently.

Research, all tier better-than-training (inspected code at d41fd0ce3f and one free local probe, 2026-11-11), plus the operator-named report #592 (unverified intake):

- Q1. Three lookups for one value: the planner's `effectiveSite` reads config with overrides through `effectiveSiteDomain` (`network-plan.ts:191-203`, A read), the renderer's `siteUrlFor` reads the ledger first and then config without overrides (`render-sites.ts:162-180`, A read), purchase reads the ledger (`purchase-approval.ts`, B and Explore). `write-site-domain` changes only the ledger. With no cycle history a plan run after it passes and bakes the config host (`network-plan.ts:1084`, A read, measured by B's scope probe). A config edit before any cycle halts `CONFIG_HASH_MISMATCH` (`network-plan.ts:561-568`). On update runs the planner already refuses a config address that differs from the ledger name (`PLAN_UPDATE_INPUT_REFUSED`, B read). What it changed: nothing, it confirmed the split the report suspected and ruled out 1b.
- Q2. Canonical link, og:url, og:image, sitemap.xml and robots.txt take the host at build time (`site-package-render.ts` `packageHead`, `renderSitePackage`, B read). `fillSchemaPayload` uses the build-time host only for URLs it creates and keeps stored ones (`site-dist.ts:400-445`, A read). In the copied fixture the own host appears 72 and 89 times in the two schema files and in no other per-site file (B measured). No check before review compares site-owned URLs with the site's address, and build freshness does not catch a rebuild that kept old schema URLs (B read). B's free render probe (temp copy of the fixture, renderer 1.16.0, no model, network or deploy call, temp deleted): today's build with a new address has the new canonical, og:url, robots and sitemap address and the old schema host. A scratch swap of URL fields under one known old origin gave zero byte differences across 19 built files when the origin matched and no old host in the home page when it differed. Limits: the old origin was supplied, one site type, no body links, external values that share the old origin were not tested. What it changed: 2b's promise was narrowed to framework-generated URLs, and the renderer release step became part of its cost.

Rebuttal (B), three points, all accepted:

- R1. "Only the schema file holds the own host" is a fixture result, not a claim about every network. B withdraws mandatory body-link handling and accepts the narrower promise. A whole-site search for the old host is a regression proof on the fixture, not evidence about customer bodies.
- R2. The rendered schema has no literal `site.base_url` field. That is a template token. The leaf identifies the recorded own origin from the site's publisher or organization node and page positions, and it must work on an unchanged historical schema file without a replan.
- R3. The scratch proof did not test an external value that shares the old origin. That stays a required test.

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

Charting proofs, 2026-11-11 (slot B ran them for the door). All free and local: user `ivan`, no credential, no model, network, deploy or git-write call, temp folders deleted.

- P6 today's build keeps the old schema host. This is B's render probe described above under Q2 (slots/address-B.md): a temp copy of the homepage-chain fixture, renderer 1.16.0, HEAD `d41fd0ce3f`, `site-dist.ts` `renderSiteDist` called directly with the old and the new site URL supplied as arguments. Result: new canonical, og:url, robots and sitemap address, old host in the structured data. Limits: `run-sites.ts`, `siteUrlFor`, a shared lookup and a frozen bundle were not exercised (corrected 2026-11-11 after slot B's leaf review F6, the earlier text said the ledger address was changed and a build ran). One site type, no body links, an external value sharing the old origin was not tested.
- P7 the existing renderer release and adoption steps, read in source and docs at HEAD `cd21483bd5`, not run (full text in slots/proof-records-B.md, O6). Result: `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` freezes the source `RENDERER_VERSION` (1.16.0 today) into `renderers/<version>/` and refuses an existing version with `RENDERER_VERSION_FROZEN`. Adoption is the intent file `00-network/renderer-upgrade.json` (`{"to_version", "site_ids"}`) passed as `run-sites.ts --network <id> --upgrade <file>`. `resolveRendererVersion` keeps a site's recorded version unless the file lists it. Docs: runbook.md `## Rework`, dev-render-satellite `subroutines/phases/run.md` `## Procedure`, its SKILL.md `## Input`. One existing writer of that intent file already exists: `design-satellite-homepage/scripts/design-prep.ts` lists sites whose recorded renderer is below the current one. Limits: read-only. No freeze, recording, intent or adoption was run.

## Taken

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
