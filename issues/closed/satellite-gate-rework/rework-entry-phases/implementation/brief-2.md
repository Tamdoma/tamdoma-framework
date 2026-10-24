# Worker brief U2: photo gate `keep` reply

Worktree: /home/ivan/.akrogon/worktrees/framework/rework-entry-phases-u2 (detached HEAD 85daff729)

## 1. Goal

Plan decision D4 / brief criterion 4: `photo-gate.ts` gains a third reply `keep` that confirms the current placement set after a content-review rerun changed page bodies. `keep` re-validates every existing `photos.json` entry through the same checks `done` applies and re-records `_content_hashes` from current page bodies. Today `reply !== "done"` silently writes an empty doc (erases placements) — that is the bug shape the committed tests pin.

## 2. Acceptance criteria

- `runPhotoGate({network_id, reply: "keep"})` on a site with placements: `entries` preserved verbatim (same array content), `_content_hashes[slug]` equals the current page-body sha256; status `completed`.
- A site whose placed photo file was deleted halts `PHOTO_ENTRY_INVALID` naming the file; an entry whose target no longer resolves halts `PHOTO_TARGET_UNRESOLVED`.
- Missing or unparseable `photos.json` under `keep` writes the same empty doc as `skip` (`entries: []`, `_content_hashes: {}`).
- `--reply keep --placements <file>` is a usage error, exit 2.
- CLI `--reply` accepts `keep`; `done`/`skip`/no-reply behavior unchanged.
- `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep"` → 4 pass 0 fail.
- `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "replies"` → existing reply tests still pass.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `runPhotoGate` reply handling (~lines 455-502), `buildPhotosDoc` (~286-343, already does schema + `validatePhotoEntries` + `_content_hashes`), `CliArgs` (~506), `usage()` (~513), `requestMessage` (~250), header comment (lines 1-25).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — committed `photo gate keep reply` describe at the file end.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — `reply` input description and procedure steps 4-5.
- `.claude/skills/dev-render-satellite/kit/quickref.md` — photo-gate usage line (~15).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**Owns:**
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`
- `.claude/skills/dev-render-satellite/kit/quickref.md`

Implementation shape (do it the smallest way):

- In `runPhotoGate`, the `entries` per plan becomes: `done` → `group?.entries ?? []`; `keep` → entries read from that site's existing `06-images/photos.json` (`existsSync` + `JSON.parse`, unparseable or missing → `[]`); otherwise `[]`. The existing `buildPhotosDoc(plan, entries, validate)` call is reused unchanged — it already schema-validates, runs `validatePhotoEntries` per page with real file bytes, and writes `_content_hashes` of each placed page's current body.
- The `done`-only guard that halts when placements omit a placed site stays `done`-only.
- `CliArgs.reply` and `PhotoGateInput['reply']` widen to `"done" | "skip" | "keep"`.
- `parseArgs`: accept `keep`; when `reply === "keep"` and `--placements` is also given → `usage()` (exit 2).
- `usage()` text and the file's header comment gain `keep`.
- `requestMessage` reply line gains `keep` for confirming existing placements after content changed (one clause).
- `phases/photo-gate.md`: `reply` input description lists `keep`; add one step (after step 5) saying `keep` re-validates existing `photos.json` entries and rewrites `_content_hashes`, that a missing/broken `photos.json` is the empty set, and that `--placements` is refused with it. Update the Output halt list only if it omits a code `keep` can raise (`PHOTO_ENTRY_INVALID`/`PHOTO_TARGET_UNRESOLVED` already listed).
- `kit/quickref.md` line ~15: `--reply done|skip|keep` and one clause that keep confirms existing placements after edited bodies.

No dependency on other units. The committed keep tests own the assertion set; you write no test.

## 5. Do-not

- Do not edit `photo-gate.test.ts` or any test — a red planned test after correct code is a mismatch back to A.
- Do not touch `site-dist.ts`, `photo-image.ts`, `render-sites.ts` or the schema file — `keep` reuses them as-is.
- Do not add a new halt code; reuse `PHOTO_ENTRY_INVALID`/`PHOTO_TARGET_UNRESOLVED`/`PHOTO_PLACEMENT_INVALID` as they fall out of `buildPhotosDoc`.
- Do not write a renderer pin, build record, or ledger entry — the gate never does.
- Do not special-case `keep` to skip `photo-request.md`/`prepare` — the gate's prepare path is identical for every reply.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Widen `reply` unions and `parseArgs` (criteria 4-5).
3. Implement `keep` entry resolution in `runPhotoGate` (criteria 1-3).
4. Update `usage()`/header/`requestMessage` text.
5. Update `phases/photo-gate.md` and `kit/quickref.md`.
6. Run the section-7 commands; all must pass.
7. Commit only the three owned files, e.g. `feat(render-satellite): photo gate keep reply re-validates placements and re-records content hashes`.

Advisory size: 3 files, under 20 turns.

## 7. Commands

Keep output only through `akrogon run-check`:

- `akrogon run-check --name u2-photo-keep -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep"`
- `akrogon run-check --name u2-photo-replies -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "replies"`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
