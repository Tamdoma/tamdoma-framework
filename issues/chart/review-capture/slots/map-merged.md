# Merged opening map, chart review-capture

A merged map-A.md, map-B.md, map-C.md, map-D.md (all in this folder) on 2026-11-12 at HEAD be597f3f52. Tags name the slots whose own lines support each point.

## Verified at HEAD

- #607 holds: `captureMenuOpen` clicks the summary and screenshots on the next call, nothing settles animations (A,B,C,D). Reproduced locally: PNG pixel of a solid red fading panel read `[255,216,216]` while every functional menu field passed (B); panel `opacity: 0`, 1 running animation 4 ms after the click (D).
- The race is a class: all 7 screenshot sites in page-measure.mjs shoot right after load or action (A,B,C,D). `captureNavGroupsOpen` also measures each panel the moment it opens (B).
- Fonts race the wrap measure: `openPage` waits for load only, `measureHeaderFit` never awaits `document.fonts.ready` (C,D).
- Reduced-motion emulation does not settle an unguarded package fade: probe showed `opacity: 0` under reduce (B,D). No package rule mentions motion, nowrap or reduced motion (B,D).
- #612 holds: `rows`/`wrapped`/`broken_labels` cannot see a between-word wrap inside one link; reproduced at 1024 with `wrapped:false, rows:1, broken_labels:0` (A,B,C,D).
- The between-word pass was a decision for rail labels: issues/closed/satellite-nav-contract/package-desktop-nav/brief.md ("a rail label wrapping between words passes") (D, B cites the same design).
- `broken_labels` reads only direct text-node children, so a label inside a `<span>` is skipped (B,D).
- The CTA is measured nowhere, at any width; `EXPR_PHONE_HEADER` has no label measure (A,B,C,D).
- `measuredStateFailures` blocks on `wrapped`, `broken_labels`, `overflow_px`, `form`; `requireMeasuredJudged` halts on unjudged measured failures (A,B,C,D). The rubric's P1 list for default captures is closed ("P1 fails ... on any of:"), so a new reviewer fail condition is a change to what blocks, needs row N4 (A, after D).
- Rubric text misdescribes `broken_labels` as "clipped or ellipsized" (A,B,D), and "reviewer and checker run one rule" steers the reviewer to trust the JSON over the PNG (D).
- `measurementIdentity()` hashes page-measure.mjs, so a change recaptures built networks on rerun: the 6a forward path exists (B,C,D).

## Mechanisms

- M1 capture timing: captures and measures sample the page at action time, not its resting state (A,B,C,D).
- M2 measure shape: the header measure reports named defects (second row, split word, overflow), never how many lines each label takes, and covers only renderer nav hooks (A,B,C,D).
- Two parts, one owner file; neither fix repairs the other (B, A,C,D agree).

## Options with tags

Settle (fork capture-settle):
- Finish every finite animation and transition (`getAnimations()`, `finish()` where end time is finite), after `document.fonts.ready`, in one helper before every screenshot and every state read, including each nav-group panel before its measure (A,B,C,D; fonts B,C,D; per panel B,D). No timer. Matches Playwright `animations: "disabled"` for finite effects.
- Await `finished` with a cap: rejected, timer and starvation, rejected before in anchor-scroll-settle (A,B,C,D).
- Reduced-motion emulation: rejected, probe shows no effect without a package rule (A,B,C,D).
- Package or renderer rule forbidding opacity-start animation: rejected, removes a correct design (A,B,C,D).
- Infinite animations: leave running, `motion_observed` already reports them (A,D); cancel to first frame as Playwright does (C); report as unresolved motion, any refusal to N4 (B).
- Chained effects (an animation started by `animationend` or by the next frame): one more pass or a short bounded poll (C,D,B).
- Keep instant-scroll overrides: smooth scroll is not in `getAnimations()` (B,D).

Label lines (fork label-lines):
- Measure: one Range walk over each label's visible text descendants, count distinct line tops (4 px grouping as `rows`); fold the `broken_labels` per-word loop into the same walk (B,C,D; A's 2b).
- Height against line-height: rejected, padding, icons, `line-height: normal` (A,B,C,D).
- Renderer `:where()` default `white-space: nowrap`: A's pick; rejected by B,C,D: it forbids the decided rail wrap, is overridable, does not reach package CTA markup, and turns wrap into clipping.
- Fact or block: reported fact plus a reviewer instruction to judge it against the PNG and design direction, no code block (B,C,D); C adds a later N4 item to fold into the code block; D: the reviewer fail sentence itself is a change to what blocks (N4); B: any required field or judgment change needs an exact N4 accounting.
- Required field in `measuredStateFailures`: D would require presence; A notes `measurementIdentity()` already guarantees fresh captures carry it.
- Elements: every visible text-bearing link, button and summary inside the chrome root minus brand, at 360/390/1024/1440 (D, B similar with per-control identity); existing nav item set first, CTA only through a producer hook (C). Open phone menu links: include (B,D); exclude, stacked links wrap normally (A,C).
- Producer instruction: one sentence in design-satellite-homepage site-design.md that inline bar labels and the CTA stay on one line at desktop width (C,D); B prefers targeted package repair over new instructions.

## Pitfalls and what removes them

- `finish()` throws on infinite end time: filter by finite end time (A,B,C,D).
- `finished` rejects on cancel: not used (D,C).
- Delayed or next-frame transitions missed: settle after one frame, with a bounded second pass (A,C,D).
- `::before` icon and `::details-content` animations: include in the fixture proof (B,D).
- Static opacity defect must stay visible after settling, never forced to 1 (B).
- Motion inventory and reduced-motion visibility must still report after settling (B,C).
- Late font changes wrap: await fonts before measure (B,C,D).
- Nested spans, hyphenation, `<br>`, icon-only links: group fragments by top, never count rects; icon-only reports nothing (B,C,D).
- Client data: synthetic fixtures, N6 not consumed (B,C,D).
- capture-session fixture screenshot hashes may change on animated pages (D).

## Split proposals

- Two leaves, settle and label lines, independent, both edit page-measure.mjs (A,B,C). D: label lines in `menu_open` would read after settle, run settle first or merge.
- C: optional L3 N4 code block; optional L4 CTA hook.

## Where slots differ

1. Renderer nowrap default (A) against measure plus fact (B,C,D).
2. Infinite animations: leave running (A,D), cancel (C), report (B).
3. Reviewer judgment sentence: needs N4 (D, A agrees after reading the closed P1 list) or not stated (B,C).
4. Elements: whole chrome root (B,D) against nav items with CTA by hook (C).
5. Open phone menu links measured (B,D) or not (A,C).
6. Producer instruction sentence (C,D) or package repair only (B).
