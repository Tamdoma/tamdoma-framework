# Brief 3: backlink subroutine wiring (plan U3, D4, D5, D6)

## 1. Goal

Wire pack selection through the three backlink subroutine docs: setup selects before manifest init, analysis forwards the recorded pack as `shared_pack_root`, and the coverage read verifies the pack against the manifest fingerprint before consuming it.

## 2. Numbered acceptance criteria

1. `subroutines/phases/whole-skill-setup.md` step 3 becomes select-then-init: run `bun .claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts select --pack-root .spec/shared/deliverables/seo/technical-seo-audit/ --target-host <target host>`; `status:selected` → invoke `init-run-manifest.ts` with `--technical-pack <selected pack_root>`; `status:none` → init without the flag (absence route unchanged); `status:multiple` → ask the operator which candidate, then init with the chosen dir. New HALT propagation line for `PACK_*`/`LEGACY_PACK`/`USAGE` from both scripts; verification checklist gains a `technical_pack` line; frontmatter `inputs`/`outputs` updated if they describe manifest fields or steps.
2. `subroutines/phases/whole-skill-analysis.md` step 12: dispatch `analysis/service-page-coverage` with `shared_pack_root` = `manifest.technical_pack.root` when recorded; dispatch without it when absent.
3. `subroutines/analysis/service-page-coverage.md`: `shared_pack_root` optional input now means "the selected pack recorded in `manifest.technical_pack`; when absent, no technical pack is consulted" — delete the old default `.spec/shared/deliverables/seo/technical-seo-audit/<site_slug>/` folder derivation everywhere it appears (frontmatter description, the Sourcing input table, prose). A supplied pack is verified before reading: `bun .claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts verify --pack <shared_pack_root> --target-host <target host> --expect-sha256 <manifest.technical_pack.findings_sha256>`; any refusal (`PACK_MISSING`, `PACK_UNPARSEABLE`, `LEGACY_PACK`, `PACK_WRONG_SITE`, `PACK_CHANGED`) emits `unavailable` findings with `unavailable_reason: "shared-pack-refused"` carrying the HALT code — new enum member; it applies only to a *supplied* pack. The existing `shared-pack-*`/`sitemap-*` precedence for the no-supplied-pack absence route is unchanged. Verification checklist updated accordingly.
4. No files outside those three subroutine docs change. No prose describing behavior these docs don't own (selector internals stay in the script).

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` (step 3, HALT Conditions, Verification)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` (step 12, Required Inputs)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` (frontmatter optional input, Optional input table, Sourcing section 1, `unavailable_reason` list, HALT Conditions, Verification)
- `.claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts` (the flag the doc now passes)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these three):

- `subroutines/phases/whole-skill-setup.md`
- `subroutines/phases/whole-skill-analysis.md`
- `subroutines/analysis/service-page-coverage.md`

Interfaces consumed (already landed on your HEAD):

- `select-technical-pack.ts select` stdout `{"status":"selected|none|multiple", ...}`; `multiple` exits 2.
- `select-technical-pack.ts verify` HALT codes `PACK_MISSING`, `PACK_UNPARSEABLE`, `LEGACY_PACK`, `PACK_WRONG_SITE`, `PACK_CHANGED`.
- `init-run-manifest.ts --technical-pack <dir>` → `manifest.technical_pack = {root, findings_sha256, target_host}`.
- `manifest.technical_pack` absent ⇔ absence route.

Interface produced: `unavailable_reason` enum gains `shared-pack-refused` (supplied-pack refusals only).

Chunks that must land first: U2 (landed — the scripts exist on your HEAD). Shared test resource: none for your edits; the pack-selection suite stays red in your worktree until the recording lands — those reds are expected, not yours.

## 5. Do-not, reasons and exceptions

- Do not edit scripts, tests, fixtures, `consumer-design-notes.md`, ingest doc, or `SKILL.md` — sibling units own them; touching forks diffs. Exception: a revised brief from A.
- Do not delete the sitemap fallback or change the existing `shared-pack-*`/`sitemap-*` reason precedence for the no-supplied-pack route — that absence route is a locked decision owned by another leaf. Exception: none.
- Do not invent new HALT codes in the docs beyond what the scripts emit. Exception: none.
- No folder-rename or slug-derived defaults may remain — silently re-adding `<site_slug>` derivation recreates the bug being fixed. Exception: none.

Reasons restated: docs own call order and refusal surfacing only; the deterministic check lives in the script; the locked absence route is unchanged.

## 6. Ordered steps

Advisory size: 3 files, under 15 turns.

1. `whole-skill-setup.md`: rewrite step 3 (select → optional operator ask → init with flag), extend HALT Conditions (`LEAF_HALT` line or a `PACK_*` propagation line) and Verification checklist. (AC1)
2. `whole-skill-analysis.md`: step 12 forwards `manifest.technical_pack.root` when recorded. (AC2)
3. `service-page-coverage.md`: rewrite `shared_pack_root` (frontmatter + table + sourcing), add the verify step and `shared-pack-refused` reason, update checklists. (AC3)
4. Run section 7 command; record which planned reds remain (fixture legs are expected). (AC4)

## 7. Commands

```bash
cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun .claude/workflow/scripts/run-test-changed.ts
```

Expected: `test:ahrefs-env-runner` green; `test:backlink-pack-selection` reds limited to `ENOENT` on the missing `recordings/technical-pack-selection/output/findings.json` fixture.

## 8. Done-when, evidence and report

Three docs wired per ACs, no other files touched, one commit on your worktree HEAD (e.g. `docs(backlink): wire technical pack selection through setup/analysis/coverage`); return commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
