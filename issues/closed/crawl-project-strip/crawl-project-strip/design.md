# Design: crawl-project-strip

## Binding decisions, verbatim

From issues/chart/held-files/forks/crawl-project-file.md, Taken (A's picks under full autopilot, 2026-11-18, not operator words):

A's picks under full autopilot, not operator words: `1a 2a`.

- 1a: decided by signpost 1a's harm-and-speed rule and the operator values of speed and simplicity: provable now with the fake runtime, no grant wait, and it removes the file on every local path. Binding pitfall removers: stage both downloads under `.temp/`, strip `*.seospider` and `*.dbseospider` there, move into `raw/`, write the manifest after; remove the `.seospider` branch of `classifyFileEntry`; delete the scratch folder on success and failure; `--save-crawl` and the remote script unchanged. Rejected 1b (live-crawl grant wait), 1c (does not drain held files, bytes stay). Standing dissent: C keeps a managed `.gitignore` line.
- 2a: decided by signpost 5a. README names the move-out recovery and the committed-blob case. Rejected 2b. No dissent.
- Proof: the existing fake runtime in `integrations/tests/seo-spider*.test.ts`, synthetic domain; no VPS call.
- Final-shape check, 2026-11-18 (slots/final-check-{B,C,D,E}.md): all accept with corrections, adopted as binding (peer findings refining the pick, no new mechanism):
  - K1 (C, E): the scratch folder is `path.join(repoRoot(), '.temp', 'seo-spider', ...)`, never cwd-relative or `os.tmpdir()`, so the move into `seo/` stays on one filesystem; a rename across devices fails loudly (D).
  - K2 (C, D, E): the reuse scratch keeps the basename `.staging-<runId>` (the fake at `integrations/tests/seo-spider.test.ts:161` derives the run id from it), and the fresh path stages under a folder named by its run id; the fresh path stages `provenance.json` too (D).
  - K3 (B, D): one cleanup removes the scratch folder on success and on every thrown error, on both paths; the provenance comparison still runs before the old `raw/` is touched, and a failed move leaves the prior `raw/` intact. A killed process can leave scratch under `.temp/`, which is ignored and blocklisted.
  - K4 (D, E): `classifyFileEntry` loses only the `.seospider` alternative; `.crawl` and `.srp` keep `type: report`. `.dbseospider` is in the strip only.
  - K5 (B): every non-project file the server returns is kept, not only CSVs (nested folders such as `page_source/` included).

Chosen option's drawing (1a column is this leaf's shape):

```text
1a                          1b
VPS crawl/ (+project)       VPS crawl/ (no project)
  | scp                       | scp
.temp/<run>/ drop project   .temp/<run>/ drop project
  | move                      | move
seo/.../raw/ (exports only) seo/.../raw/ (exports only)
```

Excluded binding decisions: forks/held-print-shape.md (the grouped held print) belongs to leaf held-print-summary.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: a bug fix in the integration's download step. Criterion 1 is the red-first reproduction of #698 through the existing fake runtime (`integrations/tests/seo-spider*.test.ts`), which is the repo's own test runtime, not machinery; criterion 3 is the consequential failure case. No live crawl, VPS call or paid call: the Screaming Frog command and remote script are unchanged, so no outside operation changes. Fixtures use synthetic domains and small synthetic project files, never a real project (a real one can embed machine and licence configuration, `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/PROVENANCE.md`). The flag test in `integrations/tests/seo-spider-shared.test.ts` that pins `--save-crawl` stays valid.

Correction 2026-11-18, A's, adopting the leaf review (slots/leaf-review-{B,C,D,E}.md), binding for 1a:
- The scratch root is `path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')`, the integration runner's existing per-integration scratch convention (`integrations/_runner.ts`) (D), with one parent private to each pull so two pulls never share or clean each other's scratch (B).
- K1's "stays on one filesystem" is corrected: both paths sit under the repo root but a separate mount is not ruled out (`shared.ts` artifact-root resolution); a cross-device rename must refuse loudly without losing the run's prior `raw/` (B, E). Today the reuse path removes the old `raw/` before renaming, so that order changes (E).
- The strip walks the downloaded `crawl/` tree recursively; `collectManifestFiles` stays a top-level listing (B, E).

## Leaf architecture

- Owned: `integrations/seo-spider/shared.ts` (`executeCrawlAndFetch`, which owns today's staging cleanup, `runRemoteCrawl`, `stageSkippedRun`, `classifyFileEntry`) (C); `integrations/seo-spider/README.md` "Where Crawl Results Go"; `integrations/tests/seo-spider.test.ts` and `seo-spider-shared.test.ts` cases for the criteria; the existing provenance-mismatch case's no-staging assertion (it reads `seo/<site>/crawls/` today) moves to the scratch root, or it passes without checking anything (D, B).
- Interfaces: scratch root `path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')` (`repoRoot` in `shared.ts`), one private parent per pull (D, B); `.temp/` is gitignored (`.gitignore`) and on the step-commit blocklist (`.claude/hooks/infrastructure/step-baseline.ts` `BLOCKLIST_PATTERNS`), so a scratch folder left by a killed process can be neither committed nor held. The reuse scratch keeps the basename `.staging-<runId>`; the fake download (`fakeRunDownload` in `integrations/tests/seo-spider.test.ts`) derives the provenance run id from that basename, and the fresh path's scratch folder is named by its run id for the same reason.
- State changed and its consumers: `raw/` no longer holds project files, and `manifest.json` `files` no longer lists them. Consumers: `summarizeCrawl` and `collectManifestFiles` (sole caller chain of `classifyFileEntry`); `computeStructuredDataExtraction` (reads `raw/` structured-data CSVs after the move, unaffected by the strip) and `loadLatestManifest` (`shared.ts`, `commands/project.ts`); ingest (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, which reads the manifest and CSVs and treats an unknown listed file as `unrecognized-export`); the technical-SEO scripts that read preserved raw exports and the manifest: `check-ingest-input-completeness.ts` `main`, `build-page-inventory.ts` `resolveInternalExport`/`buildPageInventory`, `map-sitemap-membership.ts` `resolveExport`, `build-redirect-inventory.ts` `readCrawlManifest`/`resolveInternalExport`, `extract-schema-values.ts` `readManifest`; and `integrations/pagespeed/shared.ts` `listEligibleUrls`. (B, C, D) No reader of project bytes exists (grep by slots A to E, 2026-11-18).
- Open for the plan: how the move into `raw/` keeps the prior `raw/` intact when the move fails; how criterion 3's failed-move case makes the move fail (the fake runtime hooks only SSH and SCP, so the case makes the destination unusable or injects at the move); whether the cleanup is one `finally` around both paths or a helper they share. (B, C, E)
- Exclusions: the Screaming Frog command and remote script (`--save-crawl` stays); VPS run-folder cleanup (Off route); `.gitignore` (rejected 1c); historical fixture manifests that list `crawl.seospider` (`.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/manifest.json`) stay untouched; consumer repos are never written.
