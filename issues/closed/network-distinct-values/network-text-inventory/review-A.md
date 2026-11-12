---
leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory
slot: A
phase: check.review
base: ffa7d3117b17b3c6384ed9091a095fc77e7688d3
head: ace1d578c
verdict: fix
---

# review-A — network-text-inventory

Self-review of the whole diff `ffa7d3117b..ace1d578c` against plan decisions D1–D13, brief criteria 1–10 and design R1–R12. Verification evidence: `implementation/check-satellite-content-tests-*.log` (174 pass), `implementation/check-skills-typecheck-*.log` (0), `implementation/check-cheap-gate-*.log` (0), `akrogon verify` green on `6a254da0e1`; C8 deliberate break (`subtitle?: string` on `HomeDisplayField`) exits `skills:typecheck` 2 naming the missing key, recorded at plan time.

## Fixes

### F1 — the 4-word floor counts raw words, not normalized words

`index.ts` `withinFloor` and the `meta_description` gate split `text` on `/\s+/` — the raw string. Design R2/B4 and plan D5/D6 state "from 4 words counted on norm". The counts diverge in both directions: `a—b` is one raw token but two normalized words (a 4-normalized-word cell wrongly excluded), and standalone punctuation tokens inflate the raw count past 4 where the norm is under 4 (a 3-normalized-word cell wrongly joining). Realistic source: real authored page bodies/meta descriptions carrying punctuation-joined phrases — a 4-normalized-word cell or meta description repeating on two writable sites produces no finding where criterion 2's positive arm requires one, and an under-4 unit can join where the negative arm requires none. Fix: count words of `normalizeSentence(text)` (or the unit's own `norm`) in `withinFloor` and in the meta gate.

### F2 — link-plan client-anchor entries carry array indices as `page`

`collectSite`'s link-plan loop runs `Object.entries(linkPlan?.pages ?? {})` and pushes `slug` as `entry.page`. `LinkPlan.pages` is `Array<{slug, client_link?}>` (`link-payload-core.ts:14`; the `for..of` iteration was already correct). `Object.entries` on an array yields index keys, so every `client_link.anchor_text` entry records `page: '0'`, `'1'`, … instead of the slug. Realistic source: any compared site with a `link-plan.json` carrying `pages[].client_link` — the shipped artifact the plan D5 table requires. Consequence today: wrong `page` in `TextEntry`/`RepeatGroup` for sibling leaf `network-text-gates`' consumers; locally plan-owned so no carrier. Fix: iterate `linkPlan.pages` and use `page.slug ?? null`.

## Nits

### N1 — five imported names in verify-network.ts unused

`pageMarks`, `pairQualifies`, `siteModes`, `writableCyclePages`, and types `PageEvidence`, `RepeatGroup` are imported but unused (the file is Bun-run, not typecheck-listed, so no failure today). Deferred to whichever seat next edits the file; promotion: if the file joins a typecheck/lint list they become errors.

### N2 — group detail quotes first ledger-ordered entry, old code quoted first affected-site entry

Old `group.text` came from the first collected source (affected sites iterated first); new `groupText` is `group.entries[0]` (ledger order). Variant-quoting in `cross_site_*_repeat` details may name a peer's variant where it used to name the carrier's. Cosmetic; no criterion names the quoting order; tests passed both ways.

### N3 — `repair-paragraphs.md` documents `meta_description_repeat` on a unit that never receives it

`ITEM_KIND` maps the code to `review`, so only review units carry it; the added paragraph line is inert doc text (plan D13 wrote it). No consequence today; the map would need to change for the doc to lie.

## Notes

- No documented behavior changed beyond what verify.md's own lines now say; the doc surface matches the codes emitted.
- No AREA.md files in the diff. `learnings/LESSONS.md` not review input.
- No `Test-Change:` judgment is A's duty; trailers are in `6a254da0e` and `ace1d578c` for B's pass.
