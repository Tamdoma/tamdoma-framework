# Brief 9: runbook, README, v2 manifest, prose sweep

## 1. Goal

Rewrite the satellite runbook and workspace docs off the legacy route
while preserving test-pinned sentences, and clear the prose search
hits. Checklist C1.20-C1.24, C1.26 (evidence), C3.4, C3.6, C3.7.

## 2. Numbered acceptance criteria

1. `satellite-network/runbook.md`: Entry and Prerequisites rewritten
   to the v2 route; v1 Phase Reference table, v1 Failure Modes rows,
   Resume And Force Reset (replaced with halted-only resume, no
   `--from-phase`), Legacy Old-Contract Rebuild, Partial Deploy
   Recovery, and Idempotency sections deleted; Status Refresh keeps
   the `admin-bootstrap-operator-ds` / `idempotent no-op` sentences
   and drops the wrapper-debounce sentence; Domain Purchase keeps
   `dev-cf-domain-purchase` + `sequential`; Commands table keeps all
   rows with resume reworded to halted-only; the v2 section's
   frozen-network paragraph rewritten (no "stay on v1" path; frozen
   networks take only shutdown); Fixture Replay reworded (no Stage
   A/B Astro builder).
2. `satellite-network/README.md`: `:46` rewritten (no init writes
   0.3.0 anymore) and `:119` reworded (`anonymized DOM`); `:160`
   keeps only non-legacy wording; the `Per-Site Folder Ownership`
   section content preserved.
3. `blueprints/satellite-network-v2.md:110` Verification section:
   the runner validates only this manifest now.
4. `arch-discover-page-schema/process.md`: Downstream Contract 2
   (`dev-anonymize-dom`) deleted; contract 3's 0.3.0 legacy sentence
   trimmed to the renderer-only rule.
5. `dev-build-astro/subroutines/phases/whole-skill-default.md:257`:
   the `satellite-network` scope / `scopedStyleStrategy` sentence
   deleted.
6. `meta-create-blueprint/SKILL.md:201,210`: pure-manifest example
   repointed at `satellite-network-v2.md`.
7. `backlink-portfolio-audit.md:109,259` (`legacy`) and
   `data-led-pr-campaign/.../research-bundle.md:19` (`anonymized`)
   reworded with meaning preserved (unrelated vocabulary).
8. Report evidence returned: the criterion-2 caller paths confirmed
   present (`landing-pages/blueprints/advertising-landing-page.md`,
   `website/blueprints/{ecommerce,local-business,national-brand,technical-seo-fix}.md`,
   `arch-plan-satellite-network/scripts/link-allocator.ts:115`,
   `dev-render-satellite/scripts/site-dist.ts:19`).
9. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/workspaces/seo/satellite-network/runbook.md` (full file)
- `.claude/workspaces/seo/satellite-network/README.md`
  (~40-50, ~110-130, ~155-165)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
  (~100-115)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the v2 manifest's own phase list and the
  coordination-registry row 7/8 pinned sentences (keep verbatim in
  meaning).

## 4. Change list and needed interfaces

- Edit the prose files in criteria 1-7; no code changes.
- Test-pinned sentences that must survive: runbook
  `dev-cf-domain-purchase` + `sequential` (registry row 7),
  `admin-bootstrap-operator-ds` + `idempotent no-op` (row 8); README
  ownership section (`05-design-system`, `not a valid phase result`).
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not delete or reword the pinned sentences in section 4: two
  suites assert them.
- Do not edit code or other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: pinned-sentence edits break the blueprint and
  wrapper suites; scope changes need B. Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 9 setup).
2. Runbook rewrite (criterion 1); grep the deleted section titles to
   prove absence and the pinned sentences to prove presence.
3. README, v2 manifest, arch process edits (criteria 2-4).
4. Whole-skill-default sentence, meta example, backlink,
   research-bundle (criteria 5-7).
5. Confirm the caller paths and paste them into the report
   (criterion 8).
6. Section 7 command (criterion 9).

Advisory: about 9 files, under 36 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
