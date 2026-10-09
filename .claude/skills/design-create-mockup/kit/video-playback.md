# Video Playback Contract

Single authority for `<video>` markup in mockup HTML. Emitted by `build/variant-builder`, `build/page-builder` and `phases/whole-skill-page-mockups`; verified by `finalize/variant-assembler`, `finalize/page-assembler`, the playback probe and the Playwright acceptance spec. Video never enters `images[]` and is never rendered through `<img>`.

## Source of Values

Every `src`, `data-src`, `poster` and `<track src>` value is a staged `delivered_path` under `assets/videos/` read from the matching `video_groups[]` entry in `assets/provenance.json` (reached via `media_context.provenance_path`) — never an external URL, never a path into the managed media pool. Workers never write video binaries.

Each staged group carries `{use_id, role, video: {delivered_path, source_path, hash}, poster: {delivered_path, source_path, hash}, captions: [{delivered_path, source_path, hash, srclang, label}], text_alternative?}`.

## Required Attributes

Every emitted `<video>` carries `data-video-role="background|content"` and `data-use-id="<use_id>"` matching its staged group. A staged `role` of `uncertain` renders exactly as `content`.

## Role: background

Decorative motion behind content. No binary reference is ever emitted as `src` in markup; the staged `video.delivered_path` goes on `data-src` only:

```html
<video data-video-role="background" data-use-id="<use_id>"
       muted playsinline loop preload="none"
       poster="assets/videos/…"
       data-src="assets/videos/…"></video>
```

- An inline script copies `data-src` to `src` and calls `play()` only after IntersectionObserver reports the element on screen AND `matchMedia('(prefers-reduced-motion: reduce)')` does not match. Under reduced motion the source never binds, so zero video requests fire and the poster shows.
- Never an `autoplay` attribute; the script is the only starter.
- A visitor pause persists across scroll re-entry: the script sets a flag on user-initiated pause and never auto-resumes.
- If `play()` rejects, the poster stays and a play control is offered — add the `controls` attribute so the visitor can start it manually.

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
