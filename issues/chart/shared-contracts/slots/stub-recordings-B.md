# Stub recordings: blind position B

## 1. Pick, reason and cost

**D1. Start with the existing Wrangler fake and the reported D1 export/restore boundary.** First convert the Pages offline seam's advertised command surface: `--version`, `whoami --json`, `deploy`, `versions upload`, `versions deploy`, `versions view`, `deployments status`, and `delete`, including the flags the actual callers use. Capture successful answers and the report-driven failure conditions. Record the actual pinned `whoami --json` result even if it is rejection, then let satellite-deploy-truth choose its identity-check repair. Do not fabricate a successful answer or decide a pin bump here.

For fleet snapshot, capture `d1 export --remote --output ...` against an ordinary disposable database and one with the reported FTS5 schema, including the created SQL file or its absence. Capture the selected repair's export/import command sequence once the owning chart settles it, including `d1 execute --remote --file ...` for restoration. This is a dependency on that concrete repair, not permission to invent a workaround. Restore validity still requires a real restore test.

Use each consumer's actual pin. HEAD has Pages `4.54.0`, Workers `4.143.1`, and the Workers EmDash pin also `4.143.1`. Fleet launches the consumer repository's project-local binary, so its recording must identify the effective version and package/lock context rather than assume the Pages pin. Do not put systemd commands in this first pinned-tool corpus. Their inspected callers have no systemd pin, and their parser and service-execution failures belong to real host tests at emdash-fleet-unattended.

**D2. Keep one shared Wrangler corpus, owned with the test seam.** Proposed location: `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/recordings/wrangler/<exact-version>/<case>/`. Other Wrangler fakes use that corpus and the replay helper rather than copy answers into their own fixtures. The location follows the existing shared seam's owner. It does not add a production registry or move unrelated existing recordings.

Each case records argv as an array, relevant non-secret environment/configuration and invocation mode, real executable version, capture date, identity reference without credentials, scenario preconditions, exit code, separate stdout/stderr, and files written by the command. Store an explicit normalization map for temporary paths, IDs and timestamps. Preserve argument order, stream choice, error codes and consumed data structure. Correlated IDs must remain correlated across calls and output files. Do not retain tokens, presigned URLs, production data or raw private captures in committed artifacts.

Replay matches version, command/flags and selected scenario. An unmatched command or flag fails, rather than returning a generic success. Existing stateful controls can select cases and bind observed IDs, but cannot invent a provider response that is represented as recorded evidence. Kill injection and report scenarios remain test controls, clearly separate from captured tool answers.

**D3. Make a pin bump invalidate its consumers' recording coverage before merge.** Tests resolve the existing pin source, select that version's corpus and fail missing command/scenario coverage. The author changing the pin runs a project-local capture command for the affected corpus against the new executable and reviewed disposable targets, reviews normalization and semantic differences, and runs replay plus owning behavior tests. CI validates the committed corpus and pin match offline. It neither silently copies the old corpus under a new version nor runs credentialed captures automatically.

New command/flag use also needs a real case before its fake can pass. A remote service can change without a CLI bump, so recordings are evidence of a dated observation, not a permanent service guarantee. A failed owning live test also triggers refresh of the affected case. No new periodic job or arbitrary expiry interval is required by this fork.

Reason: failing on unsupported requests and missing version coverage prevents handwritten fake success from accumulating. Cost: real disposable targets, capture identities, cleanup and review on affected pin changes. Stateful transcripts need careful normalization. First-pass coverage must include every advertised branch of the existing seam, with remaining pinned fakes inventoried and assigned a finite migration boundary rather than hidden behind a permanent exception.

## 2. Rejected options

- **O1. Record only `--version` and identity success.** The fake can still accept unsupported deployment flags or return an impossible output shape for the same claimed version.
- **O2. Use one Wrangler version for all consumers.** Current pins differ. That would make at least one test corpus describe the wrong executable.
- **O3. Record stdout only.** Exit status, stderr and created files are part of the consumed command contract. Export can appear successful while producing no usable SQL.
- **O4. Rewrite or refresh recordings automatically during offline tests.** This can turn a regression into a new expected answer and requires identities unavailable to ordinary tests. A reviewed real capture precedes committed replay.
- **O5. Keep handwritten success as a fallback for unmatched requests.** This preserves the reported false-confidence mechanism. Missing coverage must fail.
- **O6. Record every fixture, API response and host tool.** Foreclosed by Taken 3a. This fork governs fakes of pinned outside tools. Ordinary business fixtures, internal helper mocks and unpinned systemd behavior have different evidence needs.
- **O7. Treat a recorded export/import success as a proven backup or restore.** A transcript cannot establish restored data, deployed application behavior, package-root selection or host scheduling. Those remain owning-chart real tests.

## 3. Evidence

All sources read 2026-10-10. Repository HEAD: `b7ff45e46e014d544e34291b40497e110682a078`.

- **E1 · operator · `issues/chart/shared-contracts/forks/systemic-structure.md`, Taken 3a; the brief's verbatim systems correction.** Report-driven conditions, recordings keyed to actual pins and owning real tests are binding. Scenarios-only and recordings for every fixture are foreclosed.
- **E2 · better-than-training · `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:1-15,76-85,158-160`; `self-test.test.ts:99-105`.** The seam claims Wrangler 4.54.0, accepts any command beginning `whoami`, and invents JSON success. Its self-test verifies the same fake. Exact flags and real failure results need independent evidence.
- **E3 · better-than-training · `.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt:1`; `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt:1`; `data/wrangler-emdash-version.txt:1` under Workers; Workers `scripts/deploy-core.ts:139`.** Pages and Workers pins differ at HEAD, and runtime selects the appropriate Workers pin. A corpus keyed only to the seam's hardcoded version cannot cover them all.
- **E4 · better-than-training · Workers `scripts/libraries/wrangler-runner.ts:19-21,34-56,139-145`; fleet `scripts/run-restore-drill.ts:338-339`.** Execution uses the project-local binary and separate streams. Export checks that the output file exists. Recordings must include invocation context and file effects, not just displayed text.
- **E5 · better-than-training · fleet `scripts/backup-site.ts:141-149`; `test/restore-drill.test.ts:154-157`.** Backup performs a full remote export. The restore fake merely reads the supplied SQL and returns success, which cannot establish that D1 accepted or restored it.
- **E6 · better-than-training · [Cloudflare D1 import/export documentation](https://developers.cloudflare.com/d1/best-practices/import-export-data/), updated 2026-04-21, read 2026-10-10.** Cloudflare documents that export does not support databases containing virtual tables and that export blocks other requests. This selects a necessary real failure case. It does not prove a proposed repair works with the pinned executable or justify deleting live virtual tables.
- **E7 · better-than-training · fleet `scripts/run-schedule-install.ts:57,79,114-125`.** Unit rendering embeds execution paths; installation uses loginctl and systemctl to reload, enable and start units. Replayed command text cannot prove systemd parsing or successful invocation of those rendered paths.
- **E8 · better-than-training · `issues/chart/satellite-deploy-truth/forks/whoami-replacement.md`, Findings.** The owning fork still calls for a pinned-version probe and has not settled the identity-check replacement. Recordings must retain this uncertainty rather than assume the fake's answer is real.

No real CLI/provider capture was performed for these notes. Required version-specific captures and cleanup remain pending with the implementation owner and owning charts. Documentation and inspected fake code do not substitute for them.

## 4. Pitfalls and what removes each

- **R1. A pin bump leaves old fake answers passing.** Resolve the consumer's real pin, reject missing version coverage and require capture provenance for the new corpus. A renamed directory alone is insufficient evidence.
- **R2. Broad command matching accepts unsupported flags.** Match the captured argv structure, allowing only declared dynamic-value substitutions. Unsupported requests fail and identify the missing case.
- **R3. Normalization destroys the behavior being tested.** Limit replacements to declared variable fields, preserve stream/exit semantics and ID relationships, and replay through the actual consuming parser. Review the real capture-to-committed-case transformation.
- **R4. Export replay loses file effects or assumes FTS5 works.** Record file outputs and the FTS5 failure case. The owning repair test must demonstrate successful restoration, including required FTS behavior, rather than compare fake call lists alone.
- **R5. Captures expose credentials or mutate production targets.** Capture only reviewed disposable scenarios, normalize private fields before saving, record cleanup and stop on leftover resources. Do not invoke captures automatically from ordinary tests.
- **R6. A provider changes under an unchanged CLI pin.** Retain date and scenario context, keep owning real tests, and refresh affected cases when their observations differ. A recording is not a substitute for current operational proof.
- **R7. Systemd defects are incorrectly marked solved by recordings.** Keep parser and real service-invocation tests at emdash-fleet-unattended, including the reported path conditions. Do not add a systemd pin merely to fit this mechanism.

## 5. Questions the fork does not ask

- **Q1. What exact package version is the fleet capture tied to?** Resolve the disposable consumer repository's binary and lock before capture. Its runner currently uses that context rather than a fleet-owned pin file.
- **Q2. What finite inventory defines completion beyond the first corpus?** Recommend all existing pinned-tool fake branches identified during migration, with their consumers and owners recorded. New fake requests fail immediately after conversion. This is not a requirement to record every fixture.
- **Q3. Who supplies capture identities and disposable targets?** The implementation and owning charts need named owners, scoped target permissions and checked cleanup before live capture. No identity availability is established by these notes.
- **Q4. Which export/import sequence does fleet snapshot choose?** Capture the supported repair only after its owning fork settles and proves it. The shared corpus must not choose the backup strategy indirectly.
