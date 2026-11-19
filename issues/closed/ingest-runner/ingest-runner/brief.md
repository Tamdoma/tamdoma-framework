# Brief: ingest-runner

## What

New `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts --manifest-path <path> --findings-path <path>` replaces `subroutines/validation/spider-findings-ingest.md` Process steps 2 to 10 with one command:

- It writes the pack to `--findings-path`, which the subroutine command passes as `[deliverable_dir]/findings.json`, never beside the manifest. Both mappers get the same path. (B,C,D,E)
- It spawns `check-ingest-input-completeness.ts` first. At full tier, on exit 1 it prints the incomplete report verbatim, writes no `findings.json` and exits non-zero. On exit 2 it reports and exits non-zero. Below full tier the preflight passes by design and missing exports become `data_not_available` findings, as today. (B,D,E)
- It then discovers exports and runs every registry handler in registry order, reading patterns, selectors and columns only through `scripts/lib/ingest-registry.ts`. `sitemaps` and `schema-values-input` are recognized rows that emit nothing and are never a gap target, and `sitemaps`' Output Categories cell becomes `none`. (C,E) PageSpeed and schema-values facts come from the run's JSON artifacts. Discovery Rule 8 (`unrecognized-export`), `## Conditional Handler Rules`, the structured-data gating paragraph after Process step 10, `security`'s missing-header-column gap and `content`'s empty `unavailable_columns` rule are carried by the script, and the two table-only rules move into `## Conditional Handler Rules` before `Extraction Notes` is cut. (C,D)
- Handlers emit literal facts only: cell values, lengths, counts and duplicates by exact value. No handler emits a judgment such as placeholder text, thin content, dead-end candidates or obvious AMP patterns.
- It writes a root object with exactly `provenance` (with `target_host`) and `findings`. Each finding carries `handler`, `category`, `source_file`, `evidence` and the Finding Shapes fields, and no `id`. It then runs `build-page-inventory.ts` and `map-sitemap-membership.ts` through their exported functions, which add `page_inventory` and `sitemap_membership`.
- The same input gives byte-identical output.

Prose changes in the same leaf:
- `spider-findings-ingest.md`: Process steps 2 to 10 become the one command. The registry's `Extraction Notes` column is cut. `### Saved Reports` gains `Required Columns` and `Optional Columns`, and `structured-data-detail`'s columns move there. The Output section names the root keys and points at `docs/consumer-design-notes.md` as the one shape definition. The stale "`Internal:All` `Inlinks` is 0" orphan wording in the `sitemaps` row and the Sitemap membership section is replaced by a pointer to the mapper's `sitemap_only_orphan` fact.
- `spider-findings-triage.md`: the two `sitemap-membership` orphan rows name the mapper's fact instead of the old rule. Judgment notes the ingest no longer emits move into triage's own reading.
- `docs/consumer-design-notes.md` Provenance and Finding Schema sections state the root keys and that findings carry no `id`.
- Prose pins in `integrations/tests/seo-spider-subroutines.test.ts` and `test/seo-findings-ingest.test.ts` that the edits break are rewritten to assert the property each guards, or deleted with the reason and the test that still catches the failure named (4a).
- `test/ingest-recording.test.ts` header comment says the recordings are triage and stop-behavior evidence taken under the earlier instructions, and that a re-record needs an operator grant.

## Why

Tamdoma/tamdoma-framework#701: Process steps 3 to 8 ask the agent to run about 28 registry handlers, so every seo-analysis run writes, repairs and deletes its own ingest script. The committed recordings show packs that disagree in envelope and ids, so two runs over the same crawl are not comparable, and each run pays for the rewrite.

## Done-criteria

1. Running the script on each committed bundle (`modernmedicalfl-g2b-full`, `triage-rule-edges`, `internal-all-robert`), with the pack written to a folder apart from the crawl, gives findings from every handler except `sitemap-membership` and `page-inventory` that match values computed from the raw CSV cells and run artifacts, `provenance.target_host` taken from `manifest.site`, and byte-identical files on two runs. (B)
2. The script exits non-zero naming the row when a parsed registry row has no handler or recognized no-op in the script, or when a script handler other than the two mappers has no registry row, so the table and the code cannot drift apart. (C,E)
3. On a full-tier bundle missing a required export the script prints the preflight's incomplete report, writes no `findings.json` and exits non-zero. A core-tier bundle missing the same export writes the pack with a `data_not_available` finding naming it. (B,D,E)
4. `select-technical-pack.ts` accepts the script's output for a committed bundle (reads `provenance.target_host`, records the sha256), and `service-page-coverage.ts` reads its `page_inventory`.
5. No finding carries a judgment verdict (placeholder text, thin content, dead-end candidate, AMP pattern) as a category or evidence field, and no finding carries `id`. A planted title cell holding placeholder words appears only as its literal value. (B)
6. `parseIngestRegistry` returns `structured-data-detail`'s required and optional columns after `Extraction Notes` is cut.
7. The ingest instructions name the script as the one ingest step, and neither the ingest nor the triage instructions state an orphan rule of their own.
