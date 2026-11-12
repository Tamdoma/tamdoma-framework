# A notes, fork address (blind, written before reading B)

Evidence tier is better-than-training (inspected code at d41fd0ce3f, 2026-11-11) unless marked. "Explore" marks a line read by a fact-gathering subagent and not re-read by A.

## Facts

- Three lookups exist for one value. The planner uses `effectiveSiteDomain`: config, with per-site overrides (`network-plan.ts:191-203`, A read). The renderer uses `siteUrlFor`: ledger first, then config without overrides (`render-sites.ts:162-180`, A read). Purchase reads the ledger (`purchase-approval.ts:77-84`, Explore).
- `write-site-domain` changes only the ledger (`satellite-ledger.ts:383-392`, Explore).
- The planner bakes the config host into the schema file: `siteBaseUrl: 'https://' + site.domain_name` (`network-plan.ts:1084`, A read), written as `site.base_url` (`schema-mapper.ts:344`, Explore).
- The schema file is the only plan or written file that holds the site's own host. 72 hits in one fixture schema file, none in persona, sitemap, link plan, dilutors, slot plan, bodies, pages or briefs (Explore, grep on a fixture).
- Everything else in the built site already takes the host at build time from `siteUrlFor`: canonical link, og:url, og:image, sitemap loc, robots line (`site-package-render.ts:387-395, 856, 866`, Explore).
- `fillSchemaPayload` uses the build-time host only for URLs it creates itself. It does not touch URLs already in the payload (`site-dist.ts:400-445`, A read).
- No check compares the built page's host with the site's address before review (Explore, grep only, low confidence).
- On an update run the planner already refuses when the config address differs from the ledger name, `PLAN_UPDATE_INPUT_REFUSED` (`network-plan.ts:833-875`, Explore). A first-build plan does not run that check.
- Report #592's reproduction is "change the address in the ledger, then rebuild". No replan is in it.

## Q2. How a changed address reaches the built page

Pick: 2b.

Reason: the schema payload is the one place in the built site that still takes its host from a file. Every other place takes it at build time. Making the schema follow the same rule removes the class: a built page cannot carry a host other than the site's current address, whatever the operator did or skipped before the build. It needs no new check and no replan.

How: the schema file records its own baked base (`site.base_url`). At build the renderer swaps exactly that prefix for the current address in the payload. When the two are equal nothing changes, so a deployed site whose file matches its ledger keeps byte-identical output.

Cost: one change in the schema fill step. A deployed site whose baked host already differs from its ledger address would get corrected output on its next rebuild. That is the fix reaching it, but it is a change to a live site's output, so the round names it.

Rejected:
- 2a through the plan: #592's own steps skip the replan. To stop a stale build, 2a needs a new blocking check, and a blocking check is the operator's call. It guards the fragile part and leaves it in place.
- 2c paths only: the cleanest shape, but live networks keep frozen files with full URLs. The renderer would have to read both shapes for good. That is the old-shape branch problem this session is trying to shrink.

Pitfalls and what removes each:
- The swap touches a client or provider URL: it replaces only the exact recorded base prefix, never a host pattern. Proof: a fixture with a changed address builds with zero old-host hits and unchanged client and provider URLs.
- The fix does not reach a planned site pinned to an older renderer version. The 45 frozen renderer folders are off route and versions are not re-pinned automatically. The leaf design must place the swap where every in-flight site gets it, or name the existing upgrade pin as the step. Not settled here, flagged for the design.
- Live output changes unnoticed: the proof includes a deployed-shaped fixture where the hosts are equal and the built output is byte-identical.

## Q1. Which source decides the address at plan time

Pick: 1a.

Reason: three lookups with three rules are the cause of the class. Init writes the address into the ledger row and the operator changes it there, so in practice the ledger is the current address and the config is the first choice. One shared lookup, ledger first, config with overrides as the fallback, used by planner, preview and renderer, gives one answer everywhere. The replan-contract binding already asks the preview and the run to share the effective domain.

With 2b alone the built page is right, but a replanned schema file would still show the config host, an address the site will never use. A site repaired by hand (#592's workaround) would be reverted to the stale host by its next replan.

Cost: the planner's address input changes for a first-build plan. A replan after an address change rewrites the schema file, and the preview shows it. No config byte changes, no hash changes.

Rejected:
- 1b config alone: before any cycle a config edit halts `CONFIG_HASH_MISMATCH` (`network-plan.ts:561-568`), and the earlier lock keeps config bytes and hashes fixed. #518's correction said the same.
- 1c leave the planner: keeps three lookups and a plan file that disagrees with the built page.

Pitfalls:
- An update run on a deployed site changes its staged schema: the existing refusal already stops an update run whose config address differs from the ledger name, so for deployed sites the two are equal and the staged file is unchanged. The proof shows it.
- The renderer's fallback ignores per-site overrides today. One lookup removes that difference.

## Questions the fork does not ask

- Does a bought domain change anything? No: purchase already reads the ledger, and neither option writes it.
- Where the renderer change sits relative to frozen renderer versions (see pitfall). A design question for the leaf, and a possible operator question if it needs a version re-pin.
