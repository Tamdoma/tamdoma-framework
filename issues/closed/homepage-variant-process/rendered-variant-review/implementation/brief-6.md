# Brief 6: Lens publish-set staging + evidence check

## 1. Goal

Build `stage-publish-set.ts` + `check-review-evidence.ts`, wire `publish.md` Steps 2.5/2.6, extend `verify-connector-fixtures.ts` per plan D16, D17.

## 2. Numbered acceptance criteria

1. `stage-publish-set.ts --variants-dir <dir> --round <n> --out <deliverable_dir>/_lens-publish/round-NNN/` copies the generated gallery, the intended HTML (round 1: the 3 variants; later rounds: `final.html`), and only the local assets that HTML references. Plans, briefs, `_variant-review/`, `_lens-review/`, Markdown, YAML never copied.
2. `check-review-evidence.ts --publish-dir <dir> --summary <summary.json> --round <n>` runs before upload: round 1 needs a present summary with `accepted: true` and every staged file's SHA-256 equal to the summary `files[]`; missing summary ends `HALT: REVIEW_EVIDENCE_MISSING`; mismatch or unaccepted ends `HALT: REVIEW_EVIDENCE_STALE`; a staged set with no variant HTML fails; later rounds need `final.html` and record `review: none (refine round)`; round comes from `session.json`.
3. `publish.md` gains Step 2.5 (run staging) and Step 2.6 (run evidence check); Step 3 uploads the staged directory as `<publish_dir>`; Step 6 keeps the checked hashes in `publish.json`.
4. `bun run test:lens-connector` covers without uploading: clean set, changed asset, missing summary, failed review, stale HTML, empty glob, later round with no `final.html`; plus staging excludes plans/briefs/evidence. Exits 0.

## 3. Read-first list

- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Steps 1-3, 6 (insertion points; Step 2.9 belongs to another leaf, do not touch)
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` (`listVariantFiles`, gallery emit; reuse, do not duplicate)
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` (session/round reads)
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` header + one halt-path case (pattern to copy)
- Brief-3's landed summary schema in `rendered-variant-review.md` (`files: [{path, sha256}]` per variant)
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- New `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`: parse args; list intended HTML via `listVariantFiles`-style glob on `--variants-dir` (round 1: `variant-*.html`; later: `final.html`); extract local asset refs (`src`/`href`, skip http/data/root-absolute); copy gallery (regenerate via `generateGalleryHtml` or copy the passed gallery file; simplest working option wins) + HTML + assets to `--out`; refuse to copy `.md`/`.yaml`/`.yml`, `_variant-review/`, `_lens-review/`, plans, briefs.
- New `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`: parse args; read staged files, sha256 each; load summary JSON; apply criterion-2 rules; print `HALT: ...` literal and exit nonzero on failure, else print ok + the hash list for Step 6.
- `publish.md`: insert Steps 2.5/2.6 between 2 and 3; Step 3 `<publish_dir>` = staged dir; Step 6 records checked hashes. Leave all other steps byte-identical.
- `verify-connector-fixtures.ts`: add cases per criterion 4 using temp dirs; no upload dispatch, no network.

## 5. Do-not, reasons and exceptions

- Do not touch `publish.md` Step 2.9 or font-license logic (client-font-delivery owns them). Exception: none.
- Do not simulate Lens, serve, or upload in tests (plan excludes Lens testing). Exception: none.
- Do not duplicate gallery/variant listing logic; reuse `generate-gallery.ts` exports. Exception: return a mismatch with evidence if reuse is impossible.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: Step 2.9 frozen, no Lens simulation/upload, reuse gallery helpers, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Write `stage-publish-set.ts` (criterion 1).
2. Write `check-review-evidence.ts` (criterion 2).
3. Edit `publish.md` Steps 2.5/2.6, Step 3, Step 6 (criterion 3).
4. Extend `verify-connector-fixtures.ts` with the criterion-4 cases; run red (break one expectation), then green (criterion 4).
5. Run section 7 commands.

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify` (this is the changed-tests command; there is no `test_changed` script)
- Targeted: `bun run test:lens-connector`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted output of both commands. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
