# Worker brief 6 — docs (U6)

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-deploy-config-u6` (all edits and commits there). Wave-2 docs unit of leaf `upload-deploy-config`. Text-only, no code or tests. Parallel-safe with U4 (you own only doc files).

## 1. Goal

Document the upload deploy behavior now landing: upload sites render upload Worker fields, keep review plain, create the R2 bucket + 30-day lifecycle rule at bring-up, probe uploads before DNS mutation and after attach, and the two new halt codes. Plus the review-deploy note: workers.dev uploads are test-only during review-off (a real lead's files must be saved before go-live removes workers.dev). Plan decision D8.

## 2. Acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` gains a note that uploads are unavailable while review mode is on, the workers.dev host accepts uploads outside review only for test submissions, and a real lead's uploaded files must be saved by the operator before go-live turns workers.dev off.
2. `.claude/skills/dev-cf-workers-deploy/SKILL.md` review surface gains the equivalent test-only/workers.dev note at the right place (`:189` Purpose paragraph or the invariants/`phases` table around `:203`/`go_live` row) — smallest edit that lands the operator-facing rule.
3. `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` gains the upload render/bucket/probe line(s) and the two new halt codes `UPLOAD_BUCKET_SETUP_FAILED` and `UPLOAD_PROBE_FAILED` in the halt list (it already lists `UPLOAD_KIT_MISMATCH`, `UPLOAD_SCOPE_UNSUPPORTED`, `UPLOAD_DECLARATION_MISSING` — insert alphabetically in the same list).
4. `SKILL.md` phase table or invariants name the upload render, bucket-ensure and pre-DNS upload probe at the level of the existing rows (one line each, no new sections).
5. No code, test, or schema file changes.

## 3. Read-first list

- `subroutines/phases/review-deploy.md` (the whole file — 29 lines).
- `SKILL.md` `:185-215` (Purpose + Subroutines table) and `:270-280` if an invariants section exists.
- `kit/quickref.md` around `:70-95` (halt list) and any upload lines already present (grep `UPLOAD_`).
- Design binding text to mirror: leaf `design.md` `review-composition` Taken lines `:68-72` and `storage-abuse` `:46` (`/home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-config/design.md` — read for phrasing).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `subroutines/phases/review-deploy.md`: one sentence addition (see §2.1).
- `SKILL.md`: the `phases/go-live` row or Purpose mentions the upload probe; `phases/review-deploy` row or a nearby note mentions review stays upload-free; one more line where the operator rule about saving a lead's files fits.
- `kit/quickref.md`: halt enum additions + a short upload behavior line if a behaviors/fields list exists near the halts.

## 5. Do-not, reasons and exceptions

- Do NOT restructure sections, rename headings, or rewrite existing sentences beyond the additions — minimal doc diff.
- Do NOT document internals that belong to other leaves (kit file contents, forms declaration shape) — this leaf's surface is render/bucket/probe/halts plus the review note.
- Do NOT add entries to `docs/reference-index.md` or any index — A handles index freshness.
- Mismatch instead of invention: if a file's structure makes §2 unimplementable as stated, return the mismatch naming the section.

Restated: additive doc lines only, no restructuring, no index edits.

## 6. Ordered steps

1. Read the three target files and the design lines cited.
2. Make the additions.
3. Grep your diff for only the three files; commit with `docs(upload-deploy-config)` prefix.

Size: 3 files, under ~10 turns.

## 7. Commands

No test commands — text-only. Run `git diff --stat` before commit and paste it.

## 8. Done-when, evidence and report

Done when: the three files carry the additions, diff stat shows only them, commit ID returned.

Fill these four lines verbatim:

Changed files and reasons: <paths and why>
Tests run: <commands and results, or "none — text-only">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
