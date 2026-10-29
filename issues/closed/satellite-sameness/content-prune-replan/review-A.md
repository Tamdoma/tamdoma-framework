# Review A: content-prune-replan

Base `7ed70ac92`, reviewed head `43f45c670`. Diff: 2 scripts + SKILL.md + 2 test files (+548/−14). Serial-solo implementation, all planned criterion proofs green on head (`check C*-*.log` under `implementation/`), `akrogon verify` green on `43f45c670`.

## Verified sound

- Keep-set formula matches design: sitemap ∪ pending non-rejected `new_article` effective slugs, one shared `keepSetSlugs` exported from prepare-briefs and imported by finalize (D1).
- Removal ordering: prune runs after the full resolution pass and after ledger ops, before the `!resume` write block, so invalid input (sitemap, ledger schema) halts with nothing removed and resume prunes too (D2, D4). `isNetworkLedgerSchemaValid` covers `readNetworkLedger`'s parse-only read.
- Page units for non-keep slugs are not emitted (D3) — required, otherwise the run's own brief would re-create a file the prune just removed.
- `pruneSiteContent` file set matches the brief: bodies, pages, evidence, briefs, briefs/repairs; `dilutor-choice-*` briefs exempt; `update-choices/`, `weave-manifest.json`, link-plan, dilutors, editorial-direction untouched (C3 verified by T1 bytes asserts).
- Finalize: keep-set filter ahead of the generation check in the assembly loop, `loadSite` filters evidence and briefs, `slugOrder` is sitemap-order ∩ evidence then sorted pending non-sitemap slugs; `extras` gone (D5, C5).
- Test diff adds cases only; no existing expectation changed or deleted. Report's criterion-to-proof mapping matches plan.md commands.
- Docs: SKILL.md `phases/prep` row updated; no other doc describes prep/finalize internals. No AREA.md touched.

## Fix

**F1 — dilutor-refresh source resolution includes slugs the same prep run prunes.**

Realistic source: the leaf's own motivating event — a re-plan drops pages while a `dilutor_refresh` idea is pending (the #468 state). In `resolveSiteIdeas`'s dilutor branch, `sources` are filtered by `manifest.has(slug)` (the stale weave-manifest, which still lists dropped slugs) and `pageExists` — both true for a file the prune deletes moments later. The emitted `dilutor_choice` brief's `update.sources` then carries bodies and `body_sha256`s of pages the same run removes.

Consequence today: the worker's choice file validates against `judged_sources` for the dead slug while the live pages read `unknown`; `finalize`'s `resolveCycleSite` treats the choice as valid-unapplied and `applyDilutorSwaps` writes a `dilutors.json` entry for a page that no longer exists — a `pages[].slug` that names nothing on the site, and an idea that can never reach `applied` without another prep/finalize cycle. The design's keep-set is the shared authority for "current sitemap pages"; resolving dilutor sources from the stale manifest undercuts it. Hits criterion 1's intent (removed-slug state must not stay authoritative) and the design's "one removal point fixes manifest, review inventory and renderer orphan halt together".

Repair: filter `sources` by `out.keepSet` in the dilutor branch (one `.filter` on the existing chain or on the final `sources` list). Then a choice judged only on live pages applies normally, and a `judged_sources` entry for a removed slug is invalidated by `isValidChoiceFile` (`bodyOf` → null → `unknown`), re-emitting the choice unit cleanly.

## Verdict

`fix` — one Fix, no Nits, no operator actions.
