# quality-acceptable judgment recording

Real claude -p session running the temporary fork skill
proof-video-judge: the child hashed the source clip and the judged
output, extracted frames at fixed timestamps with the consumer
project ffmpeg (node_modules/ffmpeg-static/ffmpeg), compared them, and wrote
verdict.json (acceptable) plus a binding judgment-record.json.

- judgment-record.json: source/output path+sha256 binding, method,
  compared frame list, verdict and reasons.
- child-transcript.jsonl: forked skill transcript, verbatim.
- meta.json: model, argv, captured_at, leaf_revision, clip command,
  source/output sha256.

The mp4 bytes are generated at record time and never committed;
bindings are by sha256. Re-record wholesale via scripts/record.ts.
