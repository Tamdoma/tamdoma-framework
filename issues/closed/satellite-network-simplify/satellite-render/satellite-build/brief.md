# Brief: satellite-build

## What
(F) One leaf owns the whole build hub: the renderer, the build record, the shared tree hash, the final-byte audit over HTTP, and every reader that chooses between the renderer and legacy contracts.

A new skill, `dev-render-satellite`, turns each site's spec files into a static multi-page HTML site at `07-build/dist`. One fork runs one script over every site. Per site it:
- writes tokens with design-tokens' generator,
- builds image assets from the plan's slot plan,
- renders pages from the page contract with their JSON-LD,
- hashes the dist and writes a versioned build record, `07-build/build-record.json`.

Then it runs the real per-site audit and the network comparison, and it refuses completion when either fails.

Each site gets:
- seeded structural variants for header/nav, hero, hierarchy, columns and footer, recorded in one assignment file
- literal carrier classes
- (F) colour only through the checked token variables (Q34)
- a per-persona 404
- no generator or Astro markers, and no JavaScript bundle

Audit and deploy preflight read the anonymizer summary or the build record according to the ledger's schema version, and both bind to the recorded dist hash. The audit reads each dist over a local final-byte HTTP server (#49).

## Why
The Astro build, followed by a separate anonymizer that scrubs what the build introduced, causes these bugs:
- **#42.1, #42.3, #42.3b:** unmet build/anonymizer/audit contracts, the hard-coded `_astro` asset directory, and a silent re-salt rewrite.
- **#44 residual:** a ClientRouter vendor bundle that is identical on every site.
- **#60A:** the anonymizer hashes the carrier classes that the contrast check needs.
- **#65:** writer output that the build cannot consume.
- **#63:** every site built from one generic template.

The renderer removes this class of bugs (Q2). The evidence chain is anonymizer-shaped and must change with it:
- Two tree hashes exist. The audit's `hashTree` hashes absolute paths and file text (test-audit-satellite-network audit-io.ts:57-61). Deploy's `treeHash` hashes relative paths and bytes, and lives inside dev-anonymize-dom (imported at dev-cf-pages-deploy preflight/index.ts:4).
- The audit requires and hashes `anonymizer-summary.json` and `chosen-ds.json` (audit-core.ts:488, :560-574) and takes design identity from `chosen-ds.json` (:647-652).
- Deploy reads the baseline from the `per-site-dom-anonymize` ledger phase (preflight/index.ts:41-55, ledger.ts:11-14).
- The audit passes `file://` URLs to Lighthouse, which rejects them (audit-core.ts:1041), and to contrast evidence (:818). That is #49.

Two point fixes land here too:
- **Large text:** `isLargeText` uses 18px and 14px bold (contrast-core.ts:217-218). WCAG large text is 18pt and 14pt bold, which is 24px and about 18.67px.
- **#59:** the exact-key token parse halts on `surface.tint`, which legacy medical_aesthetics design systems ship as the home hero background.

## Done-criteria
1. `.claude/skills/_shared/libraries/tree-hash.ts` owns `treeHash`. The deploy preflight, the audit payload `dist_tree_hash` and dev-anonymize-dom import it. dev-anonymize-dom/libraries/tree-hash.ts and audit-io.ts `hashTree` no longer define a hash. The same dist copied to two absolute paths gives the same hash.
2. `build-record.ts` exports the block in design.md. `parseBuildRecord` rejects a missing field and an unknown schema version with a typed halt naming the field. (F) Every reader takes the contract from `ledgerBuildContract(ledger)` (0.3.0 legacy, 0.4.0 renderer). No ledger or record field repeats it.
3. For each fixture site, the renderer writes one HTML file per planned route, including depth-2 routes at nested paths, plus `404.html`. It uses no Astro, no client router and no JavaScript bundle. Each page maps to its route by front matter `url_path` (fixture-network design.md, "Page and manifest contract"). A page with raw HTML other than the footer client-link block halts. The renderer injects no link.
4. (F) Markdown is rendered by `markdown-it` with `html: false`, recorded in package.json. The footer client-link block is taken off the body before parsing and emitted as renderer markup.
5. Structural variants come from `07-build/variant-assignment.json` (design.md). The renderer writes a seeded assignment when the file is absent and reads it otherwise. The fixture writes its own with `source: 'fixture'`. An unknown slot or module id halts with a typed error. The renderer has no production flag that turns variance off.
6. Text sits on literal `bg-surface-*` and `text-role-*` classes from semantic-carrier-contract.ts. Text over an image or gradient sits inside an opaque carrier. The renderer emits no text opacity and no ancestor opacity. The fixture passes check-rendered-contrast with zero unresolved records (contrast-core.ts:225-242).
7. (F) Q34: a static test in `framework:verify:core` reads every emitted `.css` file, `<style>` block and `style` attribute, including `:hover`, `:focus`, `:focus-visible` and `@media` rules and CSS from templates. Every colour declaration's value is `var(--x)` where `--x` is a variable generated from `tokens.yaml`. (B) This covers shorthands (`border`, `outline`, `background`, `box-shadow`) and SVG presentation attributes, and colour-bearing syntax the checker does not recognise fails. `inherit`, `currentColor` and `transparent` pass only where the mapping and the opaque-carrier contract name the resulting pair. Literal colours and token variable declarations appear only in the generated variable block, and the literals equal the `tokens.yaml` values. Every hover, focus and responsive colour rule maps to one entry of `SATELLITE_COLOUR_PAIRS` (design-tokens design.md, "Token API and pair table"). Negative fixtures: a hex hover colour in a template, a `@media` override with `rgb()`, and a focus rule using a variable outside the table each fail and name file, selector and property. (B) So do a hover `border: 1px solid red`, a `@media` rule redefining a token variable, and a template SVG `fill` attribute with a literal colour.
8. Each site's 404 uses that site's persona, tokens and variant chrome. The 404 pages of any two fixture sites are not byte-identical.
9. Every emitted page passes `checkGeneratorMetadata` (audit-core.ts:737-739). A negative fixture that injects `data-astro-cid` into one page fails it.
10. The production sequence per site is the one in design.md. Tests: a page whose `schema_payload_path` file is missing halts naming the page, an image manifest older than the slot plan is rebuilt, every asset a page references exists in the dist, and a fresh site whose `05-design-system/` holds only `tokens.yaml` builds and passes the audit.
11. The build writes the record with `writeBuildRecord`, filling every `BuildInputHashes` key from `currentBuildInputHashes`. (B) It appends a per-site `site-render` ledger entry through `updateNetworkLedger` (plan-script design.md, "Ledger header and update primitive"), with `output_hash` equal to the record's `dist_tree_hash`. This is the render receipt, not phase completion.
12. (F) Every run renders `affectedSites`, which is every site on a network with no update cycle. A halt on site k appends a `failed` entry naming the site, exits non-zero and reports no completion. Two runs on the same inputs give the same dist tree hash, and records equal except `built_at`.
13. (both) Renderer pin (Q16). A rebuild of a site whose recorded `renderer_version` differs from the running renderer renders with its recorded version from `renderers/<version>/`, and a recorded version absent from the tree halts `RENDERER_VERSION_UNAVAILABLE`. An operator-approved upgrade is the only way to change the version. An upgrade writes a ledger `renderer_upgrade` operator intent naming the sites and both versions, then rebuilds, and the sites need audit, review and the human gate again. Tests cover the pinned render, the missing-version halt and the recorded upgrade.
14. (D2, Q43) Per-version expectations. `test/fixtures/renderer-expectations/<version>.json` records, per fixture site, the dist tree hash and the tokens and image-manifest hashes. It is written once when the version is frozen and never re-recorded. Tests:
    - Each shipped version reproduces its expectations on every Bun in its `runtimes.json`, and the test runs on the running Bun.
    - `closure.json` matches the directory bytes.
    - A static check fails when a `render.js` imports anything but `node:` builtins.
    - The source tree's output on the fixture differs from `renderers/<RENDERER_VERSION>/` output without a version bump, and the test fails.
    - The old-pin test works in a temp copy of the skill tree. It first extends one fixture site pinned to the previous version with one appended page and a new image slot, renders it, and records that dist hash as a separate baseline. It then changes the current token generator, the current image bootstrap, a current template and the markdown-it version, and renders the same extended inputs again. The bytes equal the separate baseline. The unchanged fixture sites still equal the version's original expectations.
    - A site pinned to the previous version whose assignment uses a module removed from the current `modules.json` parses, renders and passes repair validation.
    - A site pinned to a missing version halts `RENDERER_VERSION_UNAVAILABLE`, and a Bun absent from `runtimes.json` halts `RENDERER_RUNTIME_UNTESTED`.
15. After every affected site renders, the run calls the real per-site audit for each affected site and the network comparison over every site's dist, which writes `09-network/network-deploy-readiness.json`. (B) The `network-build` workflow phase completes only after every audit and the comparison pass. Any failure appends a `failed` `network-build` entry, exits non-zero and leaves the phase pending. A test with one injected failing site shows the site's `site-render` receipt is written and no completed `network-build` entry is.
16. (B) `.claude/skills/_shared/libraries/static-http.mjs` (design.md) serves a dist directory on 127.0.0.1 with the file's exact bytes. It resolves a directory URL to its `index.html`, answers a missing route with the site's `404.html` and status 404, and refuses paths outside the root. review-variants.mjs uses it with its probe transform. Tests: response bytes equal the dist file, a depth-2 directory URL resolves, a missing route returns the 404 page, and `../` is refused.
17. The audit reads every page, Lighthouse and contrast evidence over that server. No `file://` URL is left in audit-core.ts. (F) `test:audit-satellite-network` uses recorded Lighthouse output, and `test:audit-satellite-network:integration` (package.json:57) runs real Lighthouse on a fixture site and returns a report.
18. Renderer-contract audit: required inputs drop `chosen-ds.json` and `anonymizer-summary.json`, the payload records `build_record_hash` under a renderer payload schema version, `design_system_slug` is `tokens-` plus the first 12 hex characters of `input_hashes.tokens`, tokens are parsed by `parseContrastTokens` and checked by `checkSatellitePairs`, and (both) each JSON-LD `_identity_binding_hash` is re-derived with `identityBindingHash` (plan-script design.md, "Identity binding hash"). Legacy payloads, required inputs and parsing are unchanged except #59, and legacy hashes are never re-derived.
19. Renderer-contract deploy preflight reads the build record. It halts `STALE_BUILD_DETECTED` when the current dist hash differs from the record, or when `staleBuildInputs` is not empty, naming each changed input including `site_url`. It halts `MISSING_RECORDED_HASH` when the ledger has no completed `site-render` output hash for the site (B). The legacy branch keeps its checks and messages.
20. `isLargeText` uses 24px for normal text and 18.67px at weight 700 or more. Boundary tests: 23.99px at 400 needs 4.5:1 and 24px at 400 needs 3:1, 18.66px at 700 needs 4.5:1 and 18.67px at 700 needs 3:1, 20px at 699 needs 4.5:1, and `evaluateTextStyleEvidence` reports 18px normal text at 3.5:1 as a finding.
21. #59: `parseLegacyContrastTokens` accepts extra `surface` keys, and `surface_foreground` and the text roles stay exact. `parseContrastTokens` still halts on an extra key. One fixture reproduces the reported tokens (`surface.tint` `#F8EEE1`, hero background `var(--surface-tint)`) with real hero text through the legacy build path. It passes parsing, carrier admission (`validateStaticSemanticCarrier`, contrast-core.ts:348) and `evaluateTextStyleEvidence`. The legacy carrier repair uses only the surface classes base, card and elevated. If admission can pass only through a semantic carrier contract change, the leaf stops and reports this criterion unmet.
22. Negative tests, one per case: a renderer-contract site carrying an `already_anonymized` summary and no build record is refused by audit and deploy, a legacy site with a build record and no summary is refused, a dist byte changed after audit is refused by deploy, a tampered record hash is refused, and a change to tokens, variant assignment, page schema, content, one image byte or the ledger domain after the build is refused by deploy with the input named.
23. The existing `anonymize-deploy-contract.test.ts`, deploy-core tests and `test:token-contrast` fixtures pass unchanged. An end-to-end run on one renderer-contract and one legacy-contract fixture site calls the real record writer, audit and deploy preflight. Both pass, and the criterion 22 mutations fail.
24. (D1) Affected-site render. Fixture: a built two-site network with an open cycle for site-1. The run writes site-1's dist, build record and one `site-render` receipt. site-2's tree hash and ledger entry are unchanged, and the network comparison still reads site-2. A network with no cycle renders and audits every site.
25. `bun run test:satellite-fixture-network`, `bun run test:audit-satellite-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
None. No Cloudflare, network or model call. Deploy is exercised through preflight only.
