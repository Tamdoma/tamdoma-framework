# Review A: gallery-restyle-route

Base `8b583fd39`, reviewed head `24e1ad224`. Verdict: **fix**.

## Verification evidence

- `akrogon verify` receipt green on `24e1ad224` (`check-cheap-1793049081037-1707667.log`, from A's implement pass).
- `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts` 8/8 green (`check-restyle-tests-1793049040771-1696512.log`).
- Collision proof run at review: a 200-iteration reproduction of `writeFileAtomic`'s temp naming on this host — every pair collided (`{same: 200, collide: 200}`), second `renameSync` throws ENOENT. Recorded inline here (review evidence, not a kept check).
- Doc check: SKILL.md routes/variant/table/description/local-planning updated; no doc claims a completed round's `index.html`/`publish.json` is immutable; `integrations/lens/README.md` unaffected; blueprint sentences match the `route: pull` same-phase pattern. No documented behavior contradicts the diff.

## Fixes

**F1 — `writeFileAtomic` temp name collides across the two installs in one run; restyle crashes whenever `font_delivery` is present.**

Source: `scripts/restyle-prepare.ts` — `writeFileAtomic` names the temp `.{Date.now()}-{process.pid}.tmp` in the target dir. The install sequence calls it twice in the same process, milliseconds apart (index.html then `_font-delivery.json`). Realistic source: a real restyle dispatch on any round whose new presentation carries `font_delivery` — the common brand case this leaf exists for. Consequence today: `renameSync` throws ENOENT on the second call; the run dies mid-install with `index.html` replaced and the note missing (still recoverable, but the operator sees a raw crash, not a clean refusal or success). Criterion hit: 2 (the preparation must complete on a valid round). Fix: unique temp name per call — append a counter or reuse `mkdtemp`-style entropy (`.${path.basename(filePath)}.${Date.now()}-${process.pid}-${counter}.tmp`, or `writeFileSync` to a `mkdtempSync` sibling). The test suite never hits it because the committed fixture's presentation omits `font_delivery`; the gap is visible only on the real font path.

**F2 — `restyle-prepare` accepts unrecorded disk files that `restyle-publish-state` then refuses — a mid-sequence hard refusal after the upload.**

Source: `restyle-prepare.ts` validates only `collectLocalRefs` hits of the new index and the `files[]`-recorded set; it never scans the publish directory for files outside the derived set. `restyle-publish-state.ts` does scan (`allowed` vs `scanPublishFiles`) and refuses. Realistic source: an operator or earlier interrupted run drops a stray file (editor backup, a `.tmp` from a crashed atomic write, a hand-copied asset) into `_lens-publish/round-NNN/` — the directory is operator-writable. Consequence today: prep succeeds, the upload mirrors the stray file to production, then the rewrite refuses — the remote set changed while the recorded `files[]` cannot converge without hand-editing the round directory, the exact interrupted-with-remote-divergence state criterion 4 exists to prevent. Criteria hit: 1 + 4 (the refusal must happen at preparation, before any change; convergence requires a reachable resume path). Fix: `restyle-prepare.ts` runs the same allowed-set scan as the rewrite (reviewed ∪ `index.html` ∪ recorded gallery-only, plus `_font-delivery.json` only when the new install will write it or it is already recorded) and refuses naming the stray paths before generating.

## Nits

**N1 — `restyle-publish-state.ts` skips the mockup-`$schema` check `restyle-prepare.ts` enforces.** A `_lens-review/session.json` holding `lens-site-review-state-v1` parses cleanly (`parseReviewSession` accepts both) and the rewrite proceeds, while prepare refuses it. Reproduction needs a hand-misplaced site session; site review lives under `site-review/`, so the normal flow can't reach it. Promoted to a Fix if a real session file lands under `_lens-review/` with the site schema.

**N2 — unrecorded `_font-delivery.json` is allowed by the rewrite's drift check.** `allowed` unconditionally includes `FONT_NOTE`, so a stray note file dropped between prep and rewrite is recorded into `files[]` rather than refused. Deferred: post-prep the note can only exist if prep installed it or it was already recorded; adopting a same-name stray is the realistic-only divergence, low consequence (the font gate already ran). Promoted if a real flow shows an unrecorded note reaching the rewrite.

## Test-Change trailers

None required for my judgment scope: the test commit is new-file (`restyle.test.ts`), no existing test file changed. (B performs the formal trailer listing.)
