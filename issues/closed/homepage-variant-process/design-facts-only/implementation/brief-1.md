# Brief 1: design-system kit files (tokens template, typography, quickref, md template)

## 1. Goal

Cut the design-system kit down to client facts per plan D1, D2, D5, D13. Files live under `.claude/skills/design-create-design-system/` in the worktree.

## 2. Numbered acceptance criteria

1. `kit/pattern-tokens-template.yaml` has no `motion:` block and no `google_fonts_url` key.
2. Same file has `primitive.typography.client_fonts: {assets_root, fonts: []}` and each font entry documents exactly the fields `family`, `roles`, `faces`, `variable_axes`, `language_coverage`, `source`, `files`, `embed_url`, `license_evidence`, `access`. `source` is one of `local`, `provider-embed`, `google`, `system`. `font_family.heading`/`body` hold a family only for client-supplied roles.
3. `accessibility.reduced_motion` and the color/contrast blocks stay untouched.
4. The commented `photo_treatment` block carries no overlay, filter, aspect-ratio, object-fit, or radius values or examples; it states client-rules-only with per-rule source.
5. `subroutines/tokens/typography-scale.md` records client fonts from any source plus the operator-tooling system mode (`source: system`, `access.status: not-needed`, `embed_url: null`), with no Google mandate and no rejected-fonts list outside that mode.
6. `kit/quickref.md` typography and photo lines match criteria 2, 4, 5.
7. `kit/design-system-template.md` font-import section and motion rows (4.5 table) match the new shape; no Google mandate, no motion tokens.
8. Owned-files Google grep returns nothing for the four files above.

## 3. Read-first list

- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (lines 100-130, 180-225)
- `.claude/skills/design-create-design-system/subroutines/tokens/typography-scale.md`
- `.claude/skills/design-create-design-system/kit/quickref.md`
- `.claude/skills/design-create-design-system/kit/design-system-template.md` (sections 3.2, 4.5)
- Copy this existing pattern: the YAML comment style and token layout already in `pattern-tokens-template.yaml`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/pattern-tokens-template.yaml`: delete `motion:` block (189-203), delete `google_fonts_url` (113), add `client_fonts` block under `primitive.typography` with `assets_root: ""` (relative to the tokens file dir) and a commented `fonts:` entry showing all 10 fields with types. Rewrite commented `photo_treatment` block: no example values, each rule names its source.
- `subroutines/tokens/typography-scale.md`: rewrite Process/Output/Validation to record client fonts (any source) and the operator-tooling exception. System entry: `source: system`, `access: {status: not-needed, evidence: "operator tooling UI", owner: operator}`, `embed_url: null`, `files: []`, stacks `system-ui, -apple-system, Segoe UI, Roboto, sans-serif` / mono `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- `kit/quickref.md`: step 4 line and Key Rules font line rewritten; step 4.5 line to client-rules-only.
- `kit/design-system-template.md`: section 3.2 font import becomes client-font delivery facts (import URL only when a client font has an `embed_url`; omit for system mode); section 4.5 motion table deleted.

FontEntry shape (exact field names): `family: string`, `roles: string[]`, `faces: {weight_min: int, weight_max: int, style}[]`, `variable_axes: {tag, min, max}[]`, `language_coverage: string[]`, `source: local|provider-embed|google|system`, `files: {path, weight_min, weight_max, style}[]`, `embed_url: string|null`, `license_evidence: string`, `access: {status: granted|missing|not-needed, evidence, owner: client|operator}`.

## 5. Do-not, reasons and exceptions

- Do not touch `SKILL.md` (brief 2 owns it); reason: avoid edit collisions; exception: none.
- Do not touch `scripts/verify-token-contrast.ts` (brief 6 owns it); reason: same; exception: none.
- Do not change color, contrast, or `reduced_motion` blocks; reason: brief criteria 2-3 keep them; exception: none.
- Do not invent new token fields beyond the plan interfaces; reason: sibling leaves consume the exact literals; exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: SKILL.md, the contrast script, color/contrast/reduced_motion, and new fields are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Template file: apply D1/D5 edits (criteria 1-4). Verify by reading the edited ranges.
2. Typography subroutine rewrite (criterion 5).
3. Quickref + md template edits (criteria 6-7).
4. Run the owned-files Google grep over the four files; expect zero matches (criterion 8). Red evidence: run the grep before edits and paste the matches.
5. Run section 7 command.

Advisory size: 4 files, under 16 turns.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only this command plus the section 6 grep. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and the section 7 command passes. Paste the grep output (before/after) and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
