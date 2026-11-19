# Brief 2: U2 audit coverage

## 1. Goal

`check-dilutor-liveness` (the per-site audit check, also run by the render pre-pass) counts an in-window operator attestation as covering a `challenge` or `unverified` row. It never covers `dead`. It keeps the observed outcome on the row and halts on rows that are not covered. Plan decisions D6, D7, D8, D9, D10, D12, and the D13 subroutine doc (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/`).

## 2. Acceptance criteria

1. Each evidence row gains optional `attested_at?: string` (the attestation's `attested_at`). It is present only when the ledger holds a row for that `url` with `Date.parse(now) - Date.parse(attested_at) <= ttlDays * 86_400_000`, where `now = nowIso(handoff)` (`frozen_time_iso ?? new Date().toISOString()`). `outcome` is never changed, and `DilutorOutcome` gets no new member.
2. Covered means `outcome === 'live'`, or `attested_at` is present and `outcome` is `challenge` or `unverified`.
3. Halt order:
   - empty rows: `DILUTOR_LIVENESS_FAILED` (unchanged);
   - else any uncovered `challenge`/`unverified` row: `DILUTOR_LIVENESS_UNVERIFIED`;
   - else any uncovered row: `DILUTOR_LIVENESS_FAILED`;
   - else pass.

   `status` is `pass` exactly when every row is covered and rows exist.
4. `details` (the `stableJson` object) gains `not_covered: string[]` (uncovered URLs, in row order) and `remedy: string | null` (`DILUTOR_LIVENESS_REMEDY` when status is fail, `null` on pass).
5. `export const DILUTOR_LIVENESS_REMEDY: string` routes challenge/unverified URLs (`DILUTOR_LIVENESS_UNVERIFIED`) to `bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> "<what you saw>"`, after the operator opens the page themselves. It says the row records the operator's claim and covers the URL for `strategy.audit_evidence_ttl_days`. It routes dead URLs (`DILUTOR_LIVENESS_FAILED`) to `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url>`. Do not use the word "browser".
6. The window is read only when some cited URL has an attestation row. `config.strategy?.audit_evidence_ttl_days` that is not a positive integer then throws `new AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. `AuditConfig` gains `strategy?: { audit_evidence_ttl_days?: number }`.
7. The ledger is read on every call from `resolveRepoPathField(handoff.inputs.ledger_path)`, with no cache. Rows come from `parseDilutorAttestations(ledger.dilutor_attestations, ledgerPath)` (from U1, already on your base). Its `HALT: DILUTOR_ATTESTATION_INVALID` error propagates unchanged.
8. `subroutines/validation/check-dilutor-liveness.md`:
   - frontmatter inputs gain required `ledger_path` (type path, "Network ledger JSON path; its `dilutor_attestations` rows cover challenge and unverified URLs");
   - Inputs lists `dilutor_attestations` and `strategy.audit_evidence_ttl_days`;
   - Steps gain a coverage step: an attested challenge/unverified URL inside the window is covered and keeps its observed outcome, and dead is never covered;
   - the halt step reads "not covered";
   - Halt Conditions route `DILUTOR_LIVENESS_UNVERIFIED` to the attest command and `DILUTOR_LIVENESS_FAILED` to the existing swap line, and state that a row records the operator's claim and that nothing proves a person rather than an agent ran the script.

   The file must not contain the word "browser". Keep the existing swap line's facts.
9. Planned tests pass: `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, all cases, including describe `check-dilutor-liveness attestations` and the existing "SKILL description and subroutine name direct HTTP, not a browser" (do not edit tests).

## 3. Read first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`:
  - `AuditConfig` at about line 105;
  - `nowIso` at about line 342;
  - `runNamedCheck` at about line 408, where line 415 calls `checkDilutorLiveness(siteRoot, config)`;
  - the dilutor block at about lines 1090-1240: `DilutorEvidenceRow`, `probeDilutorUrls`, `checkDilutorLiveness`.
- The imports at the top of `audit-core.ts` already include `satelliteConfigSchemaDefault` from `../../../workspaces/seo/satellite-network/scripts/satellite-ledger`. Add `parseDilutorAttestations` there. `readJson` comes from `./audit-io`.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:178-184` has the same TTL comparison.
- The test file named above. Read its `check-dilutor-liveness attestations` describe to see the exact shapes.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- `audit-core.ts`:
  - change the signature to `checkDilutorLiveness(siteRoot: string, config: AuditConfig, ledgerPath: string, now: string)`;
  - `runNamedCheck` passes `resolveRepoPathField(handoff.inputs.ledger_path as string)` (`auditContract` ran just before and refuses a missing one) and `nowIso(handoff)`;
  - keep one covered predicate, used for both `status` and `not_covered`.
- Interface from U1 (`satellite-ledger.ts`): `export interface DilutorAttestation { url: string; attested_at: string; note: string }` and `export function parseDilutorAttestations(value: unknown, ledgerPath: string): DilutorAttestation[]`.
- Interface for U4 (render pre-pass, next wave): `details.not_covered`, `details.remedy` and the exported `DILUTOR_LIVENESS_REMEDY`. Keep these names exactly.

Owned paths: `audit-core.ts` and `check-dilutor-liveness.md`. Must land first: U1 (on your base). Shared test resource: none. Worktree created at commit: 0071f31397860f5603df2ae4ff3aa213abaa4117 (worktree /home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources-u2).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Tests are locked. Return a mismatch with output if one is wrong.
- Do not touch `render-sites.ts`, the ledger library, the schema, the runbook or the attest script. Other units own them.
- Do not add a `DilutorOutcome` member, and do not change the probe or retry. Both are design exclusions.
- Do not read the TTL eagerly. Many fixture configs lack it, and plan D8 reads it only for attested URLs.
- Never run any `git stash` subcommand. The stash is shared by every worktree. Set work aside with a WIP commit, then `git reset --soft <creation commit>` and make the one returned commit.
- Never stop a process by pattern.

Reasons and exceptions restated: tests are locked (exception: none), other units own the other files (exception: a revised brief), the outcome set and probe are design exclusions (exception: none), the TTL read is plan D8 (exception: a revised brief), and the stash is shared (exception: none).

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. `audit-core.ts`: config type, attestation read, marker, covered rule, halt order, details keys and the remedy constant (criteria 1-7).
3. Run the targeted test until it passes.
4. Edit the subroutine doc (criterion 8) and rerun the test (the "not a browser" case reads it).
5. Run the typecheck. Commit once.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-audit -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. All cases must pass.
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`. Errors naming only `attest-dilutor` (a missing module from another unit) are expected. Report any other error.

## 8. Done when, evidence and report

Every criterion holds and the targeted test is all green. Paste the `check` lines and a short excerpt. Commit message: `feat(audit-dilutor-liveness): attested challenge and unverified rows count as covered for the evidence window`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
