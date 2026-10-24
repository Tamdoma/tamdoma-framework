# Implementation report — satellite-renderer-1-10-3

Frozen renderer `dev-render-satellite` **1.10.3** carries the six output fixes; renderers 1.0.0–1.10.2 are byte-identical (git diff lists only `renderers/1.10.3/`).

**Refreshes (section 67)**: (1) rebased `965b2b47c…` → `origin/main 246f42f36a…`, head `70ff074cf` → `eb93fd269`, clean; (2) after the check.fix commits, rebased onto `origin/main` again, head `8d5524a14` → `73976c0bcc2e8532b9aa377b924f86679a3671e5`, clean. Final committed head `73976c0bc`; all proofs below were rerun on it.

`verify leaf 73976c0bcc2e8532b9aa377b924f86679a3671e5: green` (`check-cheap-1792750761952-3454951.log`).

## Decisions applied

- **D1 (#364)**: `overflow-wrap: anywhere` emitted on `.text-role-body` and `.text-role-heading` only; `.table-scroll` untouched.
- **D2 (#367)**: per-scheme `.bg-surface-<surface>` color rules; light at top level, dark inside the existing `prefers-color-scheme: dark` block.
- **D3 (#373)**: `.site-menu[open]` becomes `position: fixed; inset: 0; flex column`; `nav` flex-grows and scrolls internally; toggle never covered.
- **D4/D5 (#371/#366)**: `.hero-has-photo` + `<img class="hero-bg">` (eager, fetchpriority=high, intrinsic dims) + in-flow `.hero-scrim` wrapping copy on `rgba(0,0,0,.65)`; `HERO_SRCSET_WIDTHS = [640, 1024]` WebP derivatives via `Bun.Image`, source stays the largest candidate.
- **D6 (#372)**: `fontPreload` picks the body family's weight-400 face.
- **D7 (criterion 4)**: allowlist opens exactly two scopes — `.hero-has-photo` for the white surface literal, `.hero-scrim` for the scrim value and `--fg-heading|--fg-muted: #fff|white`.

## Fix beyond plan (integration finding)

The operator-photos e2e lane drops gate-valid JPEG/WEBP *header stubs* — `readImageDimensions` accepts them, `Bun.Image` cannot decode them. `site-dist.ts` now skips derivative generation for undecodable bytes (warns, emits the copied source as the only srcset candidate, identical to the small-photo path) instead of failing the whole network render. Caught by `operator-photos-e2e.test.ts` after wave 4.

## Criterion proofs (all `akrogon run-check`, logs under `implementation/`)

| C | Proof (final head `73976c0bc`) | Result |
|---|-------|--------|
| 1 wrap | `g-viewport` — 13 pass, `scrollWidth <= clientWidth+1` at 360px | exit 0 `check-g-viewport-1792750770039-3461213.log` |
| 2 scheme fg | `g-scheme` — computed color matches active scheme light+dark + real `check-rendered-contrast` | exit 0 `check-g-scheme-1792750775095-3462533.log` |
| 3/5 hero img+scrim | `g-hero` — 8 pass: prioritized img, ascending webp srcset, scrim over copy, positive evaluator pass per variant, byte-identical no-photo vs frozen 1.10.2 | exit 0 `check-g-hero-1792750804499-3464458.log` |
| 4 allowlist | `g-allowlist` — 1 scoped positive + 10 negatives | exit 0 `check-g-allowlist-1792750775284-3464382.log` |
| 6 Lighthouse | `f4-candidate3` + `f4-final` — real `runNamedCheck("check-lighthouse")`, floors perf85/seo90/a11y90/bp90, candidate freeze in temp clone then final frozen bundle | exit 0 `check-f4-candidate3-1792750515536-3411311.log`, exit 0 `check-f4-final-1792750601046-3421922.log`; scores 100/100/96/100 every route, LCP 1.5–1.7s; full record under “Criterion 6 record” below |
| 7 preload | `g-profiles` — every page's single preload is the body-family 400 face | exit 0 `check-g-profiles-1792750813491-3475389.log` |
| 8 menu | `g-phone` — 815 pass: open menu never covers toggle/links, real `page.tap` navigates | exit 0 `check-g-phone-1792750860695-3478954.log` |
| 9 freeze | `g-expectations` — all recorded expectations reproduce, `current source reproduces frozen 1.10.3`, drift check pass; git diff renderers vs base → only `1.10.3/` | exit 0 `check-g-expectations-1792750883066-3496576.log` |

Supplementary: `g-ops-e2e` — operator-photos e2e green on frozen 1.10.3 on final head (`check-g-ops-e2e-1792750866975-3495225.log`).



## Waves executed

- W1 (parallel): U1 `b048165ed` styles.ts; U4 `8a22e45cf` allowlist.
- W2: U2 `9f157e0e3` hero markup + `PlacedPhoto.srcset`; expectation-correction commit `c3fdd4433`/`c8f98547d` fixed probe selector (`.hero-lede-text` → `.lede`), async spawn in negatives, scrim regex.
- W3: U3 `a02b98d2a` derivatives + body-face preload + quickref line.
- W4 (A): version bump, three freeze/refreeze iterations over the Buffer-hash and decode-guard fixes, live Lighthouse proof, full criterion sweep.

## check.fix round (2026-10-23)

B's `check.repair` produced source repairs and handed the rest to A. B's commits (kept): `49340e8d9`/`faed20c1b` F1 reproduction + `.hero-has-photo > .container` z-index rule (the `.hero-bg` img covered the split hero's Explore card links); `ecb9f6999`/`858c951aa` F2 reproduction + `Bun.Image.backend = "bun"` before the derivative pipeline (the locked encoder).

A's check.fix work:

- **F3/C3** — `9b771da62`: added the missing cases to `hero-photo.test.ts`: real `runNamedCheck("check-rendered-contrast")` per photo variant (the positive evaluator pass), hero-img rectangle coverage and document-overflow asserts, split lede and hero-plain title-only asserts, 404 lede omission, and a byte-identical hero-markup comparison against the frozen 1.10.2 bundle. Green: `check f-hero-final: 0 implementation/check-f-hero-final-1792750650639-3430711.log` (8 pass).
- **F4/C6** — proof-command correction under the plan.synthesis rule: the score-collection tail parsed lighthouse stdout, which is empty when `--output-path` semantics apply; corrected to async `Bun.spawn` + `--output-path` report files (equivalent live run through the same audit machinery; async required because `spawnSync` starves the in-process server, per `audit-io.ts`). Also fixed a stale fixture label (`/repairs` nav label) — fixture correctness, not audit change. **Candidate-first sequence observed**: `f4-candidate3` froze a candidate `renderers/1.10.3` in a `git clone` temp repo at `9b771da62`, rendered the fixture through it, and passed `runNamedCheck("check-lighthouse")` before the real refreeze — exit 0 `implementation/check-f4-candidate3-1792750515536-3411311.log`, retained `implementation/lh-proof-candidate.json`. Then the worktree refroze 1.10.3 and `f4-final` passed on the final bundle — exit 0 `implementation/check-f4-final-1792750601046-3421922.log`, retained `implementation/lh-proof-final.json` + per-route reports under `implementation/lh-reports-{candidate,final}/`. (Commit SHAs `9b771da62`/`8d5524a14` below are pre-second-rebase; the same trees now sit at `b49fad76e`/`73976c0bc`. The bundle bytes are identical, so the Lighthouse proofs hold for the final head.)
- **C9** — refrozen 1.10.3 over the repairs; expectations re-recorded; sweep green: `check f9-expectations: 0 implementation/check-f9-expectations-1792750619898-3427408.log`; renderers git-diff still lists only `1.10.3/`.

Proof-command normalization note (from B): bun requires `./`-prefixed test paths — `bun test .claude/...` resolves no files; `bun test ./.claude/...` is the working form used by all cited runs.

### Criterion 6 record (complete)

- **Input**: `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` (1600×900 real JPEG) staged as `hero-background` on the fixture home page — a real photo fixture, **not the #371 photo** (the placeholder bytes from that intake were never used).
- **Command**: `bun /tmp/lh-proof-1103/run.ts <mode> <worktree> <outdir>` — stages the fixture, spawns `bun <bundle>/render.js .render-request.json`, then `runNamedCheck("check-lighthouse", handoff)` with floors `{performance:85, seo:90, accessibility:90, best_practices:90}` and `lighthouse_sample_size_per_site: 4`; scores collected per route via `lighthouse --output-path`.
- **Version**: Lighthouse 12.8.2 (`npm install --prefix` temp prefix, `.bin` on PATH).
- **Candidate** (`render.js` sha `3e7a93a0…`, clone of `9b771da62`): pass; scores 100/100/96/100 every route, LCP 1.5–1.7s.
- **Final** (`renderers/1.10.3/render.js` sha `effd6ae6…` at `8d5524a14`, rebased to `73976c0bc` with identical bytes): pass; scores 100/100/96/100 every route, LCP 1.5–1.7s.
- **Output paths**: retained JSON `implementation/lh-proof-candidate.json`, `implementation/lh-proof-final.json`; per-route Lighthouse reports `implementation/lh-reports-candidate/`, `implementation/lh-reports-final/`.

## Human-only blockers

None.
