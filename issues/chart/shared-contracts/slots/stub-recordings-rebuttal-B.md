# Stub recordings rebuttal B

Disagreements with `stub-recordings-merged.md`, read 2026-10-10. Evidence comes from B's prior inspection on that date. No additional files read for this rebuttal.

## R1. Importing the Workers runner does not establish fleet's executable version

X4 cannot resolve fleet's version context by choosing the Workers corpus alone. The imported runner launches the consumer repository's `node_modules/.bin/wrangler`, and restore launches another binary from the restored worktree. The effective version must match the selected corpus in both contexts. Recording export on 4.143.1 is sufficient only after that version is established as the supported fleet execution contract. Otherwise the recording describes a different executable from the one fleet actually uses.

Evidence: better-than-training, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:19-21,34-41`; `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:338-339`. Both resolve the executable from the supplied project root. Inspected 2026-10-10.

## R2. Moving export-raw.sql does not turn it into a recording

X1 proposes moving fleet's existing SQL fixture into the Workers recording directory. Retain it as a business fixture unless its real capture provenance is established. A recording of `d1 export` must include the actual command result and produced SQL from the declared real scenario. Relocating or normalizing an existing fixture cannot supply that evidence. Replace the fixture's use as a claimed provider answer only after the required capture, without assuming its current contents represent a supported export.

Evidence: better-than-training, `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts:14,107,154-157` loads `export-raw.sql`, seeds it into fake storage, then makes fake import succeed by reading the file. `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts:148` performs the actual remote export. Inspected 2026-10-10.

## R3. A CLI pin does not make a remote-service answer permanently current

X5's claim that a recording is true for its pin forever confuses a historical observation with a current service guarantee. The CLI invokes a remote service whose behavior can change without changing the executable. Preserve the dated recording, but refresh affected cases when owning live tests observe different behavior. This needs no arbitrary expiry period or new scheduled job.

Evidence: better-than-training, fleet `scripts/backup-site.ts:148` explicitly uses `--remote`. [Cloudflare D1 import/export documentation](https://developers.cloudflare.com/d1/best-practices/import-export-data/), updated 2026-04-21 and read 2026-10-10, documents service restrictions on virtual-table export. Its current restriction is evidence about D1, not a guarantee attached forever to one Wrangler release.

## R4. The first-pass completion boundary omits existing fake branches

M2 can describe capture order, but must not define completion as only identity, export and parsed deployment output. The existing seam also fakes `delete`, and its permissive command recognition needs coverage for the flags actual callers use. Fleet's fake `d1 execute` success is another reported false-confidence boundary. Include all advertised branches of the converted seam, including cleanup, and capture the owning snapshot repair's selected import sequence once settled. Unsupported or not-yet-recorded branches must fail rather than remain handwritten outside the initial set.

Evidence: better-than-training, `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:3-5,80-85` advertises and recognizes delete alongside deployment commands. `test/offline-cloudflare/self-test.test.ts:179-184` exercises it. Fleet `test/restore-drill.test.ts:154-157` returns success for import without executing SQL against D1. Inspected 2026-10-10.
