# Brief: mockup-video-delivery

## What
A typed video group (video, poster, captions, text alternative) goes through the selected-artifact inventory, compositions, mockup staging and the bundle-to-build adapter, and is never carried as `images[]`. Playback markup follows the use's role. Background: muted inline loop, autoplay only with motion allowed and on screen, persistent pause, reduced motion shows the poster with no automatic video requests, denial keeps poster plus play. Content: poster plus native controls, user-started, sound allowed, preload metadata. Captions are native `<track kind="captions" srclang label>` from the companion WebVTT. A silent meaningful content video renders or links its text alternative on the page. An automated playback probe per use in the local rendered review checks the role's states (content: play, pause, seek, sound, caption cues; background: reduced motion with no video request, pause persistence, autoplay denial versus decode failure) and records unknowns. No Lens simulation suite.

It consumes video-intake-optimizer's managed video pool and map (outputs, posters, captions, roles, text alternatives) and mockup-asset-bundle's bundle staging, provenance map and adapter, which this leaf extends with the video group, and mockup-type-authority's type copy (MP4, WebM and WebVTT admission in staging and inventory). It produces the video group in the adapter consumed by site-media-publisher.

## Why
GitHub Tamdoma/tamdoma-framework#123 and #129: the mockup contract allows hero video but inventory, staging and coverage treat media as images, so video is dropped or rejected, and nothing checks that video actually plays.

## Done-criteria
1. A mockup with one background and one content video stages the MP4, poster and WebVTT into the bundle with entries in the provenance map, and the inventory and adapter list them as a video group with no `images[]` entry.
2. The background video renders muted, inline and looping, starts only when on screen with motion allowed, and stays paused after the visitor pauses it across scroll. Under reduced motion the poster shows and the request log has no video request.
3. The content video renders with poster and native controls, does not autoplay, plays with sound after a user start, seeks, and shows caption cues from its `<track>`.
4. A silent content video marked meaningful renders its text alternative on the page or a visible link to it.
5. The playback probe records each use's role states as pass, fail or unknown, and distinguishes autoplay denial from decode failure using a deliberately corrupted MP4.
6. Live on the retained Lens Upload Verification project (A,B): the run starts only when the project lists 0 files. Uploading the bundle serves the MP4 with `video/mp4` and a 206 response to a Range request, and the WebVTT with `text/vtt`. Every recorded written path is deleted and read back absent through the list and served URLs.
7. Browser acceptance (A,B): criteria 2-4 run in consumer-local Playwright with headless Chromium, trace on and no video, on fixture pages built from the real builder output. The criterion 5 playback probe stays the product probe in the local rendered review and is recorded as a separate stage.
8. Real run (A,B): one recorded design-create-mockup builder and assembler run on a fixture with one background and one content video writes the role playback markup and the video group. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest` through the real staging, inventory and adapter.
9. Spine (A,B): this leaf adds the video group stage (builder replay, then the real adapter extension) to the media spine in `bun run hooks:selftest` and deletes its stand-in.
