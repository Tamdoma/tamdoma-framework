---
leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory
slot: A
phase: implement
written: 2026-11-10
---

# Implementation report — network-text-inventory

Base `ffa7d3117b17`, implement head `ace1d578cd`, check.fix head `79a6b6c776`. Serial-solo run (every wave holds one unit).

## check.fix round 1

A's initial review (`review-A.md`: 2 Fixes, 3 Nits) and B's peer review (`review-B.md`: 8 Fixes) produced B's repair pass inside `check.fix` — B repaired B F1–F6/F8 and A F2 (see `review-B.md`'s repair record for commits and reproduction logs). A's repair unit completed the handoff items:

- **B F3 / A F1** — the normalized 4-word rule made the shared default meta `'Description for ' + slug` collide across same-slug sites (50 unrelated cases). `writePage`'s default now appends `' on ' + siteId`; one literal `writeJson` without `siteId` in scope keeps the old value. No assertion weakened.
- **B F1** — `invSite` wrote `photos.json` as `{files: [...]}`; under the real `loadPhotosFile` it yielded zero entries. Now writes `{_schema_version, entries, _content_hashes}`, the criterion-3 entry uses `hero-image`/`'hero'`, and `REPEAT_HEADING` became four words (`North Reach Field Notes`) so the non-decorative alt clears the normalized prose rule and actually joins the comparison.
- **B F7** — the C8 deliberate break is now recorded: `subtitle?: string` on `HomeDisplayField` → `skills:typecheck` exit 2 naming the missing key (`check-c8-typecheck-break-*.log`), reverted, green run recorded (`check-c8-typecheck-green-*.log`).

A's Nits (unused imports, group-text ordering, inert `repair-paragraphs.md` line) remain open and deferred.

Round 2: B's recheck found **F9** (package prose fragmented at unrecognized inline containers) — repaired by B (`bc8777152`/`f629b4bf8d`), see `review-B.md` §check.repair for F9. B's merge attempt then found **F10**: the `one-client-link` e2e runner writes identical `'fixture meta description for <slug>'` on six writable sites — an authored-copy collision under the intended meta comparison. A appended `site.site_id` (`e6b57d7d15`); `bun test --isolate one-client-link-e2e.test.ts` green (`check-repair-f10-e2e-*.log`). The same merge run's `test:remote-image` red is a registered known-red lane (`akrogon verify --known-red` green on `56d4e026a4`).

Repair commits: `79a6b6c776` (fixture corrections, Test-Change trailer), `025caec082` (biome `useIterableCallbackReturn` fix in B's `packageText`), `e6b57d7d15` (e2e fixture meta, Test-Change trailer); B's product repairs land `1edea00560`..`2a7a8abb5d` and `bc8777152`..`f629b4bf8d` per `review-B.md`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/network-text/index.ts` (new) — the one reader and comparison surface: `bodyTextUnits` dual surface/complete projection over the `PROSE_MARKDOWN` token walk, `pageSentences`/`aboutSentences`/`positionedPageSentences`, `rankedDataRows`/`isDossierRow`, `swapSlugs`, `pageMarks`, `siteModes` (R9), `writableCyclePages` (C10), `collectNetworkText` with the R10 required-source table, `repeatGroups` two-pass grouping (norm join + `findChromeCollisions` pair rule), `isCarrier`/`pairQualifies`, and `TEXT_INPUT_DECLS` — the recursive `Decl<T>` `satisfies` declarations over `SiteInputs`, `SitemapPage`, `PageSource`, `ChromeJson`, `HomeDisplay(Field)`+claims, `PhotoEntry`, `SitePackage`, `LinkPlan` (R12).
- `.claude/skills/_shared/libraries/network-text/network-text.test.ts` (new) — unit checks: reader projections (code/html/cells, list positions), site modes, carrier scoping, grouping, input failures.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — consumes the collector: moved reader/finders out (re-exported for existing importers), `networkTextFindings` emits `cross_site_sentence_repeat`/`cross_site_heading_repeat`/`meta_description_repeat`/`chrome_copy_repeat`/`home_display_repeat` per D9, `FieldRepeat` (was `ChromeRepeat`) feeds `colliding_fields`/`peer_strings` in chrome and display briefs, `VERIFY_INPUT_FAILURE` halt before the evidence write, `compared_sources`/`closing_comparison` log lines, `ITEM_KIND` +2.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — criterion proofs (1–7, 9, C10 golden), edited missing-peer expectations (B8), and the minimum required surface added to older peer fixtures per R10/D6.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `targeted/repair-paragraphs.md`, `targeted/repair-review.md`, `targeted/repair-display.md` — doc surfaces name the widened floor, `VERIFY_INPUT_FAILURE`, `meta_description_repeat`, `home_display_repeat`.
- `package.json` — module added to `skills:typecheck` and `test:satellite-content`.

## Commits

- `60e723e62b` tests-first criterion proofs (Test-Change trailer)
- `97e7035694` criterion-2 fixture correction (Test-Change trailer)
- `f402f16cd0` module + unit tests + package wiring
- `a03fed8e76` verify-network consumption
- `69e1104a22` subroutine docs
- `6a254da0e1` Test-Change trailer covering fixture completions and two expectation updates

## Proofs

| check | command | result |
| --- | --- | --- |
| satellite-content-tests | `bun test --isolate verify-network.test.ts network-text.test.ts` | 174 pass / 0 fail (`implementation/check-satellite-content-tests-*.log`) |
| skills-typecheck | `bun run skills:typecheck` | exit 0 (`implementation/check-skills-typecheck-*.log`) |
| cheap-gate | `flock … bun run framework:verify:cheap` | exit 0, warnings only (`implementation/check-cheap-gate-*.log`) |
| full suite | `bun run test:satellite-content` (39 files) | 812 pass / 0 fail (pre-repair); 820 pass / 0 fail post-repair (`implementation/check-repair-a-satellite-suite-*.log`) |
| `akrogon verify` | on head `6a254da0e1` | green; repair heads `025caec082`, `e6b57d7d15` | green |

Criterion 8 named break: `subtitle?: string` added to `HomeDisplayField` → `skills:typecheck` exit 2 naming `Property 'subtitle' is missing` (`implementation/check-c8-typecheck-break-1794406932027-2660650.log`), reverted → exit 0 (`implementation/check-c8-typecheck-green-1794406940674-2673223.log`).

## Criterion map

- C1–C5, C9, C10 (golden evidence doc): criterion tests in `verify-network.test.ts`, all green.
- C6: live peer missing `schema.json` and non-live peer missing a body halt `VERIFY_INPUT_FAILURE` naming site+file, no repairs, no peer writes — green.
- C7: one entry + one finding per repeated display field — green.
- C8: declaration break proven above.

## Corrections inside the pass

- `Decl<T>` record branch restricted to real index signatures (typed `{url,text}` objects took the record path before).
- `LinkPlan.pages` is a keyed record — anchors iterate `Object.values`. (Corrected in check.fix: it is an array; A F2's real defect was index keys becoming `entry.page`.)
- `body-sentence` units exempted only by marks/dossier rows; the 4-word floor applies to cells/code/html (`kind !== 'sentence'`), matching "body-sentence as today with no minimum".
- `chromes` iterated as `{siteId, chrome}[]`, not a Map; carrier lookup for pair rows goes through the matching `TextEntry`.
- Detail text quotes the group's first entry (`groupText`), matching the old finder's `group.text`.
- Old fixtures made compared: `peer-9` body (chrome label test), `site-5`/`site-1..3`/`site-2` manifests+bodies (dilutor/withdrawn), `site-9` real `source_body_sha256`, and the section-root test's expected units gain `site-2/chrome` (a true cross-source repeat the collector now finds: nav label vs sitemap display title).

## Known limitations

- Design/photo-lane carriers are compared and named but emit no items from content verify; their findings belong to `network-text-gates` (R5, D9).
- `SiteInputs.persona` stays `opaque` — a new persona field is not caught by R12 (recorded limit in design).
- No paid runs; readiness `env_names: []`, `grants: []` as charted.
