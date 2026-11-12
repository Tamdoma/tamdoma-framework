# Merged notes, fork address

Sources: slots/address-A.md, slots/address-B.md. Tags name the slot that wrote the line. A and B picked 1a and 2b independently.

## Q1. Which source decides the address at plan time

Recommended: 1a (A,B).

Agreed:
- Three lookups exist for one value: the planner reads config with overrides, the renderer reads the ledger first and then config without overrides, purchase reads the ledger (A,B).
- `write-site-domain` changes only the ledger. With no cycle history a plan run after it passes and writes the old config host into the schema file (A,B). B's earlier free probe measured that result (B).
- The shared lookup is ledger first, then `effectiveSiteDomain`, which already applies per-site overrides. Copying the renderer's fallback would drop the override rule (A,B).
- Rejected: 1b config alone, because a config edit before any cycle halts `CONFIG_HASH_MISMATCH` and the earlier lock keeps config bytes and hashes (A,B). 1c leave the planner, because the plan and the preview would keep showing an address the site will never use (A,B).

Added by B:
- A missing ledger domain is the permitted fallback case. A populated but invalid ledger name stays an error and never falls back to the config name (B).
- The existing refusal on update runs (`PLAN_UPDATE_INPUT_REFUSED` when the config address differs from the ledger name) stays as it is. It must not be rewritten to compare the ledger with itself. Changing a live blocking guard would need the operator (B).
- The lookup lives next to the existing domain helper. No new general address layer (B).

Added by A:
- A site repaired by hand (#592's workaround) would be put back on the stale host by its next replan under 1c (A).

Cost: one small shared lookup replacing two copies. Config bytes, config hash and seeds do not change (A,B).

Pitfalls and what removes each:
- The shared lookup drops overrides or normalizes differently: the proof covers base config, override and ledger precedence plus a matching-address control (B).
- The preview shows one host and the run uses another: both use the lookup inside the shared proposed-state calculation already bound by the replan contract (A,B).
- An address change redraws identity: the proof shows config bytes, hash and persona seeds unchanged (B).

## Q2. How a changed address reaches the built page

Recommended: 2b (A,B).

Agreed:
- Canonical link, og:url, og:image, sitemap.xml and robots.txt already take the host at build time. The stored schema graph is the one generated place that does not, so one built page can mix old and new hosts (A,B).
- Of the plan files only the schema file holds the site's own host (A,B). Measured on the copied fixture: 72 and 89 hits in the two sites' schema files, none in any other per-site file (B).
- No check before review compares site-owned URLs with the site's address. Build freshness catches a build made before the address change, not a rebuild that kept old schema URLs (B). A found none by grep (A).
- Rejected: 2a through the plan, because #592's own steps have no replan and stopping a stale build would need a new blocking check (A). It can also repeat unrelated paid work for an address-only change (B). 2c paths only, because frozen files of live networks keep full URLs, so the reader would need both shapes and old pinned renderers would not expand paths (A,B).

Measured (B, free local probe on a temp copy of the fixture, renderer 1.16.0, no model, network or deploy call, temp deleted):
- Today, with a new address and an unchanged schema file, the built home page has the new canonical, og:url, robots and sitemap address and still the old schema host.
- A scratch swap of URL fields under one known old origin gave zero byte differences across 19 built files when the origin matched, and no old host in the home page when it differed. External URLs were unchanged.
- Limits: the scratch swap was given the old origin, covered one site type and no body links.

The ownership rule:
- A proposed swapping the exact recorded base (`site.base_url` in the schema file) (A).
- B asks for more care: bind only the positions the templates generate from the site's base (the site's own publisher or organization node, page URLs and ids, and references to them, across all 27 templates), keep ids and references together so the graph stays connected, and never re-serialize a URL that needs no change (B).
- Merged: only site-owned positions are bound, never a host pattern, and an unchanged address leaves every byte as it was. The leaf design picks the mechanism.

Where A and B differ: absolute links to the site itself inside written page bodies.
- B: the renderer keeps such a link as written, 2b's wording says "every site-owned URL", so the leaf must cover parsed body links too, and must say where the old origin comes from after several address changes (B).
- A: no fixture body holds one, #592 reports structured data only, and body handling needs new parsing plus an origin history that does not exist. A would narrow 2b's promise to the URLs the framework generates (the schema graph) and let the proof search the whole built site for the old host, so a leftover is seen and not hidden (A).

Renderer versions (B, A flagged): the fix ships as a new renderer release through the existing freeze and pin steps. A site pinned to an older renderer does not get it by rebuilding. The close proof names the minimum fixed renderer and uses the existing adoption pin. No automatic re-pin and no edit to old frozen bundles.

Cost of 2b: one build-time binding for site-owned schema URLs, its free proofs and a new renderer release. A deployed site whose stored host already differs from its ledger address gets corrected output on its next rebuild at the new renderer (A).

Pitfalls and what removes each:
- A client, provider or citation URL is redirected: only site-owned positions are bound, and the proof includes external values that look like the old host (B).
- `url` changes while `@id` references keep the old host: owned ids and references are bound together, and the proof checks the built graph is connected (B).
- A live site's output changes for no reason: the no-op keeps exact bytes, proven by byte-equal built output on the same renderer (A,B).
- The fix ships but a customer network stays on an old pin: the close proof names the fixed renderer and the adoption step (B).

No new blocking check is proposed by either slot. If a leaf later wants an own-host audit that blocks, it goes to the operator (A,B).

## Questions the fork does not ask

- Which stored source names the old origin after several address changes (B). Under A's narrowing the schema file's own recorded base answers it for the schema graph, since a replan under 1a refreshes that base.
- Which renderer pin the #592 close proof uses (B).
