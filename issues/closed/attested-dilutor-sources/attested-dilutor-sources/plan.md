# Plan: attested-dilutor-sources

Slot A, plan.synthesis, 2026-11-19. Worktree `/home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources`, base `6e5e75854`.

## Read first

- `brief.md`, `design.md` (this folder)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1090-1240` (probe, `DilutorOutcome`, `checkDilutorLiveness`), `:340-345` (`nowIso`), `:363-376` (`auditContract`), `:408-416` (`runNamedCheck`), `:105-135` (`AuditConfig`)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:753-836` (liveness pre-pass), `:256-261` (`LivenessRow`), `:553-578` (`recordPrepassFailure`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:166-260` (`withLedgerLock`, `ledgerValidator`, `updateNetworkLedger`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:30-48` (`WithdrawnDilutor`, `appendWithdrawal`)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:146-175` (`withdrawn_dilutors`, closed root)
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:68-160` (CLI shape, the withdrawal write at `:157`)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:178-184` (the existing `audit_evidence_ttl_days` comparison)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/workspaces/seo/satellite-network/runbook.md:13,47`, `.claude/workspaces/seo/satellite-network/README.md:50`, `.claude/skills/dev-render-satellite/SKILL.md:159`
- `learnings/LESSONS.md:122` (share one function between writer and checker). No other lesson matches this mechanism.

Grounding gap: the registered repo's `akrogon.yaml` names no `grounding.index`; the docs above were found from the brief's paths and grep.

## Decisions

- **D1 Ledger record.** `ledger.schema.json` root gains `dilutor_attestations` (`type: array`, `items: {$ref: "#/$defs/dilutor_attestation"}`, `default: []`). `$defs/dilutor_attestation`: `additionalProperties: false`, required `url` (string, minLength 1), `attested_at` (string, `format: date-time`), `note` (string, `pattern: "\\S"`). No ledger `_schema_version` change: `withdrawn_dilutors` was added the same way (`f9492decc`), and `test:schema-version-bumps` covers only `.claude/schemas/`.
- **D2 Read side.** `satellite-ledger.ts` exports `interface DilutorAttestation {url; attested_at; note}`, `NetworkLedger.dilutor_attestations?: DilutorAttestation[]`, and `parseDilutorAttestations(value: unknown, ledgerPath: string): DilutorAttestation[]`. Absent value gives `[]`. The parser validates the list against the schema file's own `$defs/dilutor_attestation` (one definition, compiled from the same `ledger.schema.json` by `$id` ref) and refuses a second row for the same `url`. Any failure throws `HALT: DILUTOR_ATTESTATION_INVALID: <ledgerPath>: <instancePath>: <message>` (repo style of `LEDGER_SCHEMA_INVALID`).
- **D3 Write path under the lock (design Open 1).** The attest script writes only through `updateNetworkLedger(networkLedgerPath(networkId), mutate)`: the existing `withLedgerLock`, whole-ledger schema validation and atomic rename. The withdrawn refusal and the replace both run inside `mutate` on the ledger read under the lock.
- **D4 Where the swap's write lives (design Open 2).** `appendWithdrawal` (`lib/update-cycle.ts`) drops the URL's `dilutor_attestations` row in the same returned ledger. The swap's one withdrawal call (`predeploy-dilutor-swap.ts:157`) is therefore the same ledger write, and every future withdrawal writer gets the removal. A ledger without the key gets none added. `predeploy-dilutor-swap.ts` needs no edit. The already-withdrawn early return keeps the ledger as is: a withdrawn URL with an attestation row is unreachable by script, because the attest script refuses withdrawn URLs under the lock and every withdrawal removes the row.
- **D5 Attest script.** New `.claude/skills/write-satellite-content/scripts/attest-dilutor.ts`, CLI `bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> <note>`, exporting `main(args: string[]): Promise<number>` with the swap's `import.meta.main` block. Exactly 3 args, else usage on stderr and exit 2. A blank note (`trim() === ''`) halts `DILUTOR_ATTEST_NOTE_BLANK`. The cited set is the union of `pages[].dilutors[].url` over every `readSatelliteConfig(networkId).sites[]` site's `siteArtifactRoot(networkId, site_id)/04-content/dilutors.json`, read through `loadDilutors`. A site without that file cites nothing, and an invalid file fails loud through the loader. A URL outside that set halts `DILUTOR_ATTEST_NOT_CITED: <url>` before any write. Inside `mutate`, a URL in `withdrawn_dilutors` halts `DILUTOR_ATTEST_WITHDRAWN: <url>`. Otherwise the row `{url, attested_at: new Date().toISOString(), note}` replaces an existing row for the URL in place or is appended. The script does not probe. stdout prints the written row.
- **D6 Attested marker.** `DilutorEvidenceRow` gains optional `attested_at?: string`. It is present only when the ledger holds an attestation for the row's `url` inside the window. `outcome` stays the observed value, and `DilutorOutcome` is unchanged.
- **D7 Covered rule, one place.** In `audit-core.ts`, a row is covered when `outcome === 'live'`, or when `attested_at` is present and `outcome` is `challenge` or `unverified`. `dead` is never covered. Window: `Date.parse(now) - Date.parse(attested_at) <= audit_evidence_ttl_days * 86_400_000`, with `now = nowIso(handoff)` (`frozen_time_iso ?? new Date()`). This is the same comparison as `resolve-gate.ts:182`.
- **D8 TTL read (corrected 2026-11-19, check.fix after review A F1).** `AuditConfig` gains `strategy?: { audit_evidence_ttl_days?: number }`. The check reads the window only when some cited URL has an attestation row. An omitted value resolves to the config schema's own nested default (`satellite-network-config.schema.json` `strategy.properties.audit_evidence_ttl_days.default`, 30) through `satelliteConfigSchemaDefault`, which now accepts a dotted path; there is one default definition and no copy of the number. A present value that is not a positive integer throws `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. Reason for the correction: the field is optional with a schema default, both shipped example configs omit it, and `readConfig` applies no defaults, so the earlier halt on an omitted value refused a schema-valid config after the operator followed the printed remedy (review-A F1). Executable check for the corrected rule: the audit case "an omitted audit_evidence_ttl_days uses the config schema default" (covers at the default, halts UNVERIFIED one second past it), and the K7 case now uses a present invalid value.
- **D9 Inputs.** `checkDilutorLiveness(siteRoot, config, ledgerPath, now)` is called from `runNamedCheck` with `resolveRepoPathField(handoff.inputs.ledger_path)` and `nowIso(handoff)`. `auditContract` already refuses a missing ledger path. Both callers go through `runNamedCheck`. The render pre-pass already passes `ledger_path`, `network_config_path` and `frozen_time_iso` (`render-sites.ts:768-777`), and so does the render's per-site audit (`render-sites.ts:970-981`), so neither handoff changes. The ledger is read per call, with no cache.
- **D10 Audit halt classification.** `not_covered` holds the rows that are not covered. Empty `rows` halts `DILUTOR_LIVENESS_FAILED` (unchanged). Any `not_covered` row with outcome `challenge` or `unverified` halts `DILUTOR_LIVENESS_UNVERIFIED`. Any other `not_covered` row halts `DILUTOR_LIVENESS_FAILED`. Otherwise the check passes. `details` gains `not_covered: string[]` (URLs, in row order) and `remedy: string | null` (`null` on pass). The audit names failing URLs in `not_covered`. `urls` keeps every probed row as evidence (design 4: rows keep the observed outcome).
- **D11 Pre-pass.** Each failure entry keeps the site's `CheckResultHalt.code`. The network code is `DILUTOR_LIVENESS_UNVERIFIED` when any site halted with it, else `DILUTOR_LIVENESS_FAILED`, so the audit's classification is not computed a second time. The failing-URL list keeps only `urls` rows whose `url` is in that site's `not_covered`, and an empty list keeps the existing `(no cited dilutor URLs)` text. The message ends with the shared remedy constant. `LivenessRow` gains nothing.
- **D12 Remedy text, one constant.** `audit-core.ts` exports `DILUTOR_LIVENESS_REMEDY`, used in the audit's `details.remedy` and the pre-pass message. It routes challenge/unverified URLs (`DILUTOR_LIVENESS_UNVERIFIED`) to `bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> "<what you saw>"` after the operator checks the page themselves, and says the row records the operator's claim and covers for `strategy.audit_evidence_ttl_days`. It routes dead URLs (`DILUTOR_LIVENESS_FAILED`) to `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url>`.
- **D13 Docs.** `check-dilutor-liveness.md` adds the `ledger_path` input and `strategy.audit_evidence_ttl_days`, a coverage step, and halt routing (UNVERIFIED to attestation, FAILED to the swap). It states that a row records the operator's claim and that nothing proves a person rather than an agent ran the script. It must not contain the word "browser", because `dilutor-liveness.test.ts` "SKILL description and subroutine name direct HTTP, not a browser" checks for it. The runbook gets an `attest_dilutor` paragraph beside `predeploy_dilutor_swap` (`runbook.md:47`) with the same routing, the claim statement, and the cost: a deployed network asks the operator again after the window. `README.md:50` gets a `dilutor_attestations` sentence. `dev-render-satellite/SKILL.md:159` changes "naming every failing URL" to name only URLs not covered, with attested challenge/unverified rows covered.
- **D14 Test placement.** The attest and swap cases live in `predeploy-dilutor-swap.test.ts` because its network fixture builders are there. They load the attest module per case by dynamic import, so the existing swap cases still load before the script exists. The pre-pass attestation `describe` sits before the existing `describe`, because the existing criterion 3 case leaves ledger site rows without `current_state` (its `restoreLivePeers`), and any later ledger write then fails schema validation. Its full-render case restores the ledger bytes instead.

Brief/design conflicts: none found.

Model-choice reading: none. Every criterion is mechanical. The note is the operator's words, and scripts check only that it is not blank.

Credentials: the design names none. `akrogon status attested-dilutor-sources` prints no `Missing:` lines. `readiness.yaml` has no grants, inputs or producers, so there are no count lines.

## Interfaces

```ts
// satellite-ledger.ts
export interface DilutorAttestation { url: string; attested_at: string; note: string }
export function parseDilutorAttestations(value: unknown, ledgerPath: string): DilutorAttestation[];
// NetworkLedger: dilutor_attestations?: DilutorAttestation[]

// audit-core.ts
export const DILUTOR_LIVENESS_REMEDY: string;
// DilutorEvidenceRow: attested_at?: string
// check details: { urls, distinct_urls, requests, challenge_detection, not_covered: string[], remedy: string | null }

// attest-dilutor.ts
export async function main(args: string[]): Promise<number>; // <network_id> <url> <note>
```

Halt strings: `HALT: DILUTOR_ATTESTATION_INVALID`, `HALT: DILUTOR_ATTEST_NOTE_BLANK`, `HALT: DILUTOR_ATTEST_NOT_CITED`, `HALT: DILUTOR_ATTEST_WITHDRAWN`, and `AuditHalt MISSING_INPUTS strategy.audit_evidence_ttl_days`.

## Units and waves

No unit uses a shared test resource: each test file starts its own loopback `Bun.serve` on port 0 and works in temp dirs.

### Wave 1

- **U1 Ledger record and swap removal.** Owns `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`, `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, `.claude/workspaces/seo/satellite-network/README.md`. Covers D1, D2, D4. Prerequisite: none.

### Wave 2

- **U2 Audit coverage.** Owns `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`. Covers D6-D10, D12, the D13 subroutine doc. Prerequisite: U1 (`parseDilutorAttestations`).
- **U3 Attest script.** Owns `.claude/skills/write-satellite-content/scripts/attest-dilutor.ts`, `.claude/workspaces/seo/satellite-network/runbook.md`. Covers D3, D5, the D13 runbook. Prerequisite: U1 (schema accepts the row, `DilutorAttestation` type).

### Wave 3

- **U4 Render pre-pass.** Owns `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/SKILL.md`. Covers D11, the D13 SKILL line. Prerequisite: U2 (`not_covered`, `DILUTOR_LIVENESS_REMEDY`).

### Docs checklist

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` (agent doc, U2)
- `.claude/workspaces/seo/satellite-network/runbook.md` (human doc, U3)
- `.claude/workspaces/seo/satellite-network/README.md` (human doc, U1)
- `.claude/skills/dev-render-satellite/SKILL.md` (agent doc, U4)
- `.claude/skills/test-audit-satellite-network/SKILL.md` and `kit/quickref.md`: no change, since neither lists the new behavior's codes or inputs.

## Criteria, observations and proof

Tests are committed on the leaf branch before product code. The red runs below were kept through `akrogon run-check` at base `6e5e75854` plus the uncommitted tests. Log directory: `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/implementation/`.

### C1: audit and render pre-pass coverage

- **Boundary.** The audit is `runNamedCheck('check-dilutor-liveness', handoff)` against a loopback `Bun.serve`, with ledger and config files in a temp root. The pre-pass is `renderSites(NETWORK_ID, ids, {frozen_time_iso: FROZEN})` in audited mode on the real fixture network, with a loopback dilutor server. The full-render case goes through the render's own per-site audit and `08-audit/deploy-readiness.json`.
- **Before and after.** Before, any challenge or unverified row halts `UNVERIFIED` whatever the ledger says. After, an in-window attestation covers challenge and unverified rows. Dead rows still halt `FAILED`, naming only uncovered URLs.
- **Product failure caught.** A live page behind a challenge that blocks the render forever. Also a dead page kept by an attestation, and an attestation that never expires.
- **Proof commands.**
  - `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, describe `check-dilutor-liveness attestations`. Size: seconds.
  - `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`, describe `dilutor liveness pre-pass with attestations`. Size: seconds (about 5 s, after a fixture build).
  - Both run through `akrogon run-check`.
- **Rerun trigger.** Any edit to `audit-core.ts` dilutor code, `render-sites.ts` pre-pass, `satellite-ledger.ts` attestation parse, or either test file.
- **Cases.**
  - Audit: "attested challenge and attested 403 pass, keep the observed outcome and carry the attested marker".
  - Audit: "an unattested challenge halts UNVERIFIED and the halt routes it to attestation". Existing cases "cf-mitigated challenge on a 200 halts unverified" and "final 401 halts unverified" also still cover the unattested side.
  - Audit: "an attested URL that now answers 404 halts FAILED".
  - Audit: "one attested challenge plus one 404 halts FAILED naming only the 404" (`not_covered == [404]`).
  - Audit: "a row covers through exactly audit_evidence_ttl_days and not one second past it, against frozen_time_iso".
  - Audit: "the window reads frozen_time_iso when given and the clock otherwise".
  - Audit: "an attestation with no audit_evidence_ttl_days in the config halts MISSING_INPUTS naming the field".
  - Pre-pass: "a site citing an attested challenge and an attested 404 halts FAILED naming only the 404, with the remedy".
  - Pre-pass: "an attestation past audit_evidence_ttl_days no longer covers: the challenge halts UNVERIFIED".
  - Pre-pass: "an attested challenge passes the pre-pass and the per-site audit, which keeps the observed outcome". This one run proves both callers on one real render, with `hitsFor('/challenge') == 2`.
  - Existing pre-pass criterion 1 and 5 cases still prove that an unattested challenge halts `UNVERIFIED`.
- **Red at plan.**
  - Audit: `check red-audit: 1 .../check-red-audit-1795064022059-3821573.log`. 8 new cases fail (missing `not_covered`, `UNVERIFIED` where `FAILED` is expected, no rejection for malformed rows or a missing TTL). The 13 existing cases pass.
  - Pre-pass: `check red-prepass: 1 .../check-red-prepass-1795064031341-3822536.log`. All 3 new cases fail with `LEDGER_SCHEMA_INVALID ... must NOT have additional properties`.
  - Pre-pass past a temporary schema-only edit (discarded, `git checkout`): `check red-prepass-schema-only: 1 .../check-red-prepass-schema-only-1795064082970-3827607.log`. The mixed case gets `DILUTOR_LIVENESS_UNVERIFIED` where `FAILED` is expected. The pass case halts `dilutor liveness pre-pass failed: site-1 .../challenge challenge`. The expired case passes on base, because base covers nothing (see K4).

Condition checks for C1. Each has its decision and its case or traced reason.

- **K1: a dead row is never covered (D7).** Cases: audit "attested URL that now answers 404" and the pre-pass mixed case, which attests `/missing` too. Red at plan: audit case red (`not_covered` missing). The implement seat shows the violation red with a temporary edit that covers any attested row: both cases go red.
- **K2: classification reads not-covered rows, not raw outcomes (D10, D11).** Cases: the audit and pre-pass mixed cases. Red at plan: base classifies on raw outcomes. Audit mixed case red. Pre-pass mixed case red, `UNVERIFIED` instead of `FAILED` (schema-only log above).
- **K3: the window uses `frozen_time_iso ?? now`, not always the clock (D7).** Case: audit "the window reads frozen_time_iso when given and the clock otherwise". It runs in the check's own invocation, because `now` is made in `runNamedCheck` and used in the coverage loop. Red at plan: red (the frozen half has no coverage). Violation edit for the implement seat: `new Date()` in place of `nowIso(handoff)` turns the frozen half red.
- **K4: a row past the window no longer covers, and the limit itself still covers (D7).** Cases: the audit TTL case (both halves) and the pre-pass expired case. Red at plan: the audit case is red on its at-limit half. The audit past half and the pre-pass expired case pass on base, because base covers nothing. A count where the condition holds is no proof, so the implement seat shows both red with a temporary edit that drops the window comparison. It also shows the at-limit half red with `<` in place of `<=`.
- **K5: no stale attestation state between the pre-pass and the audit, or between sites in one pre-pass loop (D9).** Traced reason it cannot break: `checkDilutorLiveness` reads the ledger file on every `runNamedCheck` call and keeps no module-level cache. The only values carried across calls in the pre-pass loop are `failures[]` (code, rows), which are per-site and never feed coverage. The full-render case observes both callers covering on the same ledger state.
- **K6: rows keep the observed outcome (D6).** Cases: the audit pass case (`challenge` and `unverified` with `attested_at`) and the pre-pass full-render case (`outcome: challenge` in `deploy-readiness.json`). Red at plan: both red.
- **K7: an attestation with no usable window fails loud instead of never expiring (D8, corrected 2026-11-19).** An omitted value resolves to the schema default, so it always has a window. Case: audit "a present audit_evidence_ttl_days that is not a positive integer halts MISSING_INPUTS" (0 and 1.5). Default case: "an omitted audit_evidence_ttl_days uses the config schema default".

### C2: attest script refusals, replace, read-side parse, schema

- **Boundary.** `attest-dilutor.ts` `main` through `runMain` (in-process CLI) on a temp fixture repo with config, ledger and saved `dilutors.json`. The read-side parse goes through `runNamedCheck`. Schema acceptance goes through `updateNetworkLedger`'s whole-ledger validation inside the attest write and the swap write.
- **Before and after.** Before, there is no script, and the ledger schema refuses the key. After, there is one row per URL, refusals leave the ledger byte-identical, and malformed rows throw `DILUTOR_ATTESTATION_INVALID`.
- **Product failure caught.** An attestation on a URL the network does not cite or has withdrawn, a blank operator claim, a hand-edited row passing, and duplicate rows.
- **Proof commands.**
  - `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, describe `dilutor attestations`, cases prefixed `attest:`. Size: minutes for the whole file.
  - `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, case "a malformed attestation row fails loud on read".
  - Both run through `akrogon run-check`.
  - This is the brief's "Same proof form": the leaf's own bun test cases. The attest cases sit in the swap test file under D14.
- **Rerun trigger.** Any edit to `attest-dilutor.ts`, `satellite-ledger.ts`, `ledger.schema.json`, or either test file.
- **Cases.**
  - "attest: writes one row for a cited URL and a second attestation replaces it". A third URL's row is appended, and the replaced row stays in place.
  - "attest: refuses a URL no site cites, leaving the ledger byte-identical". `NEW_A` is in `citations.json` but in no `dilutors.json`.
  - "attest: refuses a withdrawn URL even while a site still cites it, leaving the ledger byte-identical".
  - "attest: requires a non-blank note, leaving the ledger byte-identical". This covers a blank note and a missing arg (exit 2).
  - Audit "a malformed attestation row fails loud on read", covering missing note, extra key, `attested_at: 'yesterday'`, `2026-02-30T00:00:00Z`, `note: '   '`, and duplicate url.
- **Red at plan.**
  - `check red-swap-attest: 1 .../check-red-swap-attest-1795064099205-3830172.log`. The 4 attest cases fail with `Cannot find module '../scripts/attest-dilutor'`.
  - The malformed case is red in `check-red-audit-...3821573.log` ("expected a rejection").

Condition checks for C2.

- **K8: refusals happen before any write (D5).** The not-cited and blank-note checks run before `updateNetworkLedger`. The withdrawn refusal throws inside `mutate`, so `updateNetworkLedger` writes nothing (`satellite-ledger.ts:242-252`). Cases: all three refusal cases assert byte-identical ledgers. Violation edit for the implement seat: write the row before the withdrawn check, and the case goes red.
- **K9: no attestation lands on a URL withdrawn between the check and the write (D3).** Traced reason: the withdrawn read and the row write share one `mutate` on the ledger read under `withLedgerLock`. A concurrent swap's `appendWithdrawal` takes the same lock, so neither interleaves. The withdrawn case proves the refusal itself. It cannot show the lock placement, so the reviewing seat reads `attest-dilutor.ts` for the check inside `mutate`.
- **K10: a replace keeps one row per URL and leaves the other rows untouched (D5).** Case: the replace case, which runs three attestations in sequence in one fixture and checks state carried across invocations. Violation edit: append without replacing, and the case goes red on the second call.

### C3: the swap removes the attestation

- **Boundary.** `predeploy-dilutor-swap.ts` `main` through `runMain` on a three-site never-deployed fixture with eligibility.
- **Before and after.** Before, the ledger holds attestation rows for `OLD_URL` and `OTHER_URL`. After, `withdrawn_dilutors` holds `[OLD_URL]` and `dilutor_attestations` holds `[OTHER_URL row]`.
- **Product failure caught.** A withdrawn URL still covered by an old attestation.
- **Proof command.** `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, case "swap: withdrawing an attested URL leaves no attestation row for it and keeps the others", through `akrogon run-check`. Size: seconds for the case, minutes for the file.
- **Rerun trigger.** Any edit to `update-cycle.ts` `appendWithdrawal`, `predeploy-dilutor-swap.ts`, or the schema.
- **Red at plan.**
  - `check-red-swap-attest-...3830172.log`: `LEDGER_SCHEMA_INVALID`.
  - Past a temporary schema-only edit (discarded): `check red-swap-schema-only: 1 .../check-red-swap-schema-only-1795064104054-3831161.log`. The `OLD_URL` attestation row is still present.

Condition checks for C3.

- **K11: the removal is in the same write as the withdrawal (D4).** Traced reason: `appendWithdrawal` returns one ledger carrying both changes, and the swap's single `updateNetworkLedger` call at `predeploy-dilutor-swap.ts:157` writes it. The ledger has no state between the two changes. The case observes the end state.

### C4: halt text and docs

- **Observation.** Read by the reviewing seat in the D12 `DILUTOR_LIVENESS_REMEDY` constant, `check-dilutor-liveness.md`, and `runbook.md`.
- **Mechanical parts.** The remedy names both scripts, asserted in the audit "unattested challenge" case and the pre-pass mixed case. The subroutine doc must not contain "browser", asserted by the existing case.

### Implement-end checks

- The four criterion commands above, through `akrogon run-check`.
- `checks.cheap`, which carries `skills:typecheck` and `hooks:typecheck` for the new import and the types.
- No `merge_checks` or whole-suite requirement is added.
- Restart boundaries: none needed. Every proof runs in seconds to minutes.

## Open limitation kept

The row records the operator's claim. Nothing proves a person rather than an agent ran the script (design 1). Challenge detection stays `cf-mitigated`-header only.

## Implementation notes

2026-11-19, implement A.

- **Refines D12.** `DILUTOR_LIVENESS_REMEDY` does not use the word "browser". This keeps the halt text in line with the subroutine doc, which the existing test "SKILL description and subroutine name direct HTTP, not a browser" checks.
- **Refines D11.** The pre-pass message is `"dilutor liveness pre-pass failed: " + <list> + ". " + DILUTOR_LIVENESS_REMEDY`.
- **Refines D5.** The attest script's success output is the written row as one JSON line on stdout, and its usage line is `usage: attest-dilutor.ts <network_id> <url> <note>`.
- **Unit order.** Units are delegated by wave: W1 is U1, W2 is U2 and U3, W3 is U4. Sub-briefs are `implementation/brief-1.md` through `brief-4.md`.
- **2026-11-19, check.repair B.** Design binding 2 and brief criterion 2 require the ledger reader to reject an `attested_at` value the expiry check cannot parse, even when the schema accepts its date-time format.
