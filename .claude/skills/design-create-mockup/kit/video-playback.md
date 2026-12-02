# Video Playback Contract

Single authority for `<video>` markup in mockup HTML. Emitted by `build/variant-builder`, `build/page-builder` and `phases/whole-skill-page-mockups`; verified by `finalize/variant-assembler`, `finalize/page-assembler`, the playback probe and the Playwright acceptance spec. Video never enters `images[]` and is never rendered through `<img>`.

## Source of Values

Every `src`, `data-src`, `poster` and `<track src>` value is a staged `delivered_path` under `assets/videos/` read from the matching `video_groups[]` entry in `assets/provenance.json` (reached via `media_context.provenance_path`) — never an external URL, never a path into the managed media pool. Workers never write video binaries.

Each staged group carries `{use_id, role, video: {delivered_path, source_path, hash}, poster: {delivered_path, source_path, hash}, captions: [{delivered_path, source_path, hash, srclang, label}], text_alternative?}`.

## Required Attributes

Every emitted `<video>` carries `data-video-role="background|content"` and `data-use-id="<use_id>"` matching its staged group. A staged `role` of `uncertain` renders exactly as `content`.

## Role: background

Decorative motion behind content. No binary reference is ever emitted as `src` in markup; the staged `video.delivered_path` goes on `data-src` only. Each background video is accompanied by its toggle button, rendered visible inside the same section — the toggle is the always-available visitor pause/play control:

```html
<video data-video-role="background" data-use-id="<use_id>"
       muted playsinline loop preload="none"
       poster="assets/videos/…"
       data-src="assets/videos/…"></video>
<button type="button" data-video-toggle="<use_id>" aria-pressed="false" aria-label="Pause background video"
        data-label-pause="Pause background video" data-label-play="Play background video">
  <span data-video-toggle-label>Pause background video</span>
</button>
```

Playback is driven by this reference controller — the sanctioned implementation. Emit it verbatim, or emit a functionally equivalent controller that preserves every required behavior below: the behaviors are the binding norm and the controller may be restructured only while keeping each of them. Toggle markup, styling and label text remain the adaptation space:

```html
<script>
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;
  document.querySelectorAll('video[data-video-role="background"][data-src]').forEach(function (video) {
    var toggle = document.querySelector('[data-video-toggle="' + video.getAttribute('data-use-id') + '"]');
    var userPaused = false;
    var systemPause = false;
    var bind = function () {
      if (!video.getAttribute('src')) { video.src = video.getAttribute('data-src'); }
    };
    var offerManual = function () { video.setAttribute('controls', ''); };
    var render = function () {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', String(video.paused));
      var labelEl = toggle.querySelector('[data-video-toggle-label]');
      if (labelEl && toggle.hasAttribute('data-label-pause')) {
        labelEl.textContent = video.paused ? toggle.getAttribute('data-label-play') : toggle.getAttribute('data-label-pause');
        toggle.setAttribute('aria-label', labelEl.textContent);
      }
    };
    var play = function () {
      if (userPaused) return;
      bind();
      video.play().catch(function (err) { if (err && err.name === 'NotAllowedError') { offerManual(); } });
    };
    video.addEventListener('pause', function () {
      if (systemPause) { systemPause = false; } else { userPaused = true; }
      render();
    });
    video.addEventListener('play', function () { userPaused = false; render(); });
    if (toggle) {
      toggle.addEventListener('click', function () {
        if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
      });
      render();
    }
    if (reduce.matches) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (reduce.matches) return;
          play();
        } else if (!video.paused) {
          systemPause = true;
          video.pause();
        }
      });
    });
    observer.observe(video);
  });
})();
</script>
```

- The script copies `data-src` to `src` and calls `play()` only after IntersectionObserver reports the element on screen AND `matchMedia('(prefers-reduced-motion: reduce)')` does not match. Under reduced motion no autoplay path runs and the source never binds on scroll, so zero video requests fire and the poster shows. Without IntersectionObserver nothing autoplays and the toggle is the only start.
- Never an `autoplay` attribute; the script is the only starter.
- A visitor pause through the toggle persists across scroll re-entry: the toggle click marks a persistent flag that gates every autoplay restart until the visitor plays again. The reference also sets `userPaused` on any non-controller `pause` event and clears it on `play`; marking the flag in the click handler is an equivalent implementation. Known residual: a pause through native controls (which appear only when autoplay is denied) may not persist across re-entry — controllers SHOULD mark the flag on any pause, but the toggle path is the binding norm.
- The controller pauses a playing video when it scrolls off-screen, and that pause never counts as a visitor pause — re-entry resumes playback. The reference sets `systemPause` first so the `pause` listener consumes it without marking `userPaused`; equivalently, a controller that only marks the flag on visitor paths needs no flag consumption.
- The toggle is always visible — never emitted `hidden`. Its click pauses a playing video or plays a paused one, binding `src` from `data-src` first when needed. The controller keeps the toggle's `aria-pressed` in sync with playback state and swaps the `[data-video-toggle-label]` span text (and `aria-label`) between `data-label-pause` and `data-label-play`; icon or richer label treatment is markup plus CSS keyed on `aria-pressed`, never a controller rewrite.
- The toggle click handler is wired before the reduced-motion gate, so a deliberate visitor click under `prefers-reduced-motion: reduce` still binds and plays on demand.
- If autoplay is denied, the poster stays and the controller sets the `controls` attribute so native controls appear; the already-visible toggle remains a manual start.
- Marking the controller's own scroll-exit pause as a visitor pause dead-ends autoplay on re-entry and fails this contract.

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
