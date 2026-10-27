# Worker brief 3 — blueprint phase inputs (plan U3, D9)

Worktree: `/home/ivan/.akrogon/worktrees/framework/gallery-brand-required-u3` (detached at the leaf's test commit `35c0af4b3`). Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

The `lens-client-review` phase of four blueprints names `gallery_presentation` as a phase input resolved by the handoff writer from the project's design-system `tokens.yaml`, with source token paths logged. Implements plan D9 / brief criterion 4.

## 2. Acceptance criteria

The `**Input:**` list inside each `lens-client-review` phase gains one bullet for `gallery_presentation` covering: six `brand_tokens` values (accent, on_accent, background, surface, text, font_family) resolved by the handoff writer from the project's design-system `tokens.yaml`; the source token path of each value written to the execution log; `font_delivery` carrying the design system's recorded font note (`{assets_root, fonts[]}`) whenever `font_family` names a non-system family. Exact wording may follow each file's own Input style.

- `.claude/workspaces/website/blueprints/ecommerce-website.md` — `### Phase 4e-r: Lens Client Review` Input block (~line 856)
- `.claude/workspaces/website/blueprints/local-business-website.md` — `### Phase 4b-r: Lens Client Review` Input block (~line 865)
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `### Phase 4b-r: Lens Client Review` Input block (~line 866)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `#### Phase 3b-r: Lens Client Review` Input block (~line 663)

## 3. Read-first list

- The four blueprint files above, each one's `lens-client-review` phase section
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the four blueprint markdown files only. One Input bullet each; no other prose, no phase tables, no contract tables touched.

## 5. Do-not, reasons and exceptions

- Write or edit no test, fixture, code, skill file or schema — sibling units own those. No exception.
- Do not touch phases other than `lens-client-review` (e.g. `mockups-refine`, `site-client-review`). No exception.
- Scope conflicts → mismatch to A; exception is a revised brief.

## 6. Ordered steps

1. For each of the four files, locate the `lens-client-review` phase `**Input:**` block and add the single `gallery_presentation` bullet per section 2.
2. Run `contracts:verify` and `skills:scan` (section 7); both must exit 0.
3. Commit the four files, one commit.

Advisory size: 4 files, ~12 turns.

## 7. Commands

```bash
akrogon run-check --name contracts-verify -- bun .claude/workflow/scripts/contracts-verify.ts
akrogon run-check --name skills-scan -- bun .claude/hooks/scripts/scan-skill-shape.ts
```

## 8. Done-when, evidence and report

Done when: each `lens-client-review` Input lists `gallery_presentation` with the tokens.yaml resolution + log requirement, both checks exit 0, and one commit on the detached HEAD holds only the four blueprint files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
