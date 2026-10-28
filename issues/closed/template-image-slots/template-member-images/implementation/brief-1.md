# Unit 1: by_page image slots in image-slot-assignment.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/template-member-images-u1`

## 1. Goal

Implement plan decisions D1–D4: a template `images[]` entry `{slot, by_page: {<unit_id>: {media_path, alt}}}` fills each member as a reviewed assignment; `shared_identity` judges only pool picks.

## 2. Numbered acceptance criteria

1. `compositionDecls` reads `entry.by_page` (a record whose member values are records with a non-empty string `media_path`) into `SlotDecl.byPage: Record<string, { media_path: string }> | null`. Malformed member values are dropped. A scalar `media_path` on a `by_page` entry stays inert. `by_page` on custom compositions is ignored downstream.
2. In `assignImageSlots`, for template docs (`doc.templateType !== null`) a `byPage` decl writes one manifest entry per member present in `by_page`: `{source_identity: <media_path>, derivative_hash: sha256(real bytes via resolveMediaBytes), pool_revision: 'reviewed'}`. Missing bytes throw `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<media_path>` (the same shape as the custom reviewed branch). Members absent from `by_page` get no manifest entry. The slot never takes a pool pick and claims no pool identity.
3. In `checkComposition`, a template member whose `byPage` decl has no manifest entry reports `missing` (never `suggestion_only`/`empty_pool`, even with a non-empty pool). `by_page` keys not in `pages[]` produce no gap.
4. In `checkComposition`, fills for `sharedIdentityGaps` are pushed only when `manifestEntry.assigned.pool_revision !== 'reviewed'` — covers custom and template reviewed entries alike.
5. In `checkWired`, the exemption set is the union of today's custom composition fills and manifest slots with `pool_revision === 'reviewed'`, keyed `route|section|slot` using the existing page→route mapping for manifest pages.
6. The committed tests `by_page members get reviewed assignments and never pool picks`, `a member without a by_page entry reports missing and takes no pool image`, `a by_page entry with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name`, `reviewed template members may reuse an image while pool picks keep shared_identity` all pass; no previously green test regresses.

## 3. Read-first list

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — full file; the pattern to copy is the existing custom reviewed branch (`resolveMediaBytes` + `SITE_MEDIA_DERIVATIVE_MISSING` throw) and `reviewedCustomKeys` in `checkWired`.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — the four committed `by_page` tests (lines ~660–790) are the proof; read them before editing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns `.claude/skills/_shared/scripts/image-slot-assignment.ts` only. Interface change: `SlotDecl` gains `byPage`. Everything else (manifest shape, gap codes, exports) unchanged. Sibling units edit `extract-template-family.ts` and docs — do not touch them.

## 5. Do-not, reasons and exceptions

- Do not edit tests — a red planned test returns a mismatch, never a test fix. Exception: none.
- Do not change manifest shape or gap codes — `site-media-publisher.ts` and the audit read them. Exception: a revised brief from A.
- Do not add claiming for by_page sources — a by_page slot never pool-picks, so the claim set is irrelevant to it. Exception: none.
- Return a mismatch instead of widening scope or changing an interface; the exception is a revised brief from A authorizing the change.

Restated: mismatches return to A, never silently expand; the only exception is a revised brief from A.

## 6. Ordered steps

1. Run the four committed tests red-confirm (they fail now), then edit `compositionDecls`, `assignImageSlots`, `checkComposition`, `checkWired` per criteria 1–5.
2. Re-run the targeted command; iterate to green.
3. Commit only `image-slot-assignment.ts` on the detached HEAD; return the commit ID and report.

Advisory: 1 file, under 8 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
bun test ./.claude/hooks/tests/image-slot-assignment.test.ts
```

Keep output through `akrogon run-check --name isa-u1 -- <cmd>` from the worktree; if run-check reports no leaf match, pass `--holder /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/template-member-images`.

## 8. Done-when, evidence and report

All criteria green on the whole `image-slot-assignment.test.ts` file (the four new tests plus no regressions), one commit containing only `image-slot-assignment.ts`, commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
