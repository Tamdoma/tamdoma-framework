# Report: package-text-repeat

Serial-solo implement (plan has one wave, one unit). Base `7720675756`, head `320ce3e8a`.

## What changed

- `.claude/skills/_shared/libraries/site-design.ts` — new exports `packageSentences(html, file)` (bindings+tags stripped, `sentence-splitter` sentences, ≥4 words ending `.!?…`, keyed by `normalizeSentence`) and `checkNetworkPackageSentences(entries)` returning `SITE_PACKAGE_TEXT_REPEAT` violations per (site, repeated-sentence) naming the sentence and other sites; `SITE_PACKAGE_TEXT_REPEAT` added to `sitePackageRules()`.
- `.claude/skills/_shared/libraries/sentence-normalize.ts` — new leaf module holding `normalizeSentence`; `verify-network.ts` re-exports it (one definition kept, the design's reuse rule). Needed because importing `verify-network.ts` from `site-design.ts` created an import cycle (`verify-network` → `render-sites` → `site-design`) and poisoned `skills:typecheck`/`hooks:typecheck` with verify-network's pre-existing errors plus a `require() async module` break in `batch-size-fit`.
- `.claude/skills/_shared/scripts/check-site-design.ts` — `--network <network_root>` mode: scans child dirs with `hasSitePackage`, compares sentences across saved packages, prints violations, and writes `05-design-system/design-review-request.json` per refused site (merge into unconsumed request; fresh write over consumed/absent — a consumed `design_revisions` ceiling would eat the refusal). `writeJsonAtomic` + a local request schema.
- `.claude/skills/design-satellite-homepage/SKILL.md` — new step 5: after a round's site dispatches, run the network pass; refused sites re-enter `design-prep.ts` as repair units; repeat until exit 0. Steps 5-6 renumbered 6-7.
- `units/site-design.md`, `repairs/site-design-repair.md` — regenerated verbatim rule block with `SITE_PACKAGE_TEXT_REPEAT`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execChainDesignCheck` also spawns `--network` over the chain root; step `writes` gains the request path.
- `test/fixture-network/README.md`, `blueprints/satellite-network-v2.md` — one-line step description updates.
- `package.json` — `test:homepage-design` gains the new test file.

## Proof results (all on head 320ce3e8a)

- C1/C2/C3a `check network-text-repeat: 0` — `check-network-text-repeat-1793714356345-3783948.log`, 7/7 pass: two-site footer refusal naming sentence+each other, cross-file inline-HTML refusal, reword-accept, binding/label/singleton pass, request-write→prep repair handoff, merge-vs-overwrite, shared rule definition.
- C3b `check design-instructions: 0` — `check-design-instructions-1793714360897-3785258.log`, all three rule blocks verbatim `SITE_PACKAGE_RULES`.
- C3c `check site-design-chain: 0` — `check-site-design-chain-1793714360752-3784546.log`, chain spine green incl. network pass over the fixture packages.
- Suite `check homepage-design-suite: 0` — `check-homepage-design-suite-1793714116521-3665673.log`, 125/125.
- `verify leaf 320ce3e8a: green` — first run red (two causes), fixed and rerun:
  - `skills:typecheck`/`hooks:typecheck`: new `site-design`→`verify-network` import dragged pre-existing errors into the checked set → fixed by `sentence-normalize` leaf module.
  - `test:satellite-fixture-network` `BATCH_FIT_REFUSED`: `batch-size-fit`'s `require('extract-template-family')` hit `require() async module` — the `site-design`→`verify-network` import made that transitively-imported module async; same fix removed it.

## Done-criteria

1. Refusal of repeated literal sentences incl. inline-HTML variant, accept after reword — green (test 1-3).
2. Bindings/interface labels ignored; one-site network passes — green (test 4).
3. Skill runs the pass per round + repair routing + fixture spine — green (test 5, design-instructions, site-design-chain).

## Limitations

- SKILL.md step placement is instructional (no runtime hook verifies step order) — recorded in plan; diff-read is the evidence.
- Within-site sentence repetition is out of scope per the locked axes.
- `pairs` on written requests is the refused-site set per sentence (used by prep only via `reasons`).

## Commits

- `6ace268d` test: criteria tests red-first (0/7 pass → recorded in plan.md).
- `08f15f51` feat: network pass, rule line, SKILL step, spine, docs.
- `320ce3e8` fix: `sentence-normalize` leaf module breaking the verify-network cycle/typecheck/async-require.
