# Brief 6: skill docs and admin rewrite

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Plan D13 (docs part), D17, D19, checklist item 14.

## 1. Goal

Update every doc the plan names so no inventory, stale-flag, or Skill-call prose survives, and confirm the contract scans stay green.

## 2. Numbered acceptance criteria

- G1 `SKILL.md` catalog, description (40-80 words), contract, and validation sections describe the sitemap plus manifest source and cycle commit; all seven check phrases and the `phases/per-network` plus `drip-suggestions.json` strings remain.
- G2 Quickref wrapper flags, page source, `--apply` behavior, and failure codes rewritten (`STALE_PAGE_INVENTORY` gone, `UPDATE_*` added); subroutine rename applied with content rewritten; preflight and atomic-write lines fixed; sources note freshness section deleted.
- G3 Admin skill runs the engine over Bash with `--apply`, documents the D23 receipt algorithm and the verbatim parent entry with epoch-ms versus ISO skip rule and none case, keeps `drip_history` plus STATUS steps, and forbids Skill invocation.
- G4 Workspace README drip paragraph names the sitemap plus manifest source; self-match-safe grep shows no inventory or stale-flag prose left in the skill tree (excluding `plan.md` history); `skills:scan` and section 7 pass.

## 3. Read-first list

- `SKILL.md`, `kit/quickref.md`, the three subroutine docs, `data/cadence-defaults.sources.md`, `scripts/verify-shape.ts` (word-count and phrase gates).
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`, skill-shape-contract fork rule, `enter-blueprint.ts` usage, v2 manifest bindings.
- `.claude/workspaces/seo/satellite-network/README.md` (Drip Cadence Contract paragraph only).
- Pattern to copy: neighboring admin skill step prose (short numbered steps, no decoration).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Rename `subroutines/prep/load-page-inventory.md` to `subroutines/prep/load-site-pages.md` via `git mv` (update frontmatter `name`); rewrite its body; fix the two other subroutine files' lines.
- `SKILL.md`: description rewrite (count words, currently 48, stay in 40-80); catalog rows for per-site inputs, load-site-pages, suggest-new-article, preflight; contract paragraph (engine writes bundles plus log; `--apply` on 0.4.0 commits one cycle atomically; 0.3.0 drip patch); validation paragraph (keep the seven phrases: schema conformance, persona provenance, no sibling targets, no self-targets, no self-replacements, banned-domain exclusions, cap conformance).
- Admin `SKILL.md`: keep frontmatter; steps per D17 with receipt shape `{network_id, cycle_id, sites, status}`, exit-code mapping, verbatim entry command, skip comparison, none case.
- README: rewrite the two inventory sentences only.
- Receipt algorithm facts: exit 0 plus log `cycle_id` set is `opened`; `UPDATE_CYCLE_OPEN` is `open_exists` (cycle from ledger); exit 0 plus null is `none`; other failures surface with no receipt.

## 5. Do-not, reasons and exceptions

- Do not touch code, tests, schemas, examples, or any doc line beyond the named ones; reason: minimal diff, other briefs own the rest; exception: none.
- Do not regenerate skill deps unless `contracts:verify` demands it; reason: generated file, never hand-edited; exception: verifier failure naming it.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: docs-only unit, generated files stay generated, and mismatches come back to B.

## 6. Ordered steps

1. Subroutine rename plus three doc rewrites (G2 first half); run `verify-shape.ts`.
2. `SKILL.md` plus quickref plus sources note (G1, G2 second half); run `verify-shape.ts` and `skills:scan`.
3. Admin rewrite (G3).
4. README paragraph plus final greps (G4, concatenated literals for absence checks).
5. Section 7. Advisory size: about 8 small files, under 20 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when G1-G4 hold with pasted scan, shape, and grep output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
