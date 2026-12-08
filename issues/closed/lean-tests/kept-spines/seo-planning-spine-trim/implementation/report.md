# seo-planning-spine-trim implementation report

Base: `4726897681aa0f3478a50fa189bd500543b011eb`.
Final head: `a49ee6fc519c9b4b6bfefd02f2a7ca7f0b186187`.

The spine has 147 cases, down from 206. IA fixtures are 692 files / 11,219,522 bytes, down from the base's 928 files / 69,480,732 bytes. Keyword-intent remains 9 files, reduced from 788,006 to 196,206 bytes. Scope is the owned spine and two fixture folders. No product script, package command, stamp or protected capture input changed. No permanent test file was added.

Repair commits:

- `efec81ebdb`: F2 / A-F1 restores D6's AREA_SECTION_MISSING refusal through real assembly and the gate.
- `88fbe680cb`: F3 folds saved-read byte preservation into rpf-c1 as D3 requires.
- `a49ee6fc51`: F4 removes ten unread exact fixture copies, retaining their consumed originals.

F1's missing proof records are supplied below. The earlier unlogged mutation/batch narrative is superseded by these kept runs. All proofs are local and free, with real scripts over committed recordings. Zero paid sessions or external mutations occurred. Temporary mutation experiments used an isolated worktree overlaid with the final spine/fixtures; each restored its input bytes before the next experiment.

## T1 — Deliberate breaks

Every experiment runs the complete 147-case spine, with no case filters or skips. Exact mutations, commands, full failing case identities and log citations are in [plant-evidence.md](plant-evidence.md) and its per-plant JUnit XMLs. Each log was read with `akrogon log`.

| Plan plant | Deliberate break | Failing cases | Kept log |
|---|---|---:|---|
| P1 | Wrong Buffalo business-info place_id | 3 | check-repair-plant-P1-1796413275169-804381.log |
| P2 | Remove ant control rows from Buffalo keyword-ideas | 16 | check-repair-plant-P2-1796413293928-828237.log |
| P3 | Invalid saved-read key | 70 | check-repair-plant-P3-1796413305504-838247.log |
| P4 | Wrong IA page-plan keyword | 1 | check-repair-plant-P4-1796413325730-844262.log |
| P5 | Flip a digest's usable flag | 12 | check-repair-plant-P5-1796413345406-854639.log |
| P6 | Change a recorded sidecar section brief | 12 | check-repair-plant-P6-1796413366234-865575.log |
| P7 | Remove an SEO Quick Reference data row | 15 | check-repair-plant-P7-1796413385641-878064.log |
| P8 | Remove an e2e-c2 unit-spec input before carry | 1 | check-repair-plant-P8-1796413405466-887921.log |

These cover the D12 stage outcomes. Existing refusal matrices construct their invalid copies on every green run; their named families and applicable no-write checks are mapped in plant-evidence.md. The restored AREA_SECTION_MISSING and saved-read byte-preservation checks also have old-test-green / corrected-test-red / original-product-green runs, recorded under F2/F3 in review-B.md. No model choice is judged by these mutations.

`check repair-plants-restored-green: 0 implementation/check-repair-plants-restored-green-1796413526884-977081.log`: **147 pass / 0 fail / 11,105 expects**, 20.69 seconds. Individual mutation runs took 11–25 seconds. The independent current-branch final run below has the same result.

## T2 — Every original case accounted for

Before: `t2-before.xml`, 206 passing cases, zero skips, kept log `check-t2-before-1796397413161-1541192.log` (28.43 s). Final: `t2-final.xml`, **147 pass / 0 fail / 11,105 expects**, zero skips, `check repair-t2-final: 0 implementation/check-repair-t2-final-1796413178785-775155.log` (19.95 s).

[t2-ledger.md](t2-ledger.md) lists every original case with its final disposition and existing decision. 135 names remain identical. 71 original identities are removed or renamed, and 12 final identities are new or renamed, including the seven validator cases and the restored area refusal. The saved-read comparison is folded into its existing case. The ledger corrects the two false initial drop/fold claims. The initial 146-case t2-after.xml remains identifiable as the earlier artifact.

## T3 — Fixture deletion comparison

[reader-comparison.md](reader-comparison.md) records per-reader cases and expects. The original fixture tree at 4726897681 and final fixtures both use the same repaired spine and unchanged cross-reader tests. Both run **729 passing cases / 0 failures / 16,212 expects** across 19 files, with identical per-case status and assertion counts. All D13 readers run, including business-record-lane, validate-handoff-schema and the N1-waiting audit-live-site readers.

- `check repair-readers-before: 0 implementation/check-repair-readers-before-1796413042493-704138.log`, 35.40 s.
- `check repair-readers-final: 0 implementation/check-repair-readers-final-1796413111486-730045.log`, 40.55 s.
- `check repair-reader-comparison-normalized: 0 implementation/check-repair-reader-comparison-normalized-1796413158617-775065.log` compares their JUnit artifacts. Only absolute checkout prefixes are normalized.

Command: `bun test --timeout=30000 --isolate --reporter=junit --reporter-outfile=<artifact>` followed by the D13 reader paths. The audit-live-site directory expands to its seven test files. The configured dependency setup runs first. No reader is edited, filtered or disabled.

`check repair-answer-equality: 0 implementation/check-repair-answer-equality-1796413092193-740329.log`: real cut-ideas.ts and build-phrases.ts produce byte-identical candidates.yaml, volume-tasks.json and phrases.yaml on original/final answers for all three cases. Exact CLI arguments and nine output hashes are retained. The trim removes unread rows/fields while preserving the bid/monthly fields the consumer's distinct-row sums use.

The ten F4 copies under wireframes/{national,ecommerce}/run/.../evidence/<case>/ had no reader and duplicated the consumed evidence/<case> originals. Their removal saves 36,665 bytes and the comparison above stays unchanged. Remaining duplicated paths read by a test or capture are retained.

Final inventory: `check repair-final-audit: 0 implementation/check-repair-final-audit-1796413426075-910864.log`. Only recordings/locations-ads-us.json exceeds 512 KiB, at 526,929 bytes. It is the shared-rule exception with waiting reader business-record-lane and reader trust-facts. It is not claimed as a protected capture-seo-planning input.

## T4 — Protected bytes

The final audit's diff from planning base a68771f027 is empty over these protected paths:

- All six scripts in fixtures/ia-spine/scripts/.
- buffalo/business/, buffalo/office-coordinates.yaml and wireframes/buffalo/inputs/.
- national/business/, ecommerce/business/, evidence/national/scope.yaml and evidence/ecommerce/scope.yaml.
- wireframes/{buffalo,national,ecommerce}/run/deliverables/architecture/wireframes/.
- Imported capture helpers fixtures/client-voice-spine/scripts/capture-shared.ts and .claude/workflow/scripts/lib/satellite-replay-consumer.ts.

Stage-7 checks pass for all three recordings in the final spine. The paid capture driver is not executed.

## T5 — Stamps and current validators

[provenance-audit.md](provenance-audit.md) lists the 25 IA meta.json stamps and the keyword-intent stamp individually. Model recordings have their model, revision, date and command. The seven service stamps have source-bearing command, revision and date. A `command` key is a capture command and service stamps need no model. No stamp is patched.

Report-only gaps: locations-ads-us.json has no separate prescribed stamp, although the fixture README records source/date. The six plan-units-before national/ecommerce files have no separate stamp; the existing spine comment supplies revision 682e96b9e but not capture date/command/model. Standalone prep validators are absent for vendor-answer shapes, IA/navigation/log prose and handoff/session records. Cards/sidecars use the existing assembly readers and equality replay. Keyword-intent has its unchanged reader outside the spine-start scope. No validator is built.

Tamper captures prove the first describe's seven validator families fail: business invalid office_type, reads unknown key (P3), groups unknown key, page-plan unknown key, evidence unknown key, prep scope unknown key, and missing SEO output row (P7). Each full run completes all 147 cases. Exact failing validator names and kept logs are in plant-evidence.md.

The initial GBP unknown-root-key probe fails equality but not the permissive business parser, so it is not counted as validator proof. The invalid-enum retry supplies that proof. One capture was interrupted before completion, excluded, and recovered before retry in cleared-a9c4852b-6f5f-43c6-9481-ccda378da19b.md.

## Final checks

`akrogon verify` on a49ee6fc519c9b4b6bfefd02f2a7ca7f0b186187 is **green**. Configured setup and cheap commands exit 0. Cheap log: implementation/check-cheap-1796413485467-921510.log, about 39 seconds. No merge_checks command is run by a seat. No outstanding Fix or operator action remains.
