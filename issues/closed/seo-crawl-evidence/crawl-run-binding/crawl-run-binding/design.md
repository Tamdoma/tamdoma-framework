# Design: crawl-run-binding

## Binding decisions, verbatim

### Run binding (issues/chart/seo-crawl-evidence/forks/run-binding.md)
Operator 2026-10-13: "3a". 3a: each pull crawls into its own output folder named with a run id the integration chooses, and downloads exactly that folder. No newest-folder pick. A provenance record written beside the crawl at crawl time names the profile and its digest, the Screaming Frog version and the times. `--skip-crawl` must name a prior run id and carries that run's original record, never today's arguments.
Foreclosed: keeping the newest-folder pick, and C's minimum of only refusing `enabled` on skip-crawl.

### Excluded here
- Schema capture 1a (approved profile, upload, `structured_data_extraction`): owned by schema-capture. This leaf records whatever `--config` the call gives and its digest, and never sets `structured_data_extraction`. It creates the empty `profile\` folder that schema-capture uploads into. (A,C)
- Page speed 4a, 5a, 6a, 7a: owned by page-speed-collect and page-speed-ranking.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here:
- Proof is the cheapest test at the real boundary: the existing fake `runtime` in `integrations/tests/seo-spider.test.ts` (pull artifact test `:548-598`, skip-crawl test `:600`) proves command shape, folder choice and manifest content. The one real pull (criterion 7) proves what no fake can: the VPS accepts the run layout, the version read works on the installed build, and `provenance.json` comes back with the download. (A)
- This leaf changes an outside call (the crawl command and the version read), so it runs one real call and re-records nothing else. The mdconsultingny crawl fixture (`.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/`) is left to schema-capture.
- A bug-style change (newest-folder pick) shows a test with an unrelated newer folder failing before and passing after.
- One provenance contract: one schema in `shared.ts` parses `provenance.json` at the download boundary. The manifest writer and every reader use the parsed type. (A,B)
- No machinery is built. The fake runtime already exists.

## Leaf architecture

### Owned surfaces
- `integrations/seo-spider/shared.ts`: `executeCrawlAndFetch` (`:628-722`), `buildScreamingFrogCommand` (`:478-512`), `findLatestRemoteCrawlDir` (`:296-318`, removed), `readSfVersion` (`:283-294`), the doctor version step (`:1017-1030`), `moveIntoRaw` (`:270`), `writeManifest` (`:580-613`), `loadLatestManifest` (`:724-747`) if it parses manifest fields. (A,C)
- `integrations/seo-spider/commands/pull.ts`: `--skip-crawl` becomes `--skip-crawl <run-id>` (string). A bare flag parses as `true` (`integrations/_runner.ts:35-38`) and is refused. `commands/resolve.ts:13` keeps `skipCrawl` false. (A,C)
- `integrations/tests/seo-spider.test.ts`, `seo-spider-shared.test.ts`.
- `integrations/seo-spider/README.md` (`:38`) and `docs/` lines that describe `--skip-crawl` or the output folder.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`: Discovery Rules (`:58-62`) and a new empty `### Run Artifacts` registry table. (A,B,C)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:55`: the evidence rule. (A,B,C)

### Interfaces
- Run id: `<UTC timestamp YYYY-MM-DDTHH-MM-SSZ>-<8 lowercase hex random>`, for example `2026-10-13T08-15-02Z-3fa9c2d1`. Chosen once per pull by the integration, never by the caller (except `--skip-crawl`).
- Remote layout, proved 2026-10-13 (schema-capture fork, production layout proof): (A,B,C)
  ```
  <default_output_dir>\<site-slug>\<run-id>\
    crawl\            --output-folder, created before the crawl
    profile\          created empty here, filled by schema-capture
    provenance.json   written after the crawl exits 0
  ```
  The CLI exits 1 when `--output-folder` does not exist, so both folders are created with `New-Item -ItemType Directory -Force` in the crawl's SSH call.
- Crawl command: today's flags minus `--timestamped-output`, with `--output-folder <run>\crawl`.
- `provenance.json` (UTF-8 JSON, written on the VPS after the crawl exits 0, before download): (A,B,C)
  ```json
  {"run_id": "...", "site": "https://...", "crawl_start": "...", "crawl_end": "...",
   "sf_version": "24.3", "config_profile": "technical-audit-v1" | null,
   "config_sha256": "<64 hex lowercase>" | null, "export_tier": "full",
   "auth_config": "<name>" | null}
  ```
  `config_sha256` is `Get-FileHash -Algorithm SHA256` of the exact file passed to `--config`, read on the VPS. `sf_version` is `(Get-Item <sf_cli_path>).VersionInfo.ProductVersion` (proved: `24.3`). The `--version` probe is removed from both the pull and doctor, because build 24.3 does not support it. (A,C)
- Download, in order: (A,C)
  1. Create the local run folder `<site artifact root>/crawls/<run-id>/` (for `--skip-crawl`, the staging folder instead).
  2. `scpDownload` of the remote `<run>\crawl` folder into it. `scp -r` (`shared.ts:425-440`) lands it as a `crawl/` subfolder.
  3. Rename `crawl/` to `raw/`.
  4. `scpDownload` of the single file `<run>\provenance.json` into the same folder.
  `profile\` is never downloaded. `moveIntoRaw` is removed with its call. The fake-runtime tests assert this sequence.
- Manifest: adds `run_id` and `config_sha256`. All nine provenance values come from the parsed `provenance.json`, never from the current call. Existing field names stay. The manifest file inventory lists `raw/` files only. `latest.json` keeps `{path, timestamp}` with `path` `crawls/<run-id>`. (A,B)
- `--skip-crawl <run-id>`: a non-string value throws `--skip-crawl requires a run id: --skip-crawl <run-id>` before any SSH call. Then checks that `<site root>\<run-id>\provenance.json` exists on the VPS. Missing folder or record: throw naming the run id and the remote path, with no download. Otherwise downloads into a staging folder `<crawls>/.staging-<run-id>/`, parses its provenance, and compares it with an existing local `provenance.json` for the same run id. Different: throw naming both and delete only the staging folder. Same or absent: replace `raw/`, `provenance.json` and `manifest.json` of the local run folder and keep its other files (later `schema-values.json`, `pagespeed.json`, `pagespeed-ranked.json`). (A,B)
- Ingest discovery (`spider-findings-ingest.md:58-62`): step 4 gains "Read each crawl-root file listed in the Run Artifacts table. A listed file that is absent follows its row's conditional rule." Root `provenance.json` and `manifest.json` are run metadata, never handler candidates. The `### Run Artifacts` table has columns Handler, File, Shape, Output Categories, Extraction Notes, and no rows here. (A,B,C)
- Triage `:55`: "Severity and fixability must be traceable to evidence already present in `findings.json`, from the bound run's CSV exports or the JSON files in ingest's Run Artifacts table." (A,B,C)
- `structured_data_extraction` stays as today (`'not_captured'`, `:690`). schema-capture owns it.

### Live run
- Identity: the SSH key at `SEO_SPIDER_SSH_KEY_PATH`, user `SEO_SPIDER_SSH_USER`, host `SEO_SPIDER_SSH_HOST` in framework `.env` (`seo-spider doctor` passes, 2026-10-13).
- Shared resource: the one Screaming Frog install on the VPS, also used by colleagues over RDP and by the other leaves of this chart. Before each crawl the leaf takes the chart's crawl lock: `New-Item -ItemType Directory C:\data\crawls\mdconsultingny-com\.seo-crawl-evidence-lock -ErrorAction Stop`, which fails when the folder exists, so two leaves can never both hold it. The holder writes `holder.txt` (leaf slug, run id, UTC time) inside and removes the lock folder after the crawl and its cleanup, on success and failure. A leaf finding the lock waits and retries every 60 s. A lock older than 2 hours is reported to the operator, never broken. Every crawl of this chart, including example.com, takes this one lock. The `ScreamingFrogSEOSpiderCli` process check stays as a diagnostic only. A colleague's GUI or CLI use is not detected, and that contention is accepted: the door's proof crawls on 2026-10-13 ran on the shared install without a conflict. (A,B,C)
- Cleanup: `Remove-Item -Recurse -Force <run folder>` then `Test-Path` must be False. Instance data: see the readiness grant. A failed delete is a blocker recorded with the path and error. (A,B)

### Exclusions
- No change to export tiers, triage severity rows or `whole-skill-crawl.md`. (A)
- No cleanup of older remote crawls made before this leaf. They stay as today.
