# Video Playback Contract

Single authority for `<video>` markup in mockup HTML. Emitted by `build/variant-builder`, `build/page-builder` and `phases/whole-skill-page-mockups`; verified by `finalize/variant-assembler`, `finalize/page-assembler`, the playback probe and the Playwright acceptance spec. Video never enters `images[]` and is never rendered through `<img>`.

## Source of Values

Every `src`, `data-src`, `poster` and `<track src>` value is a staged `delivered_path` under `assets/videos/` read from the matching `video_groups[]` entry in `assets/provenance.json` (reached via `media_context.provenance_path`) — never an external URL, never a path into the managed media pool. Workers never write video binaries.

Each staged group carries `{use_id, role, video: {delivered_path, source_path, hash}, poster: {delivered_path, source_path, hash}, captions: [{delivered_path, source_path, hash, srclang, label}], text_alternative?}`.

## Required Attributes

Every emitted `<video>` carries `data-video-role="background|content"` and `data-use-id="<use_id>"` matching its staged group. A staged `role` of `uncertain` renders exactly as `content`.

## Role: background

Decorative motion behind content. No binary reference is ever emitted as `src` in markup; the staged `video.delivered_path` goes on `data-src` only. Each background video is accompanied by its hidden toggle button, positioned visibly inside the same section:

```html
<video data-video-role="background" data-use-id="<use_id>"
       muted playsinline loop preload="none"
       poster="assets/videos/…"
       data-src="assets/videos/…"></video>
<button type="button" data-video-toggle="<use_id>" aria-label="Play background video" hidden>
  Play background video
</button>
```

Playback is driven by this reference controller. Emit it verbatim — the only permitted adaptations are the toggle's styling and accessible-name text. The required behaviors below are non-negotiable:

```html
<script>
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  document.querySelectorAll('video[data-video-role="background"][data-src]').forEach(function (video) {
    var toggle = document.querySelector('[data-video-toggle="' + video.getAttribute('data-use-id') + '"]');
    var userPaused = false;
    var offerManual = function () {
      video.setAttribute('controls', '');
      if (toggle) { toggle.hidden = false; }
    };
    video.addEventListener('pause', function () { userPaused = true; });
    video.addEventListener('play', function () { userPaused = false; });
    if (toggle) {
      toggle.addEventListener('click', function () {
        if (video.paused) { video.play().catch(offerManual); } else { video.pause(); }
      });
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || userPaused) return;
        if (!video.getAttribute('src')) { video.src = video.getAttribute('data-src'); }
        video.play().catch(offerManual);
      });
    });
    observer.observe(video);
  });
})();
</script>
```

- The script copies `data-src` to `src` and calls `play()` only after IntersectionObserver reports the element on screen AND `matchMedia('(prefers-reduced-motion: reduce)')` does not match. Under reduced motion the source never binds, so zero video requests fire and the poster shows.
- Never an `autoplay` attribute; the script is the only starter.
- A visitor pause persists across scroll re-entry: the `pause` event sets `userPaused`, which blocks every subsequent `play()` call until the next `play` event. The controller never calls `pause()` itself — off-screen the muted loop keeps playing, so every `pause` event is visitor-initiated.
- If `play()` rejects, the poster stays and a play control is offered: the controller sets the `controls` attribute AND reveals the video's `<button data-video-toggle>` so the visitor can start it manually.
- The toggle stays hidden while playback works. When revealed (or any time it is visible) it pauses a playing video or plays a paused one.
- Do not add a scroll-exit `pause()`: the `pause` listener treats every pause as visitor-initiated, so a controller pause dead-ends autoplay on re-entry.
- A pause by any path — `video.pause()`, the toggle, or native controls — sets `userPaused`; wiring the flag to the toggle alone does not satisfy this contract.

## Role: content (and uncertain)

Visitor-started media with sound. The staged `video.delivered_path` goes on `src`:

```html
<video data-video-role="content" data-use-id="<use_id>"
       controls preload="metadata"
       poster="assets/videos/…"
       src="assets/videos/…">
  <track kind="captions" src="assets/videos/…" srclang="en" label="English">
</video>
```

- Never `autoplay`, never muted — the visitor starts playback and sound is allowed.
- One `<track kind="captions" srclang label>` per `video_groups[].captions[]` entry; `srclang` takes the entry's `srclang`, `label` takes its `label`, `src` takes its `delivered_path`.

## Text Alternative

When the staged group's `text_alternative` is non-empty, render the alternative text inline beside the video or as a visible link to it.
