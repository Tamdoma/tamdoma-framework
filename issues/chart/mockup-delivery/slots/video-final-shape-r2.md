# video: final shape r2 (A), after Round 7b

Operator 2026-10-06 verbatim: "02 | q2 2a | q3 a |" (read as O2, 2a, 3a).

Base: slots/video-final-shape.md with every B correction in slots/video-final-check-B.md F1-F6 applied (forks/video.md Findings).

O2 size bound 25 MiB per video file end to end:
- Lens repo: MOCKUP_MAX_UPLOAD_BYTES 10485760 -> 26214400 in both env blocks of workers/api/wrangler.toml (:29, :63), and DEFAULT_MOCKUP_MAX_UPLOAD_BYTES (handlers/mockups.ts:17) to the same value. Batch bounds (200 files, 50 MiB) unchanged.
- Framework: LENS_MOCKUP_MAX_FILE_BYTES (integrations/lens/shared.ts:579) -> 25 MiB. Batch splitting kept. A single 25 MiB file still fits one 50 MiB batch.
- Site: Workers static asset 25 MiB per file matches; no change.
- Intake measures actual output bytes. Over 25 MiB holds approval with a triage entry naming the file, size and choices (shorter source from client, or operator changes requirement). Never trimmed, never CRF raised to fit.
- Order: Lens limit deployed and proven before the framework limit is raised (framework never admits what Lens rejects).
- Pending pre-handoff proof: real-identity upload of one disposable ~20 MiB MP4 and one .vtt to a disposable Lens project, read-back of bytes, MIME, HTTP range response, then delete and absence read-back.

2a captions as companion WebVTT:
- `.vtt` -> text/vtt added to Lens MOCKUP_CONTENT_TYPES (packages/shared/src/mockupPath.ts), framework LENS_MOCKUP_EXTENSIONS, static-http.mjs content types, selected-artifact inventory and the site copier/adapter. `.mp4`/`.webm` also added to framework LENS_MOCKUP_EXTENSIONS (Lens already serves them). Which list is the single authority is the extension-authority fork; this fork only requires these types to be admitted.
- Caption record per video use: language, label, kind captions, video revision, hash. Staged with its video. Native `<track kind="captions" srclang label>`.
- Embedded subtitle tracks in the source are extracted to WebVTT, not dropped by stream selection.

3a missing captions:
- A content video whose audio has speech or meaningful sound, with no caption file, holds approval with a triage entry asking the operator or client for one. The agent judges whether audio is meaningful from listening evidence (ffprobe stream presence alone is not proof). Unclear means ask.
- No speech-to-text tool is added.
- Supplied captions are checked for timing against the video duration and spot-checked by the agent for accuracy before approval.
- Silent meaningful content video needs a text alternative (WCAG 1.2.1) recorded with the use.

Questions for the check:
- Any HEAD or Lens consumer of the 10 MiB value missed above (tests, docs, other code)?
- Does anything make 3a's "agent judges meaningful audio" unworkable, and what is the simplest honest evidence?
- Anything in r2 that contradicts the taken bundle or lens-review-set forks?
