# Worker brief R5 — label-expectations: input-independent kind scan and membership-driven block labels (check.fix round 3, F8/F9 continuations)

## 1. Task

Repair `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` only. Two defects, both red-proven on the current head by committed cases in `acceptance-labels.test.ts` (never edit any test):

**F8 — drop the composition-input scan; scan project data instead.** The current implementation scans `<project>/inputs/composition-maps/custom/*.json` for page kinds. Composition-maps is an independent conversion input (`--composition-maps` flag) and is not necessarily inside the project — the derivation at acceptance time cannot know that path. Replace the scan entirely:
- `selectOptions` = `[catalog["kind-standard"] ?? humanizeLabel("kind-standard"), catalog["kind-landing"] ?? humanizeLabel("kind-landing")]`, then every top-level string `kind` value found in `src/data/pages/*.json` (project-relative), deduped, in sorted-filename order, skipping values equal to either default.
- Offer data is structurally excluded (it lives under `src/offers/`, not `src/data/pages/`). Non-string kinds stay skipped. When `src/data/pages/` is absent, no extras.
- Delete the composition-maps scan, the `.page-map.json` resolution and any helper that only served them.
- Recorded limitation (put it in the doc comment): append order follows data filenames, not the producer's composition-filename order — exact whenever a project has at most one custom kind; and kinds of template-driven pages are scanned though the producer does not append them.

**F9 — membership-driven block lookup.** Provenance is in converted output: every collection's `blocks` field carries `validation.allowedTypes` (verified live — pages lists ungrouped slugs, the offer collection lists only its prefixed slugs). Replace the prefix-guess logic:
1. Catalog chain on the full slug. Hit → done.
2. On miss, decide by membership: if the slug appears in a NON-offer collection's `blocks` `validation.allowedTypes`, it is ungrouped — humanize the full slug (conversion fell back to `humanizeLabel` of the block type). If it appears in an offer collection's (`group: "Offers"`) allowedTypes, strip THAT collection's slug prefix when present (longest match if several, remainder non-empty) and run the catalog chain on the base; if the strip yields no catalog hit, humanize the base.
3. When no collection carries membership info for the slug at all (synthetic seeds, missing validation), fall back to the current behavior: strip the longest matching offer prefix if present, else the full slug.

Verify your understanding against the live behavior before coding: the seed in the committed test fixtures shows `pages.fields[blocks].validation.allowedTypes` listing ungrouped slugs and the offer collection listing only prefixed ones.

## 2. Owned paths

- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` — the only file you edit.

## 3. Read first

- The current file (note what round 2 added); `scripts/build-seed.ts:320–350` and `:400–430` (producer options and collection emission); the two red cases at the bottom of `test/acceptance-labels.test.ts` (read-only); review-B.md round-2 Fixes in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/review-B.md`; plan.md's dated 2026-12-02 round-3 implementation note in the same folder.

## 4. Constraints

- No test edits. No other files. One returned commit. No git stash. Update the file's top doc comment.
- The smaller-schema synthetic case has no `validation.allowedTypes` and no data dir — it must stay green via fallback path 3 and empty extras.
- Do not regress the five green cases.

## 5. Verify (targeted, via akrogon run-check)

After `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane --name r5-acceptance-labels -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

All 7 cases green. Cite the printed `check r5-acceptance-labels: <exit> <path>` line. If a case stays red once you believe the derivation is correct, return a mismatch — do not edit the test.

## 6. Report

Fill section 8: changed file, before/after behavior for the external-input kind scan and the client_promo case, anything deleted, commit id, check line.

## 7. Commit

One commit citing review-B round-2 F8/F9. No Test-Change trailer.

## 8. Worker report (fill before returning)

- **Changed file**: `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` (only file edited; no test edits). One commit: `c8b751a8bb` `fix(emdash): input-independent kind scan and membership-driven block labels (review-B F8/F9)`.
- **F8 — external-input kind scan, before/after**: before, the scan read `<project>/inputs/composition-maps/custom/*.json` and resolved page routes through `.page-map.json`; when conversion ran with `--composition-maps` pointing outside the project (an input path the derivation cannot know), the in-project directory was absent and selectOptions stopped at the two catalog values. After, `appendDataKindOptions` scans the project-fixed `src/data/pages/*.json`: every top-level string `kind` in sorted-filename order, deduped against the two catalog defaults (values equal to a default never duplicate), non-string kinds skipped, absent data dir contributing nothing; offer data lives under `src/offers/` and is excluded structurally. The posebna case (external maps, `kind: "posebna"` in home.json) now derives `[standardna-value, odredišna-value, "posebna"]` and passes. Deleted: the whole `appendCustomKindOptions` implementation including the `.page-map.json` resolution, the offer-page exclusion logic and the composition-file iteration — nothing else referenced them. Recorded limitations in the doc comment: append order follows data filenames rather than composition filenames (exact whenever a project has at most one custom kind), and kinds of template-driven pages are scanned though the producer does not append them.
- **F9 — client_promo case, before/after**: before, `client_promo` (a site-owned pages block via `block-map.project.json`, no catalog key) under `--offer-slug client` missed the direct catalog chain, matched the `client_` offer prefix on name alone and was stripped to `promo`, humanizing to `Promo` — wrong, absent from the Pages picker. After, membership drives the lookup: the seed carries `validation.allowedTypes` on every collection's `blocks` field (verified live on a real spring-sale conversion before coding: `pages` lists `body_prose, cta, section_intro, client_gallery, faq` ungrouped, `spring_sale` (group Offers) lists only `spring_sale_body_prose`). `client_promo` is in the pages collection's allowedTypes, so it is proven ungrouped and humanizes to `Client Promo` — matching the producer's humanize fallback. The prefixed `client_<base>` slugs are in the offer collection's allowedTypes, strip that collection's longest matching prefix and chain the base (humanize the base on a second miss). The smaller-schema synthetic case has no `validation.allowedTypes` and no data dir: its `body_prose` hits the direct catalog chain, extras stay empty, and fallback path 3 (strip longest offer prefix, else full slug) remains for slugs no collection carries membership for. All five previously green cases stayed green.
- **Check**: `check r5-acceptance-labels: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r5-acceptance-labels-1796184043372-179573.log` — all 7 cases pass, 0 fail.
