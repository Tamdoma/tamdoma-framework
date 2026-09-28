# Brief-6: docs for bindings, writer, gate, pairing (W2-W8)

## 1. Goal

Update the seven docs the plan names so no stale claim survives (plan D2, D3, D6, D7).
Prerequisites landed: F1, F3, G1 (content reference; this unit edits docs only). This unit owns the
seven doc files below and nothing else.

## 2. Numbered acceptance criteria

- A1: `dev-build-astro/subroutines/phases/page-assembly.md`: batch workers return one binding per page
  (plan D3 rules) in the batch result, mirroring the `forms-config-v1` collection pattern; CUSTOM and
  named-template branches record one binding per collection entry for dynamic routes.
- A2: `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`: new steps collect bindings
  into `[output_path]/.page-bindings.json`, emit bindings for kit-written pages (404, thank-you
  variants, form-error; `data_file` only when a same-stem project data file exists), install
  `kit/pattern-page-map-writer.cjs` byte-identical, ensure the `page-map` config hook; frontmatter
  `outputs_written` and the validation checklist extended.
- A3: `dev-build-astro/kit/pattern-astro-config-template.mjs`: `page-map` integration block added
  beside the sitemap-finalizer block (import plus `astro:build:done` hook calling
  `writePageMap(fileURLToPath(new URL('.', import.meta.url)))`).
- A4: `dev-build-astro/subroutines/phases/whole-skill-default.md`: the kit-copy step (near the
  sitemap/site-url copies) also copies `kit/pattern-page-map-writer.cjs` byte-unchanged beside the config.
- A5: `dev-build-astro/subroutines/phases/verification-gates.md`: Gate 3 page-map section with the
  gate command, one failure-recovery row, and one report-template row. Codes cited verbatim from the
  plan interfaces (`PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`, `PAGE_MAP_MISSING_ROUTE`,
  `PAGE_MAP_EXTRA_ROUTE`, `PAGE_MAP_DATA_ROUTE_MISMATCH`).
- A6: `render-paragraph-coverage/INDEX.md`: Contract, Pairing, and Exit Codes sections rewritten for
  map-only pairing (no composition-maps lookup, no final-segment fallback) and `MISSING_PAGE_MAP`.
- A7: `test-verify/subroutines/verify/render-coverage.md`: Read block updated (map instead of
  composition maps for pairing) and both halt-code lists gain `MISSING_PAGE_MAP`; the repair-unit
  paragraph (line 62) untouched.
- A8: Grep over the seven files finds no remaining claim that pairing uses composition maps or final
  segments (outside explicitly historical text, of which there should be none).

## 3. Read-first list

- The seven files under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u6/.claude/skills/`
  (same relative paths as above)
- The landed writer and gate for exact names/codes:
  `.../dev-build-astro/kit/pattern-page-map-writer.cjs`,
  `.../dev-build-astro/scripts/verify-page-map.js` (do not edit)
- Plan D2/D3/D6/D7 plus interfaces: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: exactly the seven docs. Keep edits surgical: add/replace the named sections, preserve all
unrelated text. Frontmatter shape must stay valid (`contracts:verify` checks `outputs_written` shape).
Binding entry shape to cite: `{route, data_file, template, sources}` per the plan interfaces example.

## 5. Do-not, reasons and exceptions

- Do not edit SKILL.md frontmatter, code, schemas, registries, or fixtures: owned by other units or
  frozen. Exception: none.
- Do not invent codes, paths, or behaviors not in the plan or landed files: docs cite, never define.
  Return a mismatch with evidence on conflict. Exception: a revised brief from B.
- Do not reword unrelated sections: diff noise hides the contract change. Exception: none.
- Restated: no adjacent files (unit ownership), no invention without a revised brief (docs follow
  code), no drive-by rewrites (reviewable diffs).

## 6. Ordered steps

1. Read the plan interfaces plus each doc's relevant section. Edit A1-A4 (build-side docs).
2. Edit A5-A7 (gate plus coverage docs).
3. Run the A8 greps; fix stragglers.
4. Run install plus section 7 commands.

Advisory size: 7 files, under 20 turns. If clearly beyond that, return a mismatch with evidence
instead of a rushed pass.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u6`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

No other suite; targeted proof is the step-3 greps.

## 8. Done-when, evidence and report

Done when A1-A8 hold with pasted grep results. Commit only the seven docs on the detached worktree
and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
