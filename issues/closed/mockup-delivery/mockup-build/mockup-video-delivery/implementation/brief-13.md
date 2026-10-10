# Worker brief u13 — check.fix: accessible pause control + contract reconciliation + re-record (B/F1, A/F1)

Leaf: mockup-video-delivery, lane HEAD `e9367bd4f`. Review findings handed to A (see review-B.md "Handed to A" and review-A.md F1):

- **B/F1**: the background video has no visitor-reachable pause control during successful autoplay — the toggle stays `hidden` and only reveals on denial. Fix: usable pause/play control during successful playback.
- **A/F1**: the contract's "emit verbatim" + scroll-exit-pause ban conflict with the emitted controllers, which are better. Reconcile: keep verbatim requirement but revise the reference controller itself so the sanctioned code is the good behavior (compensated off-screen pause, always-visible toggle).

## 1. Goal

One contract revision + one real re-record + updated verification. Pause is reachable via a visible toggle; off-screen auto-pause is sanctioned when marked non-visitor; reduced motion and denial paths preserved.

## 2. Numbered acceptance criteria

1. `.claude/skills/design-create-mockup/kit/video-playback.md` revised:
   - Toggle markup drops `hidden` (always rendered visible; styling is the builder's adaptation space).
   - Reference controller updated to the behaviors below, still emitted verbatim (toggle styling/label text is the only adaptation):
     - deferred `data-src` binding on first on-screen entry only when reduced-motion does NOT match;
     - `userPaused` set on any non-controller `pause`, cleared on `play`; a pause initiated by the controller itself on scroll-exit is marked (e.g. `systemPause` flag) so it never counts as visitor pause;
     - controller pauses a playing video when it scrolls off-screen (this is now sanctioned and expected);
     - `play()` rejection → `video.setAttribute('controls','')` (toggle is already visible, no reveal needed);
     - toggle click toggles pause/play, binds `src` from `data-src` first if unbound;
     - under reduced motion the autoplay path is disabled but the toggle click handler still works (a deliberate visitor click under reduce may bind + play).
   - Bullets updated to match: toggle always visible; controller off-screen pause named a required behavior; visitor pause persistence across re-entry kept.
2. Three builder pointer docs (`build/variant-builder.md`, `build/page-builder.md`, `phases/whole-skill-page-mockups.md`) stay pointing at the contract verbatim controller — adjust wording only if the contract's adaptation rule changed (drop "adapt only the toggle's styling" reference if rewritten).
3. `record-mockup-video.ts`: capture-time assertions updated — toggle present and VISIBLE (not `hidden`), `userPaused`/system-pause compensation pattern present in emitted page script; keep existing assertions that still apply. Seed direction unchanged (contract verbatim is already the direction).
4. `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs`:
   - Background pause-persistence test now pauses through the REAL control: click `[data-video-toggle="<use_id>"]` (visible), assert paused, scroll away + back, assert still paused. No `v.pause()` via evaluate for this path.
   - Assert the toggle is visible during successful autoplay (this is B/F1's gap).
   - Denial test still valid; tighten to assert `controls` attribute is added on rejection (contract now says controls is the denial affordance, toggle already visible).
   - Static markup check: add toggle-present assertion per background video if not already covered.
   - `Test-Change:` trailer naming B/F1 + the revised contract as source.
5. `playback-probe.mjs`: `PAUSE_PERSIST_EXPR` pauses through the visible toggle (`document.querySelector('[data-video-toggle="…"]')?.click()`), not `v.pause()`; when no toggle resolves, record `ran:false` → `paused_persists:'unknown'` honestly. If the probe map needs a toggle selector, derive it from `data-use-id` — no map schema change.
6. Re-record: `bun .claude/workflow/scripts/record-mockup-video.ts` to completion (~12 min, detached + log + poll). Commit fixture under `Test-Change:` trailer.
7. Verify: spec all-pass on new fixture; `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` green (update assertions only if recording legitimately changed, with trailer); `review-variants.mjs --self-test` 22/22; `bun run hooks:selftest` green.
8. Acceptance spec must exercise a real click on the toggle — check that Playwright click works (element visible, button); if `page.click` hits the element use it, `el.click()` via evaluate is acceptable since it's still the real control path.

## 3. Read-first

- `review-B.md` "Handed to A" section, `review-A.md` F1 (leaf folder)
- `kit/video-playback.md` (current contract + verbatim controller)
- Both recorded pages' controllers: `fixtures/mockup-video/delivery/pages/variant-*.html` (~lines 295-395) — the emitted autoPausing/systemPause patterns to reconcile toward
- `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` background tests
- `playback-probe.mjs` `PAUSE_PERSIST_EXPR` + `probeBackground`
- `record-mockup-video.ts` capture-time assertions + seed direction

## 4. Change list

Owns: `kit/video-playback.md`, the three builder docs (if needed), `record-mockup-video.ts`, `playback-probe.mjs`, `mockup-video-playback.spec.mjs`, `fixtures/mockup-video/**` (re-recorded), spine test assertions (only if the recording legitimately changed them).

## 5. Do-not, reasons and exceptions

- Do not weaken visitor-pause persistence or reduced-motion zero-request semantics — reason: B/F1's core is MORE accessibility, not less. Exception: none.
- Do not hand-patch recorded output. Exception: none.
- Do not re-record until contract + seed + assertions are coherent. Exception: none.
- Return a mismatch with evidence if the spec's control-click path can't be made to work; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Contract revision (markup + verbatim controller + bullets).
2. Recorder capture assertions updated.
3. Spec updates (toggle click, visibility assert, denial controls assert).
4. Probe `PAUSE_PERSIST_EXPR` via toggle.
5. Re-record to completion.
6. Spec run, spine, review-variants self-test, hooks:selftest. Commits with `Test-Change:` trailers for changed test-path files.

Advisory budget: <100 turns; recording is ~12 min each — expect one.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun .claude/workflow/scripts/record-mockup-video.ts
MOCKUP_VIDEO_PROOF_DIR=$PWD/.temp/mockup-video-e2e MOCKUP_VIDEO_WALK_JSON=$PWD/.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on --output=$PWD/.temp/mockup-video-e2e/output
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts
bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test
bun run hooks:selftest
```

## 8. Done-when

Toggle is a visible always-available pause/play control on recorded pages; visitor pause persists proven through the real control click; reduced motion and denial behaviors preserved and green; recording + all runs committed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
