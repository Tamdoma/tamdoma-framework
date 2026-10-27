# Worker brief 2 — publish contract docs (plan U2, D7)

Worktree: `/home/ivan/.akrogon/worktrees/framework/gallery-brand-required-u2` (detached at the leaf's test commit `35c0af4b3`). Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

`connectors/publish` declares `gallery_presentation` a required input; its Step 2 always passes `--presentation` and serializes the input unconditionally; a publish handoff without a complete presentation halts `INVALID_HANDOFF` before the gallery is generated. Implements plan D7.

## 2. Acceptance criteria

1. `subroutines/connectors/publish.md` frontmatter: `gallery_presentation` moves from `inputs.optional` to `inputs.required`, description updated to name the six required `brand_tokens` values (accent, on_accent, background, surface, text, font_family) and the optional `font_delivery` note (`{assets_root, fonts[]}` with non-generic named families).
2. Publish.md Step 2 command line drops the `[...]` around `--presentation` (always passed) and its `--presentation` value stays `<deliverable_dir>/_lens-review/gallery-presentation.json`; the serialization paragraph loses "When the handoff carries" and states the input is serialized before every generator dispatch. Step 2.5's prose notes `_font-delivery.json` as a staged member when the presentation carries `font_delivery`. Step 2.9's prose notes the gate also covers the staged `index.html` through `_font-delivery.json`.
3. `SKILL.md` `inputs.variants` entry for `connectors/publish`: `gallery_presentation` moves to `required` with a matching description (six brand values, `font_delivery` note).
4. After the edit, the committed fixture case `handoff-publish-missing-presentation` in `verify-connector-fixtures.ts` reports `INVALID_HANDOFF` naming `gallery_presentation` (subroutine manifests are flatMapped by `resolveEffectiveInputManifest` for the `default` route), and `handoff-valid-client-review` stays green.

## 3. Read-first list

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — the file under change
- `.claude/skills/dev-lens-connector/SKILL.md` — the `connectors/publish` variant block (~line 52-75)
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` (routed subroutine manifests replace the skill manifest)
- `.claude/skills/dev-lens-connector/fixtures/handoffs/{client-review,invalid-missing-presentation}.json` — the two contract fixtures
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/SKILL.md`

Edits are documentation/frontmatter only — no code, no schema. The halt literal is `INVALID_HANDOFF`, produced by the existing manifest-driven handoff validation; publish.md gains no new halt code. Keep every other sentence untouched where possible.

## 5. Do-not, reasons and exceptions

- Write or edit no test or fixture — committed; a red planned test other than `handoff-publish-missing-presentation` is a mismatch returned to A. Generator/gate cases stay red until the sibling unit lands — not yours to chase. No exception.
- Do not move `gallery_presentation` to required in `data/lens-connector-handoff.schema.json` — the schema is shared by every route; U1 owns it anyway. No exception.
- Do not touch generator/stager/gate code or blueprints — other units own them. No exception.
- Do not reword unrelated halt prose. No exception.
- Scope conflicts → mismatch to A; exception is a revised brief.

## 6. Ordered steps

1. `publish.md` frontmatter: move the `gallery_presentation` entry to `required`, rewrite its description (six brand values verbatim; `font_delivery` optional note; serialized to `_lens-review/gallery-presentation.json`).
2. Step 2 command line: `--presentation` unconditional; paragraph rewrite per AC2 (keep the "loose working input / outside publish_dir" sentences).
3. Step 2.5 + Step 2.9 prose one-line amendments per AC2.
4. `SKILL.md` `connectors/publish` variant: move `gallery_presentation` to `required`, same description.
5. Run section 7 commands; `handoff-publish-missing-presentation` must flip to PASS and `handoff-valid-client-review` stays PASS. Generator/gallery/selection cases stay red (sibling unit) — expected, not your defect.
6. Commit both files, one commit.

Advisory size: 2 files, ~15 turns.

## 7. Commands

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
akrogon run-check --name lens-connector -- bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts
akrogon run-check --name contracts-verify -- bun .claude/workflow/scripts/contracts-verify.ts
akrogon run-check --name skills-scan -- bun .claude/hooks/scripts/scan-skill-shape.ts
```

## 8. Done-when, evidence and report

Done when: publish.md and SKILL.md declare the required input, Step 2 always passes `--presentation`, `handoff-publish-missing-presentation` is PASS, `handoff-valid-client-review` is PASS, `contracts:verify` and `skills:scan` exit 0, and one commit on the detached HEAD holds only the two owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
