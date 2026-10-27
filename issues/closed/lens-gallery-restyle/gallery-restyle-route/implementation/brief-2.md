# Brief U2 — connector contract docs (gallery-restyle-route leaf, wave 1)

## 1. Goal

Implement plan decisions D6–D7: the new `connectors/restyle` subroutine document and the `dev-lens-connector` SKILL.md updates declaring `restyle: [connectors/restyle]`. Docs only — another worker owns the scripts this subroutine sequences.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md` exists with valid subroutine frontmatter (same shape as `pull.md`/`publish.md`): `inputs.required` = `deliverable_dir` (path), `gallery_presentation` (object); `inputs.optional` = `gallery_title` (string). Outputs: `review_url`, `publish_state`.
2. The subroutine sequences: session facts (publish Step 1 semantics, no round allocation, no provision) → serialize `gallery_presentation` to a system temp path (NOT `_lens-review/gallery-presentation.json` — a refusal must change no file) → `restyle-prepare.ts` → Step 2.9 font gate on the round dir → `bun run integration lens upload --dir <round dir> --agent-acknowledged-write true --connector-handoff <handoff>` → served fetch + `restyle-verify-served.ts` → `restyle-publish-state.ts` → report the recorded `session.review_link` URL. It never runs `ensure-review-link`.
3. `.claude/skills/dev-lens-connector/SKILL.md`: `routes:` gains `restyle: [connectors/restyle]`; `variants:` gains a `when: {target: connectors/restyle}` entry with the same required/optional inputs (mirror the publish variant's shape); subroutine table gains a `connectors/restyle` row; the description line mentions restyle; the local-planning sentence gains a restyle-shaped mapping (`connectors/restyle` for a gallery-restyle objective).
4. The subroutine text makes explicit: `MOCKUP_CONTENT_NOT_SERVED` halt on the identity round-trip when the served gallery lacks the title, links or `--gallery-*` style declarations; `UPLOAD_COMMAND_UNAVAILABLE` gate reuses the same `integrations/lens/config.yaml` commands check; prep refusal exits propagate with their named cause.

## 3. Read-first

- `plan.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/plan.md` — D5–D7, interfaces.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Steps 1, 2.9, 3, 5, 6 to mirror.
- `.claude/skills/dev-lens-connector/subroutines/connectors/pull.md` — smallest single-shot subroutine shape + frontmatter.
- `.claude/skills/dev-lens-connector/SKILL.md` — routes map, variants manifests, subroutine table, invariants.
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` — codes to reuse verbatim; add none.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Script CLIs the subroutine calls (owned by U1, land in parallel — write the doc against these signatures):

- `bun .claude/skills/dev-lens-connector/scripts/restyle-prepare.ts --deliverable-dir <dir> --presentation <temp-path>`
- `bun .claude/skills/dev-lens-connector/scripts/restyle-verify-served.ts --served <path> --index <path>`
- `bun .claude/skills/dev-lens-connector/scripts/restyle-publish-state.ts --deliverable-dir <dir>`
- Font gate: `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir <_lens-publish/round-NNN>`

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md` (new)
- `.claude/skills/dev-lens-connector/SKILL.md`

No prerequisites; disjoint from U1 (scripts) and U3 (blueprints). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit any `.ts` script or test — U1 owns them; a wrong CLI signature is a mismatch to A.
- Do not add a `restyle` entry to the `default` route or change `route:` values in blueprints — U3's lane and wrong semantics; restyle rides `handoff.route` overrides only.
- Do not add halt codes or schema fields — the existing inventory covers restyle.
- Keep `index.html`/gallery-only semantics consistent with publish.md's Step 6 wording.
- Scope conflict → return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Write `restyle.md` (criteria 1, 2, 4).
2. Edit `SKILL.md` (criterion 3).
3. Run the contract checks in section 7.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `bun .claude/workflow/scripts/contracts-verify.ts`
- `bun .claude/hooks/scripts/scan-skill-shape.ts`

Keep output you cite through `akrogon run-check --name <label> -- <cmd>`; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Both contract checks exit 0 on your worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
