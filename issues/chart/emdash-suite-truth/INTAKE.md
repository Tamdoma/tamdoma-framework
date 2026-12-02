# Intake: emdash-suite-truth

## Scope

Destination framework (registered key `framework`). The EmDash conversion and launch test suites tell the truth on main: every red reported in #941-#946 is resolved against the current product contract, and crawl-compare stops reading per-build island noise (#947). Grouping is A's, at the signposts (forks/signposts.md).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#941 (mirrored seed issues/seeds/941-spine-test-ts-crawl-compare-headings.md)
- GitHub: Tamdoma/tamdoma-framework#942 (mirrored seed issues/seeds/942-emdash-acceptance-label-tests-fail-on.md)
- GitHub: Tamdoma/tamdoma-framework#943 (mirrored seed issues/seeds/943-block-mapping-drift-test-expects-a.md)
- GitHub: Tamdoma/tamdoma-framework#944 (mirrored seed issues/seeds/944-build-seed-drops-client-gallery-images.md)
- GitHub: Tamdoma/tamdoma-framework#945 (mirrored seed issues/seeds/945-acceptance-labels-croatian-fixture-test.md)
- GitHub: Tamdoma/tamdoma-framework#946 (mirrored seed issues/seeds/946-build-seed-markdown-and-metadata-refusal.md)
- GitHub: Tamdoma/tamdoma-framework#947 (mirrored seed issues/seeds/947-crawl-compare-never-passes-on-island.md)
- Operator: door t1xr message 2026-12-01 (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#941

# spine.test.ts crawl-compare headings mismatch on base: converted site drops headings and emits empty h2

Source: Tamdoma/tamdoma-framework#941
URL: https://github.com/Tamdoma/tamdoma-framework/issues/941

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`.claude/skills/dev-build-emdash/test/spine.test.ts` case "spine runs four stages with real and recorded modes and leaves the committed fixture identical" fails on current main: the conversion stage's crawl-compare step exits 1 with a COMPARE_MISMATCH on route "/" aspect "headings":

```
crawl-compare exited 1: COMPARE_MISMATCH: route "/" aspect "headings": heading order or text differs: ["h1:Home hero heading","h2:Intro heading","h2:Story heading","h2:FAQ heading","h3:What is this?","h2:","h2:"] != ["h1:Home hero heading","h2:Intro heading","h2:Story heading","h3:Table block","h3:List block","h2:Project one","h2:FAQ heading","h3:What is this?","h2:Contact us","h2:CTA headline"]
```

The converted site is missing "Table block", "List block", "Project one", "Contact us" and "CTA headline" headings and emits two empty h2 elements instead.

## Location

Test file `.claude/skills/dev-build-emdash/test/spine.test.ts` (case at line ~99), failing inside the conversion stage at `.claude/skills/dev-build-emdash/scripts/spine.ts` `runStep` for the crawl-compare step. The failure surfaces before any gate code runs, in the conversion pipeline itself.

## Reproduction

Reproduced three consecutive times on 2026-11-28, including once on the exact merge-base commit with no leaf changes:

- Command: `bun test --isolate --timeout=300000 ./.claude/skills/dev-build-emdash/test/spine.test.ts`
- On leaf head 1d53c72ec3 (branch gate-token-proof, compared against merge-base 141061cc2e): fail, `check spine-signature-verify: 1` at issues/open/emdash-launch-fleet/gate-token-proof/gate-token-proof/implementation/check-spine-signature-verify-1795889652557-3743360.log
- Retry on same head: fail identically, `check spine-retry: 1` at issues/open/emdash-launch-fleet/gate-token-proof/gate-token-proof/implementation/check-spine-retry-1795889697719-3751544.log
- On merge-base 141061cc2e itself (detached worktree, fresh install): fail identically, `check spine-base-probe: 1` at issues/open/emdash-launch-fleet/gate-token-proof/gate-token-proof/implementation/check-spine-base-probe-1795889743481-3770678.log

Filed from the implement pass of leaf gate-token-proof (group emdash-launch-fleet); the leaf changes are confined to access-gate token duration, probe verdicts, the prove record write and recovery CLI flags, with no plausible cause for a conversion-stage extraction mismatch, and the base reproduction confirms the leaf is not the cause.

## Expected behavior

The spine full run passes and the converted fixture site reproduces every heading of the seed content.

## Urgency

Red on the default branch: anyone running the spine suite locally hits this failure. Workaround: none known; the leaf verification path (akrogon verify) does not include spine.test.ts, so lifecycle passes are not blocked, but the suite cannot prove the spine end-to-end flow while this stands.

## Suspected cause

Not provided. The conversion pipeline appears to drop or empty several headings during extraction; whether this is an extraction regression, an environment/browser rendering difference or a fixture drift is unverified.

## Source: Tamdoma/tamdoma-framework#942

# EmDash acceptance-label tests fail on generated English and Croatian field labels

Source: Tamdoma/tamdoma-framework#942
URL: https://github.com/Tamdoma/tamdoma-framework/issues/942

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun run test:emdash-launch` exits 1 on two assertions in `acceptance-labels.test.ts`. The English fixture returns `Content` where the test expects `Body`. The Croatian fixture returns `Sadržaj` and `Blocks` where the test expects `Tekst` and `Blokovi`.

## Location

`.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts:70` and `:88`.

## Reproduction

Run `bun run test:emdash-launch` from the framework root. Both assertions failed on the initial run and retry for leaf `gate-token-proof`, head `1d53c72ec3e9094aff5fe77b354966dc0df15f4c` (146 passed, 2 failed), and in a fresh detached worktree at its compared base `141061cc2e0209c6e3736220cd2e8ef2651976f1` (144 passed, 2 failed).

Kept logs under `issues/open/emdash-launch-fleet/gate-token-proof/gate-token-proof/implementation/`:

- Head `check-review-b-emdash-launch-1795890424401-3900051.log`
- Retry `check-review-b-emdash-launch-retry-1795890613717-3939505.log`
- Base `check-review-b-emdash-launch-base-1795890853922-3986228.log`

## Expected behavior

The generated labels and the fixture expectations agree for the English and Croatian admin forms.

## Urgency

The full EmDash launch suite is red on the compared base. The configured cheap check and the narrow gate-token-proof tests passed.

## Suspected cause

Agent hypothesis. Both tests run the real `build-seed.ts` and compare `deriveExpectedLabels` against fixed arrays. `scripts/lib/label-expectations.ts` prefers the labels written in the seed. The kit label catalogs give `Content` and `Sadržaj` for `content`, and `scripts/lib/block-mapping.ts` uses `Blocks` when its label input has no `blocks` entry. The generated labels and the older expectations appear to have diverged. The intended product label wording and the history of the divergence remain unverified.

Related reports: #941 covers a conversion heading mismatch in the spine, a separate assertion. Searched this repository in all states for the filing account's issues since 2026-11-26 (limit 30), `acceptance labels` (limit 12), and `"acceptance-labels.test.ts"` (limit 12). No covering report found.

## Source: Tamdoma/tamdoma-framework#943

# block-mapping drift test expects a blocks repeater the kit body-prose row no longer carries: red on base, out of verify lanes

Source: Tamdoma/tamdoma-framework#943
URL: https://github.com/Tamdoma/tamdoma-framework/issues/943

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` fails one case on the base commit, with no involvement of any leaf diff:

```
(fail) real kit block map row maps without drift [0.15ms]
expect(received).toBe(expected)
Expected: "repeater"
Received: undefined
```

The test (`test/unit/block-mapping.test.ts`, `real kit block map row maps without drift`) looks up a field named `blocks` of type `repeater` inside the mapped kit `body-prose` block type. The kit row `.claude/skills/dev-build-astro/kit/emdash/block-map.json` `body-prose` carries fields `heading`, `content`, `intro`, `eyebrow` and a repeater named `items` — no `blocks` field exists, so the lookup yields `undefined`.

The test file and kit row are untouched between the compared commits, so the red is present on the base itself:

- Head `d71c1a0890` (leaf seed-fits-emdash): 15 pass, 1 fail, this case. Kept log: leaf `implementation/check-u3-lane-verify-1795894254705-1379809.log`.
- Merge-base `b7b3010176bd41f20016f0a6b0ce903de40842c4`: identical failure, 15 pass, 1 fail, same case. Kept log: leaf `implementation/check-m2-base-red-1795894284321-1384810.log`.
- Leaf branch head before its own product commits (`b7181d6351`, test-only): identical failure, independently observed by the unit worker in a control worktree.

Exact command and scope: `bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts`, the whole file. Leaf: `seed-fits-emdash` (framework, open/emdash-static-parity).

## Location

`.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` (`real kit block map row maps without drift`) vs `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (`body-prose` row).

## Reproduction

`bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` on either SHA above: 100% reproducible, 1 fail of 16.

## Suspected cause

History suggests the expectation was born green: the drift test first appears in `9c7c604b6d` (emdash-conversion U2), while the `items` name on the body-prose row traces to `ee86a638b5` (emdash-kit R-B: repeater schemas and adapters), with `f226dcbc1e` the latest touch of the kit file. So either the test was not updated when the kit row's repeater was renamed (test outdated), or the rename itself was an unintended regression of the drift contract the test guards (kit regressed). Not established which side is correct — nothing in this report verifies intent.

## Urgency

Low for day-to-day work: the file's lane status is unclear — `test:emdash-conversion` covers the directory but does not appear in the printed `framework:verify:*` lanes, so the red may have sat unobserved. The cost is a dead regression guard: if the kit row's contract is what the test encodes, real drift now goes undetected; if the test is outdated, it produces noise in every full-directory run. No known workaround needed; impact limited to test hygiene and the guard's value.

## Source: Tamdoma/tamdoma-framework#944

# build-seed drops client-gallery images from seeded entries: fixture images/media_path shape no longer matches the kit photos repeater, happy-path test red on base

Source: Tamdoma/tamdoma-framework#944
URL: https://github.com/Tamdoma/tamdoma-framework/issues/944

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t "happy path"` fails at line 167 on the base commit, with no involvement of any leaf diff:

```
167 |   expect(gallery.images[0].media_path).toBe("/images/gallery-1.jpg");
(fail) happy path builds setup and fill seeds [4528.85ms]
```

The chain: `.claude/skills/dev-build-astro/kit/emdash/block-map.json` `client-gallery` declares a `photos` repeater (`src`/`alt`/`width`/`height`/`candidates`), while the conversion fixture's `home.json` gallery section carries an `images` array (`media_path`/`media_path_alt`). Neither name maps onto the other, so the gallery block seeds as only `{ _key, _type }` — every gallery image is silently dropped from seeded content. The same `block-map.test.ts` `EXPECTED_MAP` fixture requires the `photos` shape, so the two suites currently encode contradictory contracts.

Head/base evidence, identical failure on both:

- Leaf head `d71c1a0890` (seed-fits-emdash): red at line 167, observed in the unit worker's run — kept log leaf `implementation/check-u2-happy-path-1795894190459-1367761.log`.
- Merge-base `b7b3010176bd41f20016f0a6b0ce903de40842c4`: identical failure — kept log leaf `implementation/check-hp-base-red-1795894511143-1447249.log`.

Exact command and scope: `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t "happy path"`. Leaf: `seed-fits-emdash` (framework, open/emdash-static-parity). The lane status of this file is unclear — `test:emdash-conversion` covers the directory but does not appear in the printed `framework:verify:*` lanes, so this red may have sat unobserved.

## Location

`.claude/skills/dev-build-emdash/test/build-seed.test.ts` (happy path, line 167), `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (`client-gallery` row), `.claude/skills/dev-build-emdash/test/fixture/src/data/pages/home.json` (gallery `images` shape).

## Reproduction

Run the command above on either SHA: 100% reproducible.

## Suspected cause

Not established. Two coherent readings: (1) the fixture and expectation are outdated — client data was reshaped to `photos`/`src` at some point and the fixture was never migrated, making this test noise; (2) the kit row's `photos` shape is wrong or incomplete — real client `images`/`media_path` data no longer seeds, meaning converted production sites silently lose their gallery images. Reading (2) is severe and consistent with the nearby kit-rename fallout already filed as #943 (drift test vs `items` repeater); whether the two share one root cause is not established, so this is filed separately.

## Urgency

Potentially high if reading (2) holds: silent content loss in converted sites' galleries, invisible to operators because seeding succeeds. Needs verification against real client data shapes before the fixture side can be called merely outdated. No known workaround.

## Source: Tamdoma/tamdoma-framework#945

# acceptance-labels Croatian fixture test expects field labels Tekst/Blokovi the hr catalog no longer carries (content is Sadržaj, blocks uncatalogued): red on base

Source: Tamdoma/tamdoma-framework#945
URL: https://github.com/Tamdoma/tamdoma-framework/issues/945

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test --isolate ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts -t "croatian fixture"` fails at line 88 on the base commit, with no involvement of any leaf diff:

```
expect(expected.fieldLabels).toEqual(["Naslov", "Vrsta", "Tekst", "Blokovi", "CTA tekst"]);
received: ["Naslov", "Vrsta", "Sadržaj", "Blocks", "CTA tekst"]
```

The hr catalog `.claude/skills/dev-build-astro/kit/emdash/labels/hr.json` declares `content: "Sadržaj"` (so the field label Sadržaj is what conversion now produces, not Tekst) and declares no `blocks` key at all (so the blocks field falls back to the humanized English "Blocks", not Blokovi). The test was last meaningfully touched in `610a35cf38` (emdash-launch R5: language-aware label expectations); the catalog drifted since.

Head/base evidence, identical failure on both:

- Leaf head `b3ad4d5ca7` (seed-fits-emdash): red at line 88 — kept log leaf `implementation/check-crit4-croatian-arm-1795894786988-1500636.log`.
- Merge-base `b7b3010176bd41f20016f0a6b0ce903de40842c4`: identical failure — kept log leaf `implementation/check-al-base-red-1795894801099-1501697.log`.

Exact command and scope: `bun test --isolate ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts -t "croatian fixture"`. Leaf: `seed-fits-emdash` (framework, open/emdash-static-parity).

## Location

`.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` (line 88) vs `.claude/skills/dev-build-astro/kit/emdash/labels/hr.json` (`content`, `blocks` keys).

## Reproduction

Run the command above on either SHA: 100% reproducible.

## Suspected cause

Same family as #943 and #944: catalog/kit rows drifted while a test encoding the old labels was never updated — or the catalog itself regressed Croatian coverage (`blocks` missing entirely is suspicious for a Croatian-facing CMS). Not established which side is correct. Because the failure is at line 88, the later `selectOptions` assertion in the same case is never reached, so this test currently proves nothing about kind options at all.

## Urgency

Low-to-moderate: the file sits in `test:emdash-launch`, which does not appear in the printed `framework:verify:*` lanes, so the red may have sat unobserved. The cost is a dead language-coverage guard for Croatian output. No known workaround needed.

## Source: Tamdoma/tamdoma-framework#946

# build-seed Markdown and metadata refusal tests exit 0 on the compared base

Source: Tamdoma/tamdoma-framework#946
URL: https://github.com/Tamdoma/tamdoma-framework/issues/946

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The `LOSSY_MARKDOWN` and `METADATA_IN_CONTENT` cases in `build-seed.test.ts` both expect exit 1 and receive 0 on the compared base. The same cases fail with the same result on the leaf head and retry.

## Location

`.claude/skills/dev-build-emdash/test/build-seed.test.ts:454` and `:460`, with inputs under `.claude/skills/dev-build-emdash/test/negative/build-seed/`.

## Reproduction

Run `bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` from the framework root. The matching failure excerpt is `Expected: 1 / Received: 0` in both cases.

Leaf `seed-fits-emdash`, head `b3ad4d5ca7b70a31caec33f7562eb78a6f5237c6`, compared base `b7b3010176bd41f20016f0a6b0ce903de40842c4`. Kept logs under the leaf's `implementation/` directory:

- Head `check-review-b-crit2-4-planned-1795896441762-2204109.log`
- Head retry `check-review-b-crit2-4-planned-retry-1795896499568-2215560.log`
- Base `check-review-b-crit2-4-planned-base-1795896500520-2215563.log`

## Expected behavior

The negative fixtures reach their intended validation path and produce the corresponding failure code.

## Urgency

Two regression cases currently stop checking the intended refusal. No production impact or workaround was verified.

## Suspected cause

Review hypothesis. The fixtures put the lossy Markdown in `story.blocks[].content` and the metadata marker in `story.body`. The `body-prose` row in `.claude/skills/dev-build-astro/kit/emdash/block-map.json` reads `items` and `content`. The inspected `mapRowFields` in `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` skips absent mapped fields before running either validation. Which shape production data is meant to use remains unverified.

Related reports: #943 covers the unit test's missing `blocks` field, and #944 covers a separate gallery mapping mismatch. Searched this repository across all states for the filing account's issues since 2026-11-26 (limit 20), `build-seed LOSSY_MARKDOWN`, `build-seed METADATA_IN_CONTENT` and `body-prose seed` (limit 12 each). Found no report covering both refusal cases.
## Source: Tamdoma/tamdoma-framework#947

# crawl-compare never passes on island-bearing pages: astro-island uid and hashed chunk URLs survive normalization

Source: Tamdoma/tamdoma-framework#947
URL: https://github.com/Tamdoma/tamdoma-framework/issues/947

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

crawl-compare reports `COMPARE_MISMATCH: route "/" aspect "navigation"` on an EmDash conversion whose served HTML is content-identical to the approved static build, because `<astro-island>` elements carry a random per-build `uid` attribute and per-build content-hashed `component-url`/`renderer-url` paths (`/_astro/ProbeCounter.D8PpwfXQ.js` vs `/_assets/ProbeCounter.-oAF1Y6s.js`). The navigation compare uses normalized `outerHTML` of each `nav` element, and the island wrapping part of the navigation survives normalization unchanged, so two renders of the same island never compare equal. Observed while validating the production-compare leaf: with the database content manually patched to parity, every other aspect (headings, section-structure, images) compared equal and only `navigation` mismatched. Canonicalizing the `uid` attribute and hashed asset paths in a probe made all three nav blocks compare byte-equal.

## Location

`.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (`navHtml` compares normalized `outerHTML` of `nav` elements; islands are not canonicalized), `.claude/skills/dev-build-emdash/scripts/lib/normalize.ts` (no `uid` or hashed-asset handling). Failing surface: `crawl-compare.ts --project <converted>` on any site whose pages carry an Astro island, e.g. the convert fixture with `ProbeCounter.svelte` mounted in `MobileNav.astro`.

## Reproduction

Build the static fixture and the EmDash conversion of the same content (each build produces its own island `uid` and asset hashes), fill the database to content parity, run `bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts --project <project>`. Every run mismatches `navigation` even when no content differs. Frequency: always, on island-bearing pages.

## Expected behavior

Two renders of the same island in the same content state compare equal; only genuine content or structure differences produce a navigation mismatch.

## Urgency

Blocks any crawl-compare exit 0 on island-bearing converted sites — the production-compare leaf's done criterion cannot pass while islands ship in converted output. Workaround: none found; stripping islands would destroy the island content comparison entirely.

## Suspected cause

`normalizeHtml` canonicalizes origins, media/asset replacement maps, JSON-LD key order and whitespace, but nothing touches per-build nondeterminism in `<astro-island>` attributes: the `uid` is random per build by design and hashed chunk paths differ across independent builds of identical sources (different hashes possible across the two pipelines) and even across builds of the same pipeline with different output directories (`/_astro` vs `/_assets`). `compare.ts` then byte-compares island-bearing regions. Whose view: agent. Files read: `compare.ts` (navHtml, capturePage, moduleChunks content keying), `normalize.ts` (normalizeHtml), the emitted HTML of both builds under the production-compare leaf's debug conversion. Not inspected: whether other island-adjacent markup (loader script copies per island) carries the same noise. Related reports: Tamdoma/tamdoma-framework#887 (layout capture copies the island runtime — the capture side of the same surface), Tamdoma/tamdoma-framework#888 (the crawl-compare serve this leaf fixes), Tamdoma/tamdoma-framework#941 (content loss in the same validation chain, distinct defect). Search: gh issue list Tamdoma/tamdoma-framework, all states, limit 60, for "island"/"uid"/"hydrate".

## Source: operator door message 2026-12-01

I pulled 30 new issues from GitHub. You need to get them, consolidate them, and categorize them. Use the currently active consultants Fable and AGY in this tab. Full autopilot mode, even the signposts. Think about the problems from a systems perspective. Always lean towards removing redundancies while you are consulting with consultants. I do not want to stack code on top of code on top of code just to solve problems. Make all of the solutions elegant, clear, and functional. Function over form. Reducing complexity in the codebase is the key. Think about it as a systems thinker. Think about all the reinforcing and balancing loops as well as all of the stock and flow analysis. See the targets, too. For every chart when you release it, use Akrogon next and notify the watcher agent in w-framework

## Agent findings

- 2026-12-01 pull at 2026-12-01T07:43:22Z: 30 open issues; 19 already owned by earlier charts and skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858 #893 #896 #936); 11 new: #941-#947 here, #949 #952 to small-contract-fixes, #950 #951 to satellite-design-repair (A's split at the signposts).
- `test:emdash-conversion` (`bun test --isolate ./.claude/skills/dev-build-emdash/test/`) and `test:emdash-launch` are reached by no `framework:verify` lane (package.json scripts walked from `framework:verify`, 2026-12-01). The reports' own text says the same ("does not appear in the printed framework:verify:* lanes").
- A rough reachability walk (scratch script, path-prefix match of script arguments, A's estimate, unverified) finds about 117 of 922 `*.test.ts` files under `.claude/` and `integrations/` reached by no verify lane, 55 of them under `.claude/skills/dev-build-emdash/test`.
- History: chart `emdash-base-red` (handed off 2026-10-27) repaired six emdash conversion tests that "fell behind three deliberate product changes". The same drift has recurred, so the loop that lets it accumulate is still open.
- learnings/LESSONS.md line 259 (2026-11-12): "changing a function's output can break a sibling test that no configured check runs" — the same mechanism class.
