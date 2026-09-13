# Implementation brief-2: domain-adoption-route — adoption subroutine and routing docs

## 1. Goal

Land the routing half of plan.md D1, D2, D7, D9: the `prep/adopt-existing-zone` subroutine doc, mode routing in both phase routes, and the SKILL.md/quickref surface updates. Depends on brief-1's landed interfaces (`adoptExistingZone`, `buildAdoptionPurchaseLog`, `writeSiteDomain`, `writeSiteState`).

## 2. Acceptance criteria

1. `subroutines/prep/adopt-existing-zone.md` exists with `parent_skill: dev-cf-domain-purchase` frontmatter and specifies: resolve the site's effective `domain` block (site `domain` merged with `per_site_overrides[].overrides.domain`); read the assigned account from the ledger site row (`cf_account_id`, `cf_api_token_env`); call `adoptExistingZone` (verify-only, never creates a zone); on success write the terminal purchase log via `buildAdoptionPurchaseLog` + `writeTerminalPurchaseState` (updates `purchase-index.json`), write the ledger domain record `{mode: "existing", name: <preferred_name>, status: "configured"}` via `writeSiteDomain`, then `writeSiteState(networkId, siteId, "domain_ready")`; on failure the shared halt utility preserves `08-domain/` as `08-domain.failed.<ISO-timestamp>/` and releases locks. Explicitly: no availability check, no approval matrix, no spend gate, no registration call. Re-running an existing-mode site re-verifies and atomically overwrites a non-final purchase log.
2. `phases/per-site.md` routes on `domain.mode` before the registration pipeline: `existing` → `prep/adopt-existing-zone`; `deferred` → skip domain work for the site (no artifacts, no state write); `new` → unchanged pipeline. The `08-domain/` startup-state rules still apply to the registration path.
3. `phases/per-network.md` gains the same per-site branch inside its site loop: existing-mode sites skip candidate generation, availability, approval, spend gate, and registration, and run adoption instead; deferred sites are skipped.
4. `SKILL.md` subroutine table gains a `prep/adopt-existing-zone` row (key inputs: site_id, network_config_path, ledger_path; key outputs: purchase log, ledger domain record, domain_ready state) and the validation checklist gains one line: existing-mode sites adopt without availability, approval, spend, or registration.
5. `kit/quickref.md` notes under Modes/Resume that `domain.mode: "existing"` adopts the operator's zone without approval or spend.

## 3. Read-first list

- `issues/open/domain-adoption-route/domain-adoption-route/plan.md` (registered checkout) — D1, D2, D7, D9.
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/check-availability.md` and `connectors/cf-zone-resolve.md` — subroutine doc shape and `parent_skill` frontmatter to copy.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` and `phases/per-network.md` — insertion points.
- `.claude/skills/dev-cf-domain-purchase/SKILL.md` — subroutine table and validation checklist.
- `.claude/skills/dev-cf-domain-purchase/kit/quickref.md` — Modes and Resume sections.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — landed `adoptExistingZone`/`buildAdoptionPurchaseLog` signatures (cite them exactly).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — landed `writeSiteDomain` signature.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- New `.claude/skills/dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md`.
- Edit `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` — mode routing paragraph.
- Edit `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — per-site branch in the loop (step 4 area).
- Edit `.claude/skills/dev-cf-domain-purchase/SKILL.md` — one table row + one checklist line.
- Edit `.claude/skills/dev-cf-domain-purchase/kit/quickref.md` — Modes/Resume note.

Interfaces to cite verbatim (from brief-1, verify against the landed file before writing):

```ts
adoptExistingZone(fetcher, token, account_id, domain, resolveNs?): Promise<Result<{ zone: ZoneRecord; propagation: PropagationRecord }, DomainPurchaseHalt>>
buildAdoptionPurchaseLog(input): TerminalPurchaseLog
writeSiteDomain(networkId, siteId, domain: { mode, name, status }): Promise<void>
writeSiteState(networkId, siteId, "domain_ready"): Promise<void>
```

## 5. Do-not, reasons and exceptions

- Do not edit `check-availability.md` or relax the availability prefilter — intake constraint; routing keeps owned names out.
- Do not add approval, spend-gate, or registration language to the adoption path — intake constraint.
- Do not edit `domain-purchase-core.ts`, `satellite-ledger.ts`, schemas, or tests — brief-1 owns code; if a landed signature differs from section 4, cite the landed one and note the difference in the report.
- Do not touch `phase-input-map.json` or the `domain-purchase.json` vs `purchase_log.json` name mismatch — plan D10 open limitation, out of scope.
- Do not write issue artifacts inside the worktree `issues/` tree.
- Return a mismatch with evidence to B instead of changing scope; the exception is a revised brief from B authorizing that change.

Restated: no prefilter or availability-doc edits; no spend/approval/registration on adoption; no code or schema edits; no phase-input-map fix; no worktree issue artifacts; mismatches come back to B.

## 6. Ordered steps

1. Verify the landed signatures in `domain-purchase-core.ts` and `satellite-ledger.ts` match section 4 (criterion: accurate citation).
2. Write `subroutines/prep/adopt-existing-zone.md` (criterion 1).
3. Edit `phases/per-site.md` (criterion 2), then `phases/per-network.md` (criterion 3).
4. Edit `SKILL.md` (criterion 4) and `kit/quickref.md` (criterion 5).
5. Run the section-7 command; paste results.

Advisory size: about 5 files, under 25 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833`

## 8. Done-when, evidence and report

All criteria met with pasted command output. `contracts:verify` passing is the evidence that the new subroutine and SKILL.md table stay consistent.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
