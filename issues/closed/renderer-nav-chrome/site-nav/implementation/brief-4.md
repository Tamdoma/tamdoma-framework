# Brief U4: capture states + page-measure ops (plan D7, D8)

## 1. Goal

Implement plan D7 and D8: new capture states per site (menu-open, scrolled,
anchor, header) with stub parity, plus the four new `page-measure.mjs` ops.

## 2. Numbered acceptance criteria

1. `CaptureEntry` gains `state: "default"|"menu-open"|"scrolled"|"anchor"|"header"`
   and `height` (default 800; menu-open uses 844); filenames encode state
   (e.g. `home-390-menu-open.png`); per site the capture adds: home at 390x844
   menu-open, longest page at 1440 scrolled past the first screen, anchor
   arrival at 1440, header-fit at 1024 and 1440.
2. Measured JSON gains `menu_open:{open, controls, last_link_visible}`,
   `scrolled:{scroll_y, pinned_visible, anchor_covered}`,
   `anchor:{target_visible, covered_by_pinned}`,
   `header_fit:{rows, overflow_px}` per section 4.
3. New exported ops in `page-measure.mjs` reuse
   `openPage`/`setViewport`/`evalOnPage`; existing `capturePage`/`measureOnce`
   behaviour is untouched (current tests green unmodified).
4. `captureMenuOpen` proves the last nav link reachable by a Tab-walk from the
   summary; `captureScrolled`/`captureAnchor` prove no covered target or
   focused control with the menu closed (open menu may cover content).
5. The stub path (`browser === null`) emits the new entries with the same
   shapes and deterministic bytes, so manifest hash bindings behave
   identically with and without a browser.
6. New `satellite-site-capture.test.ts` covers entry shapes, filenames and
   stub determinism (no browser); `page-measure` new ops covered against a
   small synthetic fixture page with real Chromium (`/usr/bin/chromium`
   exists; resolve via `CHROME_PATH`).

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (page set,
  `CaptureEntry`, stub path, manifest write)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`openPage`,
  `setViewport`, `evalOnPage`, `measureFocusOrder`, `measureOnce`)
- `.claude/skills/_shared/libraries/page-measure.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: `measureOnce`'s open-measure-close tab sequence;
  each new op is one more such sequence with its own evals.

## 4. Change list and needed interfaces

Files:

- EDIT `_shared/libraries/page-measure.mjs` (four new exported ops)
- EDIT `_shared/libraries/satellite-site-capture.ts` (new states + stub)
- NEW `_shared/libraries/satellite-site-capture.test.ts`
- EDIT `_shared/libraries/page-measure.test.ts` (new-op coverage + fixture)

Interfaces (binding; U5 review and U7 e2e consume these):

```ts
CaptureEntry { width: number; height: number;
  state: "default"|"menu-open"|"scrolled"|"anchor"|"header";
  png: string; measured_json: string; png_sha256: string }
menu_open: { open: boolean; controls: number; last_link_visible: boolean }
scrolled: { scroll_y: number; pinned_visible: boolean; anchor_covered: boolean }
anchor: { target_visible: boolean; covered_by_pinned: boolean }
header_fit: { rows: number; overflow_px: number }
```

Longest page = most post-frontmatter markdown bytes among sitemap pages;
anchor target = that page's first `h2[id]` (U2 guarantees ids); header-fit
rows come from comparing nav item `offsetTop` values at width. Old manifests
without `state`/`height` are never re-read (capture always rewrites), so no
parser back-compat is needed.

Chunks that must land first: none (U2's markup contract is copied above).
Paths this unit owns: the four files above. Shared test resources: none
(synthetic fixture is local to the test). Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not change `capturePage`, `measureOnce`, or existing entry shapes for
   `state:"default"` captures; current consumers must see identical bytes
   apart from the added fields. Exception: none.
2. Do not touch review records, the gate, or the renderer; U2 and U5 own
   them. Exception: none.
3. Do not require a browser in the capture unit test; stub-path only there.
   Browser coverage lives in the page-measure test with the synthetic fixture.
   Exception: none.
4. Do not invent new manifest hash fields; bindings stay manifest-bytes.
   Exception: none.
5. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: capture bytes feed review bindings, so default-state output
stays stable; browser-dependent tests stay isolated in one file; mismatches go
back to B.

## 6. Ordered steps

1. `page-measure.mjs` ops + synthetic fixture for criteria 3-4 (red: ops
   missing; green with real Chromium).
2. `satellite-site-capture.ts` states + stub for criteria 1-2, 5.
3. `satellite-site-capture.test.ts` stub determinism for criterion 6.
4. Existing page-measure tests green unmodified; then section 7 command.

Advisory size: about 4 files, under 20 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted unit checks during development:

```bash
bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
bun test ./.claude/skills/_shared/libraries/page-measure.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with both test files green and section 7 passing.
Paste command results. Full-renderer browser proof belongs to U7.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
