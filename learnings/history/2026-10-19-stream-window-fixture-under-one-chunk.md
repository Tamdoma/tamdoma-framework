# 2026-10-19: stream-window fixtures under one source chunk hide skip-path stalls

## Case

Tamdoma/tamdoma-framework#311. The media range Worker (`.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` `windowStream`) hung on every range starting past the first source chunk. Chart: `issues/chart/media-range-seek`.

## Evidence

- `pull` returned after discarding a whole pre-window chunk without enqueuing. A ReadableStream calls `pull` again only after an enqueue or a read that arrives during pulling, so the window stream stalled and workerd cancelled the request as hung.
- Local tests used an 8,208-byte asset and a 4 MiB source read from byte 0; the deploy check probed only `bytes=1-`. All of them stayed inside chunk 1 and passed.
- A scratch Miniflare run on 2026-10-19 with a 3 MiB asset reproduced the hang for mid-file, suffix and late open-ended ranges and showed a looping `pull` serving them exactly.

## Learning

A stream transform that skips input must be tested with input spanning several source chunks and a window starting past the first one, and a `pull` must loop until it enqueues or closes.

Applied 2026-12-01 by .claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:60-72: the only skipping pull loops until it enqueues or closes; media-range.test.ts:195 runs a multi-chunk window case in test:cf-workers-deploy at merge verify
