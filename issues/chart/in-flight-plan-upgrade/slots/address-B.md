# Address fork: blind notes B

2026-11-11. HEAD d41fd0ce3f.
Read Question/Carries and the taken replan contract.
No Findings, other slot notes or merged files read.

## Picks

D1. Q1: 1a. One current-address lookup for planner and renderer.
Ledger first, then the effective config domain, including its existing override.
Keep config bytes and the draw seed unchanged.

D2. Q2: 2b, with semantic ownership explicit in the leaf contract.
Bind renderer-owned site URLs to the resolved address when building.
An address-only change should not require new research, new prose and a full
replan merely to repair schema URLs the framework itself generated.

2b must not mean replacing every occurrence of the old hostname.
Client identity, provider websites, citations, quoted text and external links
retain their own authority. URL ownership is more specific than hostname match.
The leaf must prove its treatment of authored absolute internal links too.
The local probe below proves the schema split and a limited no-op projection,
not that a complete ownership implementation already exists.

## Q1. Which source decides the address

### Pick, reason and cost

Pick 1a.
The current operator surface changes ledger.domain through write-site-domain.
Rendering, approval and purchase already treat that as the current choice.
Keeping the planner on a separate config address is the split causing #592.

Use ledger.domain.name when the ledger has a domain.
Otherwise use effectiveSiteDomain(config, siteId), which already implements
per_site_overrides[].overrides.domain before the base site domain.
The renderer's current siteUrlFor fallback reads the base config site directly,
so copying that fallback literally would miss the existing override rule.

Cost: a small shared lookup and replacing the planner/renderer's duplicate
selection. The planner's output and free preview must use the same result.
No new control file, version marker, domain edit or purchase call is needed.

### What the planner does today

F1. No update cycles: a ledger-only address change can pass runPlan.
The config hash still matches, so CONFIG_HASH_MISMATCH does not fire.
effectiveSite still takes its domain from config via effectiveSiteDomain.
renderSiteSchema then writes the old host into schema.json.
The preceding scope probe measured this successful-but-stale result.

F2. Any update-cycle history: planSites runs its update input refusal.
If the configured preferred name and ledger domain differ after canonical
hostname comparison, it halts PLAN_UPDATE_INPUT_REFUSED with a domain detail.
That branch applies to baseline-none history too, not just deployed sites.

F3. Editing the config address instead of the ledger before cycle history
changes the canonical config hash and halts CONFIG_HASH_MISMATCH.
The carried config/seed decision rules out rehashing as the normal remedy.

F4. A deployed snapshot adds PLAN_DRIFT protection over its recorded page
entries. This chart's new replan route excludes the whole deployed network
before writes. Sharing the address lookup is not authority to weaken that
existing live-plan protection.

Sources: arch-plan-satellite-network/scripts/network-plan.ts::runPlan,
effectiveSite, planSites update-input refusal and checkDrift;
dev-cf-domain-purchase/libraries/domain-purchase-core.ts::effectiveSiteDomain.

### What 1a adds, and what already catches failures

J1. Add one shared selection function or use the existing domain helper as
the owner of that selection. Replace duplicate selection, not add a second
domain validator. Existing config/ledger schemas and the current missing
site/name errors already cover invalid structural input.

A missing ledger domain is the permitted config-fallback case in this option.
An invalid populated name should not silently become a different config name.
Keep the existing boundary failure, not success-shaped recovery.

J2. Leave writeSiteDomain, purchaseApprovalFor and checkPurchaseApproval as
the operator mutation/purchase authorities. Their existing checks already
refuse stale purchase names, modes and assigned accounts.
The shared lookup does not need another purchase-approval guard.

J3. Do not turn the live domain guard into a comparison of the ledger-resolved
address with that same ledger address. That would be a tautology.
The leaf should retain the current live maintenance refusal unchanged.
The chosen first-build route drops its early cycles and excludes live networks.
Changing a live blocking guard would need the operator, not an autopilot pick.

### Rejected options

O1b. Reject config-only address changes.
That conflicts with the existing ledger command, purchase authority and bound
config hash. It would require changing or bypassing the earlier config lock
to perform a normal planned-domain replacement.

O1c. Reject leaving the planner on config.
Even with a build-side fix, the plan and replan preview would keep describing
an old address while approval and the built page use the current one.
It preserves two answers to a question the framework already records centrally.

### Pitfalls and what removes each

R1. A shared helper accidentally drops config overrides or normalizes valid
addresses differently. Reuse effectiveSiteDomain for fallback and preserve
the renderer's established site URL construction. Prove base-config,
override and ledger precedence, plus a matching-address control.

R2. The preview shows config's host and execution uses ledger's host.
Use the same lookup in the shared proposed-state calculation already chosen
in the replan contract. No second preview freshness checker is needed here.

R3. A ledger change is mistaken for a config edit or seed change.
Prove config bytes/config_hash/persona seeds remain unchanged.
Changing an address must not redraw identity merely to fix URL ownership.

### Evidence, tier, source and date

E1. operator, 2026-11-11: scope and replan-contract Taken.
#592 is included, the preview uses the effective address, replan never buys
or changes a domain, config and seed stay, live recorded plans are not rewritten.

E2. operator, named intake #592, read 2026-11-11:
three ledger address changes followed by rebuild retained old JSON-LD hosts.
The customer observations remain unverified here.
The mechanism was independently reproduced in the prior free scope probe.

E3. better-than-training, source inspected 2026-11-11:
network-plan.ts functions named in F1–F4;
render-sites.ts::siteUrlFor;
domain-purchase-core.ts::effectiveSiteDomain;
satellite-ledger.ts::writeSiteDomain;
purchase-approval.ts::purchaseApprovalFor/checkPurchaseApproval.

### Questions the fork does not ask

Q1a. Which existing module owns this shared lookup so planner, renderer and
preview do not copy its precedence again? A small extension near the existing
domain helper is preferable to another general address abstraction.

Q1b. Does the leaf explicitly preserve the existing live update-domain
refusal, rather than accidentally making it always pass?

## Q2. How the address reaches the built page

### Pick, reason and cost

Pick 2b.
Canonical URLs, Open Graph, sitemap and robots already bind from siteUrl at
build. Apply that same authority to the framework's stored site-owned schema
URLs and to supported absolute internal body links at emission.

The source schema/body files stay recorded input. Do not edit them to render.
This makes a rebuild with the current address coherent without forcing a
plan/content regeneration cycle for an address-only operator action.

Cost: an ownership-aware render projection, its free proofs and a new frozen
renderer release under the existing renderer release contract.
No plan converter, new plan shape or new blocking host audit is necessary.
Pinned old renderers keep their behavior until the existing adoption path
selects the new renderer. A rebuild at an old pin alone will not gain this fix.
Do not silently rewrite old frozen bundles or claim the source change reaches
every pinned network automatically.

### Where a site's host reaches output today

Paths below are under `.claude/skills/` unless stated otherwise.

| Finding | Output surface | Source of address today |
| --- | --- | --- |
| H1 | JSON-LD entity/page URLs and @id references | Baked by schema-mapper.ts::pageTokens from site.base_url and page.path, then stored in 02-schema/schema.json. site-dist.ts::fillSchemaPayload generally retains those literal values. |
| H2 | JSON-LD child ListItem URLs and review-list provider-page URLs | fillSchemaPayload constructs these from the current build siteUrl and sitemap paths. A single graph can therefore mix old and new hosts. |
| H3 | Canonical link | site-package-render.ts::packageHead calls canonicalUrl(siteUrl, source.urlPath). Current build lookup. The generated 404 has no canonical link. |
| H4 | og:url | packageHead uses current build siteUrl plus route. |
| H5 | og:image, when a hero exists | packageHead prefixes the rendered hero asset path with current build siteUrl. The pooled renderer uses its OG-card asset path instead. |
| H6 | sitemap.xml | renderSitePackage concatenates current siteUrl with sitemap page paths. Noindex pages are excluded. |
| H7 | robots.txt Sitemap directive | renderSitePackage writes current siteUrl + /sitemap.xml. |
| H8 | Body absolute href/src targets | collectSources takes authored body markdown. render-page.ts::createMarkdown/markdownBodyToHtml preserves the URL targets while adding carrier classes. No address lookup rebases them today. |
| H9 | Internal navigation, breadcrumbs, contact-form route, package items | These use sitemap/contact paths and are relative. They do not need an independently stored host. packageNav/packageItemsHtml/renderPackagePage and homepage route bindings supply them. |
| H10 | Saved package templates/CSS/assets | The current package validator rejects http(s), protocol-relative and javascript references in the enumerated HTML attributes and CSS external references. The template is not an intended place for an absolute site address. Relative paths and renderer bindings are the supported form. site-design.ts::isExternalReference and external-reference validation. |

The representative frozen pooled renderer 1.11.3 has the same runtime
canonical/og:url/og:image/sitemap/robots pattern, while serializing stored
schema graphs. I inspected those relevant bundle functions, not all 45 frozen
bundles independently. Their pinned historical behavior remains supported.

Client identity URLs and provider/citation links are separate from H1–H10.
Schema templates deliberately use client.primary_site and provider.website
for those values. A site's changed address must not redirect them.

### Which recorded files contain the address

F5. Control data:
satellite-network-config.json contains the original/effective config domain.
ledger.json contains the current chosen domain and later live/deploy facts.
Approval/purchase/deploy records can hold that name and its absolute URL.
The build record carries site_url. Captures/review records can also refer to
the address through the built artifacts they bind.
They are evidence, not alternate address authorities to rewrite wholesale.

F6. Of the seven current plan outputs, schema.json is the producer's explicit
site-host-bearing document. Its graph stores full absolute URL/@id strings.
Sitemap routes, image slot paths and content child references are paths.
Persona, persona-log, link-plan and dilutors do not have a generated
site-base-address field. Client/dilutor URLs in the latter two are external
planning data, even when their text resembles an address.

F7. Written body markdown can contain authored absolute URLs, and the rendered
HTML retains them. The site address can then persist in bodies, assembled
pages, evidence or choice/repair inputs bound to those bodies.
There is no producer-wide “rewrite all hostname text” permission.
Plain prose mentioning an address is not automatically a site-owned URL.

Measured inventory of the copied two-site homepage-chain seed:
site-1's own host occurred 72 times in its schema.json,
site-2's occurred 89 times in its schema.json.
No other readable per-site seed file contained those respective host strings.
This is a fixture observation, not proof that customer bodies never contain
absolute self-links. The markdown renderer probe confirmed such targets are
preserved when supplied.

### Do existing checks catch #592 before review?

F8. No complete own-host mismatch check was found in the relevant audit path.
checkSchemaValidity checks JSON parsing, markers, identity binding and local-QA
placement/attribution rules. Its client-host prohibition concerns client answer
attribution, not whether every site-owned graph URL matches the ledger domain.
identityBindingHash does not bind the site domain.

checkSitemapAndRobots checks required document/directive content, not equality
of its URLs with schema/canonical/ledger hosts.
checkReachability follows same-origin anchors relative to build-record.site_url.
It can incidentally flag unreachable pages, but an extra wrong-host link can
coexist with other correct relative navigation and does not prove a mismatch.

F9. These per-site audit checks run inside network-build after each render,
before review-prep and the model's rendered review.
Sources: render-sites.ts::renderSites calls runPerSite;
audit-core.ts::runPerSiteStrict, perSiteCheckIds, checkSchemaValidity,
identityBindingFor, assertIdentityBinding, checkSitemapAndRobots and
checkReachability; link-payload-core.ts::evaluateSiteReachability.

F10. Build freshness catches a different problem.
After a ledger address change without rebuilding, staleBuildInputs compares
record.site_url with the current address. Approval/deploy can refuse that stale
build. After rebuilding, record.site_url is current even while stored schema
URLs are old. The freshness check then does not catch this split.
Sources: build-record.ts::staleBuildInputs,
admin-satellite-approve/scripts/resolve-gate.ts::assertReviewedBuilds,
deploy preflight::assertRendererBuildFresh.

### 2b ownership boundary

F11. Every current schema template has an explicit site-owned publisher or
organization node. Its root URL and #publisher/#organization id are produced
from site.base_url. Page URL/id fields and references to those site nodes are
also generated from that token. Provider/client URL slots are separate tokens.
An inventory of all 27 current templates confirms those roles.
Sources: arch-discover-page-schema/templates/*.json and schema-mapper.ts::pageTokens.

Use that semantic provenance for the projection.
Do not choose the first URL in an arbitrary graph as the old site address.
A review-provider graph includes a provider website, and local-QA graphs
include client identity URLs. Matching a hostname alone is insufficient to
decide that those values are owned by the satellite.

F12. Absolute body links require separate, explicit handling at emission.
Use parsed URL-bearing markdown tokens and a known recorded site origin,
preserving route/query/fragment. Relative links need no change.
Do not edit body bytes, reserialize prose or replace hostname substrings.
Prove that unrelated external links and quoted/code text stay unchanged.
The recorded schema's site-owned origin is available even after the config
and ledger differ. A current ledger value alone cannot tell us the old origin.

A body pointing to an older address that appears nowhere in recorded
site-owned data is an ownership question the proposed lookup cannot answer.
Do not silently guess another origin or add a blanket rewrite.
The leaf must state the supported origin evidence and cover repeated address
changes after a plan refresh. I did not establish a complete alias history
in the current ledger, which overwrites its domain row on writeSiteDomain.

### Free render probe and no-op evidence

F13. Ran a direct source-render probe on a new temp copy of homepage-chain's
site-1 seed, committed site-1 package and recorded home-display sidecar.
No fresh init, paid writer, audit/liveness call, network request or deployment.
The copied package rendered through renderSiteDist at 1.16.0.

The current renderer, with a new siteUrl and unchanged schema, produced:

1. P1 new canonical and og:url: true.
2. P2 new robots and sitemap address: true.
3. P3 old schema host still in the home page: true.

F14. A scratch-only schema projection experiment used an explicitly supplied
known old origin. It returned the input unchanged when the origin matched.
For the changed-origin arm it replaced only URL-valued fields under that exact
origin, preserving suffixes. No implementation was added to the repository.

With matching old/effective address, rendering before and after that no-op
projection gave 19 dist files and zero byte differences.
With a changed address, projected schema rendered without the old host in the
home HTML. The fixture's external HTTP URL values were unchanged.
markdownBodyToHtml separately preserved an old-origin absolute body link.
Thus a schema-only projector would not be a complete implementation of 2b.

The successful Bun process exited 0. The root and script were deleted.

F15. This is limited feasibility evidence.
The prototype was given the old origin. It did not implement the complete
semantic ownership classification in F11/F12 and did not test all site types,
same-origin external identities, body projection or every frozen renderer.
It staged projected data only in the disposable copy to exercise the render.
Production 2b must project in memory and leave recorded files untouched.

The byte result concerns served dist with the same renderer and effective
address. It is not a claim that upgrading from a different frozen renderer
preserves every output byte or that build-record timestamps stay unchanged.
A leaf must prove the isolated new projection has no effect when the recorded
owned address already equals the selected one.

Do not parse/re-emit unchanged URLs just to normalize them.
URL serialization can add a slash to #organization ids or otherwise change
their bytes. Preserve the old representation when no address change is needed.

### What 2b adds, and what already catches failures

J4. Add one render-time ownership projection at the existing source/schema
binding boundary, including supported absolute internal body targets.
This produces coherent output. It is not a second checker that diagnoses
incoherent output after the framework already emitted it.

J5. Reuse the current runtime address for canonical/OG/crawl output.
Those paths already work. Add no duplicate generation or agreement check.

J6. Reuse existing schema, package, body and build freshness validation.
Add no new blocking host scanner. Correct owned fields by construction and
prove external values are preserved in free output tests.
If the leaf instead proposes a new blocking own-host audit, autopilot does not
authorize it. That change must go to the operator under the session rule.

J7. Publish a new renderer through the existing freeze/pin mechanism.
No historical renderer edits, plan version marker, recorded-plan migration
or new approval store. The earlier live-plan exclusion remains intact.

### Rejected options

O2a. Reject requiring replan for an address-only change.
The canonical/crawl side already uses current build state. Requiring a full
research/plan/content walk to update renderer-owned schema values keeps the
split authority operationally fragile and can repeat unrelated paid work.
Replan alone also leaves an absolute self-link in an unchanged written body
unless that page is deliberately regenerated. This option needs a broader
work contract than “schema plan refreshed, then build”.

O2c. Reject changing the stored shape to paths-only in this chart.
It is a reasonable new-writer format, but it does not repair the old absolute
records that #592 already has. Live recorded plans cannot be rewritten.
The current reader would need to support both full URLs and paths, while older
pinned readers still serialize the old full-URL contract.
Rewriting their plans to paths would change what those frozen bundles emit,
without making them perform the new host expansion.

Therefore 2c either leaves the reported old records unresolved, adds a
second supported input shape plus old-record handling, or violates the live
record lock. 2b keeps the current stored format and binds its owned output.

### Pitfalls and what removes each

R4. A broad replacement redirects client/provider/citation identities.
Bind only semantically site-owned URL positions. Test external identities,
including values that resemble or share an old host. Do not add a general
host-string cleanup pass.

R5. Only url changes, while @id references retain an old authority.
Treat owned identifiers and references as one graph binding, preserve fragments
and verify the emitted graph remains internally connected.

R6. An authored absolute internal link remains on the old address.
Cover parsed body URL tokens in the emission contract. The fixture reproduction
of schema alone is not acceptance for the option's “every site-owned URL”.

R7. A matching-address live output changes due to gratuitous normalization.
Keep the no-op representation exactly. Prove dist byte equality in the same
renderer, and retain existing frozen expectations. Do not claim version-upgrade
parity from this same-renderer proof.

R8. A source fix is shipped but the customer still uses an old renderer pin.
Name the minimum fixed renderer and use the existing adoption path in the
close proof. No automatic repin is implied by a shared domain lookup.

R9. A paths-only emitter strands old frozen inputs/readers.
Keep the current record shape here. A future format change needs a separately
scoped supported-cohort decision and cannot delete untouched live compatibility.

### Evidence, tier, source and date

E4. better-than-training, inspected 2026-11-11:
schema-mapper.ts::pageTokens/renderSiteSchema and all 27 schema templates;
site-dist.ts::loadSiteInputs/fillSchemaPayload/collectSources;
site-package-render.ts::packageHead/renderSitePackage;
render-page.ts::createMarkdown/markdownBodyToHtml/canonicalUrl;
site-design.ts external-reference validation;
representative frozen 1.11.3 head/crawl output code.

E5. better-than-training, inspected 2026-11-11:
the audit/freshness functions in F8–F10. No complete site-owned-host comparison
was found on those inspected pre-review paths. This is a bounded code audit,
not a claim to have examined every possible framework hook.

E6. better-than-training, measured 2026-11-11:
the temp render/projection experiment in F13–F15, exit 0, scratch deleted.
Its exact limits are stated above. No paid proof ran.

### Questions the fork does not ask

Q2a. Which stored semantic source identifies the old owned origin when there
have been several ledger address changes? Config alone is insufficient.

Q2b. Does 2b explicitly cover authored absolute internal links as well as
schema graph URLs? Its current wording does. Do not close the leaf on a
schema-only proof while leaving that promise unimplemented.

Q2c. Which renderer pin will the #592 close proof use? Existing pinned old
bundles do not adopt source changes merely because the network rebuilds.

Q2d. Is any new own-host blocking rule being proposed? My pick does not need
one. If one is added, it needs the operator, with the bad outcome it prevents
and a valid external-host variation it accepts.
