# Brief: renderer-address-binding

## What

The renderer takes a site's address from the shared lookup that leaf `site-address-lookup` delivers (`siteUrlFor` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` uses it). At build it writes that address into the framework-generated site-owned URLs of each page's structured data (`fillSchemaPayload` in `.claude/skills/dev-render-satellite/scripts/site-dist.ts`): the site's own publisher or organization node, the page URLs and ids, and the references to them, changed together.

The change ships as a new renderer release through the existing freeze step (`freeze-renderer.ts`).

Observable outcome: the steps of report #592 (plan, change the planned name in the ledger, build, no replan) give built pages whose structured data carries the new host.

This leaf is blocked by `site-address-lookup`. It consumes that leaf's lookup function.

Not covered, by decision: an absolute link to the site itself inside a written page body. No new blocking check is added.

## Why

Report Tamdoma/tamdoma-framework#592. On network `younger-you-sacramento-2026-11` the operator changed three planned addresses in the ledger and rebuilt. The canonical link, sitemap and robots file took the new host, because the renderer sets those at build. The structured data kept the old host, because the renderer keeps the URLs stored in the schema file. Review caught it before the sites went live.

## Done-criteria

1. The steps of #592 on a copy of a fixture network whose plan holds the old host: `write-site-domain` sets a new name, and the site is built with the new release through the renderer's own entry, without a replan. In every built page the site-owned positions of the structured data carry the new host, ids and the references to them agree, and the old host appears nowhere in the built site.
2. A second arm adds a client or provider URL to the structured data that shares the old origin. After the same steps that URL is unchanged, and it is the only place the old host remains.
3. With the recorded address equal to the current one, the build writes the stored structured data unchanged: no URL is rewritten and the built pages equal those of a build without the binding step.
4. On inputs where the old and the new lookup give the same address (a name recorded in the ledger), the new release builds the same bytes for every file of the site's dist folder as release 1.16.0.
5. A site with no ledger name and a config override builds with the override's name. A site whose ledger holds a recorded but invalid name stops the build with the lookup's error, and the config name is never used in its place.
6. The new release exists as a frozen version made by `freeze-renderer.ts`, with its recorded expectations. Every file of the earlier frozen versions keeps its bytes.
7. A site whose build record names an earlier renderer keeps building with that renderer and keeps its output. Once the site is listed in `00-network/renderer-upgrade.json` it builds with the new release and passes criterion 1. The implementation report names the minimum fixed renderer version and this adoption step, for the close text of #592.
