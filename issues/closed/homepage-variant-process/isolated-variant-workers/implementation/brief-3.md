# Brief 3: Mockup skill B (builder + kit + page + assembler)

## 1. Goal

Land plan D5, D6, D7. After this, `variant-builder.md` is the Lens-safe isolated builder, kit carries the functional contract, page surfaces drop engine citations, and assembler Step 2 ignores `assets/`.

## 2. Numbered acceptance criteria

1. `variant-builder.md` states Lens-safe rules, `data-section`, inline motion, capability-chosen native + JS path, visible content under reduced motion + JS-off, font delivery note; has no mandatory template, no fixed layout rules, no Google-only rule, no whole-assignments read, no variant-01 case, no DNA/tier mapping; keeps `one_of` line 60 (plan A7).
2. Font rule: `google|system|licensed-local|hosted-kit` only when brief lists it available; needed-but-unavailable → `access.status: missing` + owner, run stops at font check; builder never stages binaries; staged-font fixture brief renders its font name (plan A8).
3. `kit/contracts.md` (functional contract + checklists), `kit/quickref.md` (bindings + on-demand load), `kit/pattern-mockup-template.html` (optional example, relative/scheme refs only, no Google Fonts 8-9) (plan A6/A9).
4. `page-builder.md` 198/242 + `page-assembler.md` 208 reuse the chosen variant's own code with zero `animation-strategy` refs; `variant-assembler.md` Step 2 globs top-level `variant-*.html`, ignores `assets/` (plan A6/A13).

## 3. Read-first list

- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`
- `.claude/skills/design-create-mockup/kit/contracts.md`
- `.claude/skills/design-create-mockup/kit/quickref.md`
- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`
- `integrations/lens/README.md` (Lens-safe rules)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files:
- REWRITE `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` (1-297) except `one_of` block.
- EDIT `kit/contracts.md` (31-47, 49-57, 69-89, 107), `kit/quickref.md` (6-8, 62-64), `kit/pattern-mockup-template.html` (header + refs).
- EDIT `subroutines/build/page-builder.md` (198, 242), `subroutines/finalize/page-assembler.md` (208), `subroutines/finalize/variant-assembler.md` (Step 2, 79-87).

Literals:
- Allowed asset exts: `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf`, <10 MiB each. Refs relative or scheme-qualified, never root-absolute. No custom cursor / scroll lock / preloader.
- Font note: `<script type="application/json" id="font-delivery">{"assets_root":"assets","fonts":[...]}</script>` with entry `{family, roles, faces[{weight_min,weight_max,style}], variable_axes[{tag,min,max}], language_coverage[], source: local|provider-embed|google|system, files[{path,weight_min,weight_max,style}], embed_url|null, license_evidence, access:{status: granted|missing|not-needed, evidence, owner: client|operator}, chosen_by: client|variant}`.
- Motion: inline style/script, e.g. `CSS.supports('animation-timeline: view()')` picks native else JS; nothing hidden unless JS ran; `prefers-reduced-motion: reduce` visible.

## 5. Do-not, reasons and exceptions

- Do not touch `variant-builder.md` `one_of` line 60, assembler Steps 1/3/4/5/6/7, `landing-variants`, planner carry-through: sibling-owned; exception is a revised brief.
- Do not reintroduce template/layout/Google-only/tier/CDN-resilience language: foreclosed by K3-A/M1-A; exception is a revised brief.
- Do not stage binaries or copy fonts in the builder: planner owns staging; exception is a revised brief.
- Do not widen to SKILL.md/routes/blueprints/hooks: other briefs own them; return mismatch on overlap.
- Restated: exclusions protect sibling steps and locked foreclosures; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. `variant-builder.md` (criteria 1-2): derive checks first (grep banned strings = red), then rewrite process (injected brief + reads → on-demand → build → write). Verify banned absent, required present, font halt + note schema present.
2. Kit (criterion 3): edit contracts/quickref/template. Verify checklist text, bindings, template label + ref scan.
3. Page + assembler (criterion 4): reword 3 page lines, rewrite Step 2 glob. Verify zero engine refs + glob text.
4. Fixture font render: run `inject-context.ts --render` on the staged-font handoff from brief 1; confirm the font name appears.
5. Run section 7 command.

Advisory size: about 7 files, under 32 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted grep/render results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
