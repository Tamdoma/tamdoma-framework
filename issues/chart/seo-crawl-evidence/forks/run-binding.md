# Run binding

## Question
Q3. What binds the downloaded crawl folder, and the profile that produced it, to this pull invocation?

### Carries
- [schema-capture](schema-capture.md) Taken 1a: `enabled` is earned per run, so a wrong folder would create false capture evidence.
- Moved from Fog (moved here from audit-dispatch-contracts by operator 4a, 2026-10-12).

## Findings
- The pull downloads the remote folder with the newest `LastWriteTimeUtc` under the site root (`integrations/seo-spider/shared.ts:296-318`, `:673`). A leftover or concurrent crawl can be picked (B,C).
- `--skip-crawl` reuses that folder but writes today's profile name into the manifest (`shared.ts:642`, `:699`) (B,C).
- B: use an output root owned by the invocation, find the vendor's timestamp folder only inside it, and carry a skipped run's original provenance. C: at minimum refuse `enabled` on skip-crawl and on any folder this run didn't create.

## Taken
Operator 2026-10-13: "3a". 3a: each pull crawls into its own output folder named with a run id the integration chooses, and downloads exactly that folder. No newest-folder pick. A provenance record written beside the crawl at crawl time names the profile and its digest, the Screaming Frog version and the times. `--skip-crawl` must name a prior run id and carries that run's original record, never today's arguments.

## Proof, 2026-10-13, crawl lock
- Identity: SSH as `adwinistrator` with `SEO_SPIDER_SSH_KEY_PATH`, Windows PowerShell on the crawl VPS.
- `New-Item -ItemType Directory C:\data\crawls\mdconsultingny-com\.seo-crawl-evidence-lock -ErrorAction Stop` succeeded, `holder.txt` written. A second identical call threw `IOException`. `Remove-Item -Recurse -Force` then `Test-Path` False.
- Limits: two calls from one session, not two racing sessions. Directory creation is atomic on NTFS, which is what the lock relies on.
