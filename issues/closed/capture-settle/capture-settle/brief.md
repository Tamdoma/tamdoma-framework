# Brief: capture-settle

## What

`.claude/skills/_shared/libraries/page-measure.mjs` gets one settle step: await `document.fonts.ready`, then one pass over `document.getAnimations()` calling `finish()` on each animation whose `playState` is `running`, whose timeline is `document.timeline`, whose effect is not null, whose effect end time is finite and whose playback rate is not zero. No timer, no second pass.

It runs once per triggering action in the capture tab, after the action and before the screenshot and the layout or visibility reads: page load in `measureOnce`, `measureHeaderFit` and `measurePhoneHeader`; the menu click in `captureMenuOpen`; each group open in `captureNavGroupsOpen`, before that panel is measured; the scroll in `captureScrolled`; the anchor arrival in `captureAnchor`. In `measureOnce` it runs once more right after `emulate_media reduced-motion`, before the hidden-element read, and `motion_observed` is read before the first settle. The Tab walk, the tap close and the JavaScript-off tab in `captureMenuOpen` add no settle. The instant-scroll overrides in `captureScrolled` and `captureAnchor` stay.

Observable outcome: a phone menu whose panel fades in from opacity 0 is captured fully opaque, and every capture op is taken after each finite running document-timeline animation has finished; paused, looping, zero-rate and scroll-driven animations are left as they are. (A,B)

## Why

Report #607: the rendered review failed a site because its `home-390-menu-open` PNG caught the menu panel mid-fade (220 ms opacity animation), with the links unreadable; the site had spent its one design repair, so the operator had to edit the package by hand. All seven screenshot sites in page-measure.mjs shoot right after load or action, so load-in fades, nav-group panels and icon transitions have the same exposure. Built networks pick the change up through the existing path: `measurementIdentity()` hashes page-measure.mjs, and `prepare-rendered-review.ts` recaptures when the stored `measurement_hash` differs.

## Done-criteria

1. A home page whose `details.site-menu` panel fades in from opacity 0 over 220 ms gets a `captureMenuOpen` PNG in which a pixel inside the panel has the panel's settled colour, and its measured `menu_open` fields equal those of the same page without the animation; a panel with a static `opacity: 0.5` and no animation keeps that opacity in the PNG (B).
2. In one `capturePage` PNG, a transition with a 300 ms delay and a `::before` animation running at capture time show their end colour; a paused animation shows its paused colour; a scroll-driven animation (`animation-timeline: scroll()`) shows its scroll-0 colour; an infinite 1000 s animation shows its start colour, not its end colour; and a running animation with `playbackRate` 0 keeps its colour while the capture completes (C,D,B).
3. A page whose content fades in on load is captured at its end state by `capturePage`, `measureHeaderFit`, `measurePhoneHeader`, `captureScrolled` and `captureAnchor`, and `captureNavGroupsOpen` measures a group panel that animates in at its end geometry.
4. `measureOnce` on an animated page still lists its animations in `motion_observed`, and on a page whose reduced-motion rule starts a new animation that ends at `visibility: hidden`, `reduced_motion_visibility.newly_hidden` names that element (C,D).
5. A page whose fixture script adds a web font after load, served by an in-test server that holds the font response, is captured and measured after the font is in use: the measured text width is the loaded font's (C,D).
