# Implementation report: sitemap-membership-mapper

## Scope

Serial-solo implement pass (every plan wave holds one unit). Plan synthesis landed the mapper, ingest wiring, edge fixture rows and criterion tests; this pass ran the paid capture (U5), replaced the canonical recording, corrected two recorded-output expectations, reran proofs and verified.

Base: `d2939bbfed10e02bfc49179aa38859a37b5456b9` (AKROGON_BASE). Head: `3cb37a05f5b47752be38a4c831273e1ef8180213`. Refresh: `git fetch origin` — leaf already on current `origin/main` (`d2939bbfed` = AKROGON_BASE); no rebase needed.

## Commits

- `3efab635ba` test(sitemap-membership): criterion tests and edge fixture rows (test-first commit).
- `161c60f36f` feat(sitemap-membership): mapper produces membership from the link export.
- `3cb37a05f5` record(sitemap-membership): recapture triage-rule-edges under the mapper.

## Changed files and reasons

- `scripts/map-sitemap-membership.ts` (new): sole producer of `sitemap-membership` findings + `sitemap_membership` section (plan D1-D9).
- `subroutines/validation/spider-findings-ingest.md`: Process step 10, `sitemaps` row notes (new source, orphan/`Inlinks` text kept, emits no membership facts), new Sitemap membership section, Bulk Exports blank-line removed (D10a defect fix), version 2.2.0.
- `scripts/check-ingest-input-completeness.ts`: header comment names both mappers.
- `docs/consumer-design-notes.md`: `sitemap_membership` section documented.
- `test/sitemap-membership.test.ts` (new): criteria 1-3 proofs incl. links_all_inlinks variant.
- `test/ingest-recording.test.ts`: orphan `source_file` -> `all_inlinks.csv` + all-membership attribution; two expectation corrections on the new recording (see below).
- `test/seo-findings-ingest.test.ts`: missing-all_inlinks full-tier preflight case.
- `integrations/tests/seo-spider-subroutines.test.ts`: mapper named producer assertions.
- `kit/fixtures/triage-rule-edges/`: `all_inlinks.csv` (15 rows incl. dup-source orphan, out-of-crawl member, non-member Types), `internal_all.csv` (+5 rows: missing, missing-charset, noindex-nonmember, bad-member, asset.png), `sitemaps_all.csv` (+bad-member), `manifest.json` + `INDEX.md` counts.
- `kit/fixtures/recordings/triage-rule-edges/`: replaced wholesale by the generated capture, unedited.
- `package.json`: `skills:typecheck` gains mapper + test file.

## Grant ledger

Grant: readiness.yaml grants[0], operator-approved 2026-11-05. Covered operation: the named capture + canonical directory replacement only. Bound: at most 3 runs, one at a time.

- Launch count line 1 (pre-launch): prior paid launches = 0 (plan.md ledger). This launch is 1/3.
- Launch count line 1 (post-launch): capture exited 0 in 254s, run `8771afa2-0f6b-4ef5-bab6-52f54ca87199`, session `88c0df46-e719-4f9f-9111-233184895f5b`, `check sitemap-edges-capture: 0`, log `check-sitemap-edges-capture-1793888378351-2972408.log`; `meta.json` `total_cost_usd: null` (cost not emitted), `source_revision: 161c60f36f` (leaf HEAD at capture). Consumer + trust entry removed on success per driver. Bound now 1/3 used.

## Commands and proofs

All through `akrogon run-check` (or exempt `akrogon verify`); logs under `implementation/check-*.log`.

- `check cheap: 0` — `bun install` + `akrogon guard own-modules` + `bun run framework:verify:cheap` (the configured `checks` command), wall ~9 min.
- `check sitemap-edges-capture: 0` — criterion 5: `capture-page-inventory-ingest.ts --manifest .../triage-rule-edges/manifest.json --dest /tmp/sitemap-membership-capture/triage-rule-edges`, 254s, session produced findings.json + remediation-plan.md; recorded `sitemap_membership` = 12 members / 2 bad / 2 missing / 1 orphan, `source_file: all_inlinks.csv`, zero `sitemaps_all.csv` findings.
- `check sitemap-final-suite: 0` — `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/` + `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`: 87 + 24 pass, 0 fail.
- `akrogon verify`: `verify leaf 3cb37a05f5b47752be38a4c831273e1ef8180213: green`.

### Criterion map

- C1 (g2b = 57 members, no sitemap.xml missing, link-export source): `sitemap-membership.test.ts` g2b case, green on `3cb37a05f5`.
- C2 (edges cases + preserved orphan/desc cases): `sitemap-membership.test.ts` edges cases + `ingest-recording.test.ts` replay, green on `3cb37a05f5`.
- C3 (three gaps + preflight stop + lower-tier path): `sitemap-membership.test.ts` gap cases + `seo-findings-ingest.test.ts` all_inlinks preflight case, green on `3cb37a05f5`.
- C4 (sole producer + docs): `seo-spider-subroutines.test.ts` + `ingest-recording.test.ts` attribution asserts, green on `3cb37a05f5`.
- C5 (paid capture + canonical dir replaced): `sitemap-edges-capture` green, `meta.json` records `source_revision: 161c60f36f`, replay tests green.

### Expectation corrections (wrong-expectation exception, `Test-Change` trailers in `3cb37a05f5`)

The new recording's plan wording tripped two looser-than-intended assertions; the criteria hold:

1. Orphan item heading "Sitemap orphan with zero inlinks: `/orphan/` (`sitemap-membership`, review-needed)" — the old assertion banned `/inlinks/i` on the heading; it now checks the item is not classified under the `inlinks` category marker. Evidence word "inlinks" is the fact itself.
2. The plan's `page-title` "Titles under 30 characters" item quotes the desc slugs with "too short"; the too-long/too-short filters now scope to `meta-description` items, matching the criterion (70-160 bounds on descriptions). `desc155/156/160/70` still emit no meta-description length item; `desc161/170/69` keep theirs.

## Defect found and fixed (plan D10a)

`spider-findings-ingest.md` had a blank line between the Bulk Exports header separator and first data row; `parseIngestRegistry` resets `header` on blank lines, so all four bulk rows (`links-inlinks`, `links-outlinks`, `redirects-3xx-inlinks`, `schema-values-input`) were never parsed — the full-tier `Links:All Inlinks` promise never checked. Fixed by removing the blank line; verified `check-ingest-input-completeness` exits 1 naming `all_inlinks.csv` on a g2b copy, and the drift/columns tests pass on all four newly-parsed rows.

## Known limitations

- `total_cost_usd` was `null` in `meta.json` (claude stdout result not captured by the tee; unchanged driver behavior).
- `modernmedicalfl-core-partial` recording predates the mapper; no `sitemap-membership` gap was asserted there (out of leaf scope; mapper behavior on absent link export proven deterministically).
- The replay assertions are structural (category, count, `source_file`), tolerant of model wording by design.
