# Worker brief 3 — rule copies, copy check and docs (plan unit U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-relevance-review-u3`
Leaf branch base: `photo-relevance-review` @ `2fc7c7ec88` (detached, includes U1's record contract + rule constants)

## 1. Goal

Implement plan D2 and D6: the copy-check script that refuses drifted rule copies, and the four doc edits — reviewer subroutine, placement lane instructions, verify halt list, batch SKILL.md read restriction. Brief criterion 5 (plus the doc half of criterion 2's route wording).

## 2. Acceptance criteria

1. `check-photo-relevance-rule.ts` exists under `test-audit-satellite-network/scripts/`, exports `checkPhotoRuleSubroutines(paths?: Record<string,string>): string[]` and exits 0 on the live repo via `--check-subroutines` (nonzero + failure lines otherwise). It verifies `rendered-satellite-review.md` and `photo-gate.md` each carry `PHOTO_RELEVANCE_RULE_TEXT` and `PHOTO_RELEVANCE_RULE_VERSION` verbatim.
2. `rendered-satellite-review.md` requires one verdict per current `photos.json` entry, judged from the built page (dist HTML at the entry's url_path) and the asset bytes it references; states alt text, file names and prompts are not evidence; maps a fail verdict to the existing `photo` finding; carries the rule text and `1.0.0` verbatim; the review object example gains `photos`.
3. `photo-gate.md` placement-agent instructions carry the same rule text and version verbatim.
4. `test-rendered-satellite-batch/SKILL.md` allows read-only `06-images/photos.json`, the sitemap rows of its placed pages, and the built pages and assets those entries resolve to; every write restriction stays.
5. `rendered-review-verify.md` step 4 + Halts list name `PHOTO_VERDICTS_INVALID` and the route wording on `PHOTO_REPAIR_REQUIRED`.
6. `photo-relevance-rule.test.ts` green (do not edit it).

## 3. Read-first

- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — the precedent: `checkSubroutines` returning `FAIL <name>: <detail>` lines + `import.meta.main` CLI. Copy its shape and scale; scan only the two docs.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `PHOTO_RELEVANCE_RULE_VERSION`, `PHOTO_RELEVANCE_RULE_TEXT` (import them; no hand-copied rule text).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — Step 3 "Photos" paragraph + findings map + the example review object; keep the house voice.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — "Placement agent instructions" bullet list.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 4 wording + `## Halts` list.
- `.claude/skills/test-rendered-satellite-batch/SKILL.md` — the "Never read or write the manifest, batch assignments, sitemap, dist bytes, or assignment files" sentence in `## Work`.
- `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` — the contract (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- New `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts`: `checkPhotoRuleSubroutines(paths?: Record<"rendered-satellite-review.md"|"photo-gate.md", string>): string[]` — one failure line per file missing the rule text or the version; CLI `bun <file> --check-subroutines` prints `OK <doc>` lines on success, failure lines + exit 1 on drift, usage + exit 2 otherwise.
- `rendered-satellite-review.md`: rewrite the "Photos:" paragraph in Step 3 — every *current* `photos.json` entry gets exactly one `photos[]` verdict `{ entry_index, url_path, asset_href, rule_version, result, shows }`; the judged inputs are the built page at the entry's url_path (`<site_root>/07-build/dist/<url_path>/index.html`, `404.html` for `/404`) and the dist asset that page references whose bytes match `06-images/pages/<slug>/<file>` (the href form is `/assets/<slug>.<sha256-of-source[0:16]>.<ext>`); the rule text + `1.0.0` verbatim; fail verdict → `photo` finding on that entry (same `photos_path`/`entry_index`/`failure` shape). Add `"photos": [...]` to the example review object.
- `photo-gate.md`: add one bullet in "Placement agent instructions" stating the rule verbatim with its version (judge candidates the way the review will).
- `rendered-review-verify.md`: step 4 gains the verdict-binding sentence (coverage/href/bytes/version halts `PHOTO_VERDICTS_INVALID` naming site, entry and reason; fail-verdict consistency refused the same way before findings merge; peers exempt; empty photos.json needs none); `PHOTO_REPAIR_REQUIRED` description gains the route; `## Halts` gains `HALT: PHOTO_VERDICTS_INVALID`.
- `test-rendered-satellite-batch/SKILL.md`: narrow the never-read sentence to permit read-only inspection of the assigned site's `06-images/photos.json`, the sitemap rows of its placed pages (slug → url_path) and the built pages and assets those entries resolve to — write restrictions unchanged, manifest/batch-assignments/assignment-file bans unchanged.

## 5. Do-not

- Do not touch `verify-rendered-review.ts`, `satellite-review-records.ts`, `site-dist.ts`, `satellite-site-capture.ts`, or any test file.
- Do not paraphrase the rule text or version in the docs — the copies must be byte-verbatim or the check you ship refuses them.
- Do not extend the check beyond the two subroutine files (SKILL.md is a test token, not a copy).
- Do not relax the batch write restrictions or allow reading the manifest, batch assignments or assignment files.
- Reasons and exceptions restated: verbatim copies are the whole criterion-5 mechanism; scope creep in docs or the check drifts the leaf. Exception for all: a revised brief from A.

## 6. Steps

1. `check-photo-relevance-rule.ts` (AC1).
2. `rendered-satellite-review.md` verdict section + example (AC2).
3. `photo-gate.md` rule bullet (AC3).
4. `SKILL.md` narrowed line (AC4).
5. `rendered-review-verify.md` halt list + step 4 (AC5).
6. Run the targeted tests (AC6).

Advisory size: ~5 files, under 20 turns.

## 7. Commands

From the worktree root; install deps first if `node_modules` is absent (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`):

```bash
bun ./.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts --check-subroutines
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts
bun run skills:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` citing the `check <label>: <exit> <path>` line; if run-check fails in the detached worktree, run plainly and paste the tail.

## 8. Done-when, evidence and report

Commit your chunk on the detached HEAD (message `feat(photo-relevance-review): relevance rule copies, copy check and reviewer docs`) and return commit id + the four-line report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
