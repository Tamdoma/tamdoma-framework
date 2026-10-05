# Sub-brief U3 — Production manifests, skill routes, sitemap note

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/extension-routes-u3` (you run inside it; paths below are relative to it).

## 1. Goal

Plan decisions D3, D4, D5. Make every shipped extension manifest free of `subroutines:`: inserted phases name `route:` instead, and the fixture contribution drops its `subroutines` entry keeping `inputs` only. Add the new skill `routes:` entries those routes name. Move the sitemap note so `build-verify` stands alone. Plan.md decisions D1-D10 are the contract; this brief covers D3/D4/D5 only.

## 2. Numbered acceptance criteria

1. `.claude/extensions/redirect-continuity/extension.yaml` has zero `subroutines:` keys; its six phases name exactly: `redirect-inventory-crawl`→`route: redirect-inventory`, `redirect-map-proposal`→`route: proposal`, `redirect-map-review`→`route: review-and-freeze`, `redirect-map-emission`→`route: emission`, `redirect-rebuild`→`route: build-verify`, `redirect-continuity-verify`→`route: redirect-continuity`. All other fields unchanged.
2. `.claude/extensions/fixture-extension-proof/extension.yaml` has zero `subroutines:` keys; `fixture-evidence-capture` keeps `route: fixture-final`; `fixture-evidence-review` gains `route: invariant-adherence`; the contribution carries `target_phase` + `inputs` only.
3. `dev-build-astro` SKILL.md `routes:` gains `build-verify: [phases/build-verify]` (exactly one entry; no `phases/verification-gates`).
4. `test-audit-technical-seo` SKILL.md `routes:` gains `redirect-inventory: [prep/redirect-inventory]`.
5. `dev-build-redirects` SKILL.md `routes:` gains `proposal: [phases/propose-map]`, `review-and-freeze: [phases/review-and-freeze]`, `emission: [phases/emit-map]`; `default` unchanged.
6. `phases/build-verify.md` carries the sitemap finalizer note (see steps). `whole-skill-default.md` keeps it too.
7. `bun run hooks:parity` and `bun run contracts:verify` pass in this worktree.
8. `grep -rn "subroutines" .claude/extensions/*/extension.yaml` returns nothing.

## 3. Read-first list

- `.claude/extensions/redirect-continuity/extension.yaml` — the file being rewritten; `subroutines:` at :14, :26, :39, :48, :58, :71.
- `.claude/extensions/fixture-extension-proof/extension.yaml` — `subroutines:` at :14 and contribution at :20-23.
- `.claude/skills/dev-build-redirects/SKILL.md` — pattern to copy: `routes:` map with `default:` first, then named entries as two-space-indented lists.
- `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/skills/test-verify/SKILL.md` — routes maps; `test-verify` already has `redirect-continuity` and `invariant-adherence`, no change.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` :1375-1390 — the sitemap note source.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — note destination; it already contains `npm run build` and a **Verification:** list.
- This skill folder's `ponytail.md` (already read by A): smallest working diff, no rewrites beyond what is listed.

## 4. Change list and needed interfaces

- `.claude/extensions/redirect-continuity/extension.yaml`: in each of the six phases replace the trailing `subroutines:` list with `route: <name>` at the same indentation/position. Names per criterion 1.
- `.claude/extensions/fixture-extension-proof/extension.yaml`: drop the `subroutines:` list under `fixture-evidence-capture`; add `route: invariant-adherence` to `fixture-evidence-review`; in the contribution drop the `subroutines:` entry.
- SKILL.md files: add entries inside the existing `routes:` frontmatter map, same indentation style as siblings (two spaces, `name:` then `    - entry`). Keep alphabetical-ish/local order consistent with each file.
- `build-verify.md`: append (near its `npm run build` / Verification block) the sitemap note verbatim from `whole-skill-default.md`: "The `astro:build:done` sitemap finalizer is the only post-build sitemap mutator. It prunes rendered noindex routes and collapses a single remaining chunk before the build command returns. Do not run a second prune command or hand-edit `sitemap({ filter })` in `astro.config.mjs`." Keep whole-skill-default unchanged.

Prerequisites landed: none (this is wave 1). Paths this unit owns are listed above. Shared test resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/**`, test fixtures, or `extension.schema.yaml` — those are other units; editing them here collides on shared ownership.
- Do not touch `test-verify/SKILL.md` — both needed routes already exist; an unneeded diff is scope creep.
- Do not touch `emdash-*` or `journey-strategy-buildout` extensions — they carry no `subroutines:` keys.
- Do not rewrite phase names, `inputs`, or `scope` fields — criterion 3 of the leaf brief names routes only; extra churn breaks review.
- Do not modify `whole-skill-default.md` — the note moves by copy, not by cut; the 207K default route still documents the same build.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: edits are confined to the six listed paths plus `build-verify.md`; anything outside returns a mismatch, except a revised brief authorizing it.

## 6. Ordered steps

1. Read the three SKILL.md files' `routes:` blocks and the two extension manifests.
2. Edit `redirect-continuity/extension.yaml` (criterion 1).
3. Edit `fixture-extension-proof/extension.yaml` (criterion 2).
4. Edit the three SKILL.md routes maps (criteria 3-5).
5. Append the sitemap note to `build-verify.md` (criterion 6).
6. Run the commands (section 7); confirm criteria 7-8.
7. Commit only these paths on this worktree's detached HEAD; message: `feat(extensions): replace inserted-phase subroutines with named routes`.

Advisory size: about 6 files, under 30 turns.

## 7. Commands

Run in this worktree:

```
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and the commit exists. Report back: the commit ID, `grep -rn "subroutines" .claude/extensions/*/extension.yaml` output (empty), and the two command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
