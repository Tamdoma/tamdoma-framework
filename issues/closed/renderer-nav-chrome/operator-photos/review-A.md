# Review A: operator-photos

Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175` — Reviewed head: `41653c516` (branch `operator-photos`, 10 commits, clean tree).

Debate off (`debate: "no"`): no positions-A.md / rebuttal-A.md exist or are required.

## Verification run

- `AKROGON_BASE=dfaefb46... bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- `bun test ./.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` — 4 pass, 332 expects (fresh run, not report-trusted).
- `bun test ./.claude/skills/dev-render-satellite/test/` — 74 pass, 0 fail.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — 120 PASS lines, no fail.
- `bun run test:satellite-network-blueprint` — all PASS; `legacy-manifest-unchanged: diff-bytes=0`.
- `git diff dfaefb46... -- renderers/1.0.0/` — 0 lines (criterion 8 verbatim).
- Frozen 1.1.0 bundle grep: 0 hits for satellite-ledger / update-cycle / network-paths (D6 bundle-safe); `PHOTO_*` codes present in render.js.
- AREA.md files in diff: none (grep on diff name list returned nothing).

## Criterion coverage spot-checks (all confirmed in code + tests)

- C1 folders: `photo-gate.ts` filters `thank_you`/`not_found` page kinds + `/404` url_path, affected sites only, single message with the "better and more varied" warning; e2e asserts peer site-4 gets nothing.
- C2 prep: `render-bundle-entry.ts prepare` → `prepareSiteDist`; `_content_hashes` hash post-frontmatter bodies; gate (`pageBodiesBySlug`) and build (`loadPhotos` via `parseFrontmatter`) hash identical strings — no false `PHOTO_PLACEMENT_STALE`.
- C3 placements: all four emit at targets; hero/section text wrapped in `bg-surface-card`; no-entry page byte-identical (committed fixture + test).
- C4 variance: `photo_hashes` in payload, `assertUniquePhotoHashes` halts `PHOTO_HASH_SHARED` naming both sites; P2 mix rule + `photo` finding wired through `satellite-review-records.ts` → `verify-rendered-review.ts` (`PHOTO_REPAIR_REQUIRED`, no repair file).
- C5 validation: WebP/JPEG only, 1600px cap via local header parser, empty non-decorative alt halts; all name site/page/file.
- C6 rebuild: `06-images` already in `input_hashes` (`build-record.ts` images tree hash); e2e asserts photo bytes + photos.json byte-identical across second build.
- C7 bootstrap: `svg_only` short-circuits manifest/helper-prompt/page folders; stamp file covers tokens/persona/library/photos hashes; `thank_you`/`not_found` outside producer enum → empty slots (verified enum vs rules keys).
- C8 versioning: `RENDERER_VERSION` bumped, 1.1.0 frozen with closure/runtimes/expectations, `resolveRendererVersion` reused, gate never writes a pin.
- C9 e2e: runs real gate/render/audit in child process with stripped PATH; covers all asserted points; output under `/tmp/operator-photos-*`; report records command/exit/path.
- C10: checks pass (above).

## Findings

### Fix 1 — the reply can never reach the gate under the documented lifecycle

`subroutines/phases/photo-gate.md` step 3: "Without `--reply` the run ends `awaiting_reply`. Relay the printed message to the operator; **a later dispatch carries `reply`**."

That later dispatch is structurally impossible in the v2 blueprint:

- `network-photo-gate` is `checkpoint: false` (`satellite-network-v2.md`), so `posttool` progression runs `advanceFromChecked` on dispatch completion (`posttool-core.ts:432`) and the phase auto-advances to `network-build` the moment the first dispatch ends — before any reply exists.
- A second dispatch targeting `network-photo-gate` is admitted by the phase-sequence rule but its completion is refused as stale: `checkedProgression` requires `openedAt > enteredAt` where `enteredAt` is the *new* phase's entry time (`posttool-core.ts:364-384`). The reply dispatch lands after `network-build` already ran, and it cannot close.
- Framework pause mechanisms exist but are unused here: `checkpoint: true` + `actor: user` (`network-human-gate`), `parallelizable`/`repairs_with` manual close, or holding the reply inside one dispatch (mid-execution question). None is wired for `photo-gate`.

Effect: an agent following the documented path ends the dispatch at `awaiting_reply`, the build proceeds with no `photos.json`, and the operator's `done`/`skip`+photos arrive only after the build — or never. Photos never ship; the optional step silently degrades to "skip" every time. The same claim sits in `quickref.md` and the runbook's operator reply instructions.

Criterion 1 evidence: the criterion requires the operator reply to drive the gate ahead of the build; the documented route cannot deliver it. E2E cannot catch this — it calls `runPhotoGate` twice directly, bypassing phase lifecycle.

Repair direction (seat's pick): either collect the reply inside the dispatch (ask the operator, then re-run the CLI with `--reply` before ending — document it) or give the phase a real pause mechanism (`actor: user` split or checkpoint). Minimum change: rewrite `photo-gate.md` step 3 + `quickref.md` + runbook so the documented flow is one dispatch that waits, not a second dispatch.

### Fix 2 — stale `image-manifest.json` claims in audit docs

`audit-core.ts checkImageSlotsAndExif` now reads only `photos.json`; the manifest is dead to this check (per brief criterion 7, "instead of manifest slots"). Two docs still claim it:

- `check-image-slots-and-exif.md` Inputs: "`06-images/image-manifest.json` (v1 slot declarations)".
- `test-audit-satellite-network/SKILL.md` route table: check's key inputs list `image-manifest.json, dist`.

A v1 site with manifest-declared slots now passes this check with zero slot/EXIF verification, while the docs tell the audit agent the manifest is consumed. Wrong claim on a changed surface (doc-gate rule). Remove the input lines or mark them historical.

### Nit 1 — run.md claims tokens.yaml reuse; the build regenerates it

`run.md` step 1: "the build reuses the fresh `05-design-system/tokens.yaml` ... the gate produced rather than regenerating them." `runPipeline` unconditionally `generateSatelliteTokens` + `writeFileSync(tokensPath)` before anything else (`site-dist.ts:545-551`). Reuse is true for `variant-assignment.json` only (`resolveVariantAssignment` returns early on the existing file). Tokens regenerate identically (deterministic generator), so rendered output matches the claim; but operator/agent edits to `tokens.yaml` between gate and build are silently overwritten — the opposite of "reuses". Adjust the claim or the code.

### Nit 2 — second `section-background` on one section is silently dropped

`bodyWithPhotos`: `if (!sectionPhotos.has(photo.target)) sectionPhotos.set(...)` keeps only the first photo per section id. The duplicate entry validates, copies into `dist/assets`, and never renders, with no halt or warning. Either reject duplicates at validation or document one-photo-per-section.

### Nit 3 — stale comment in `check-image-slots-and-exif.ts`

Header comment still cites "run-fixtures `missingImageSlot`" — the option was removed in this diff (replaced by `photos[]`).

## Reusable lesson

Recorded: `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` — a `checkpoint: false` phase auto-advances on dispatch completion and a same-phase re-dispatch completes stale; reply-collecting steps must gather input inside one dispatch or use a real pause mechanism.

## Verdict

`fix` — Fix 1 is a broken contract between the documented workflow and the phase lifecycle (wrong behavior: photos cannot be supplied as designed); Fix 2 is a wrong claim on a changed surface.

---

## Re-check after check.fix (head `7c08911f8`)

Repair diff reviewed: `41653c516..7c08911f8`, 6 files, doc-only (7 insertions, 8 deletions).

- Fix 1 confirmed repaired: `photo-gate.md` step 3 now instructs waiting for the operator reply inside the same dispatch and names the auto-advance reason; runbook mirrors it ("reply `done` while the phase waits"). This is the only workable route under `checkpoint: false` and the constraint is now documented where the agent reads it.
- Fix 2 confirmed repaired: `check-image-slots-and-exif.md` drops the `image-manifest.json` input line; `SKILL.md` route table now lists `photos.json, dist`.
- Nit 1 confirmed: `run.md` and `photo-gate.md` now state the build regenerates byte-identical tokens and honors the assignment verbatim — matches `runPipeline` behavior.
- Nit 2 confirmed: placement instructions now say one `section-background` per section, documenting the keep-first behavior.
- Nit 3 confirmed: `check-image-slots-and-exif.ts` comment updated to the photos fixtures.

No new defects introduced by the repair. No code changed; blocking checks were not rerun (green results on 41653c516 stand).

Verdict: `ready`.
