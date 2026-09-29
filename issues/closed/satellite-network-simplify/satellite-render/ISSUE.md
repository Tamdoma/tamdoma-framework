# Issue: satellite-render

- [satellite-build](satellite-build/brief.md): satellite-owned static MPA renderer with seeded variants, token-only colour, a pinned version with two upgrade resolutions, a per-site build record and a final-byte audit over HTTP (#42.1 #42.3 #44 #49 #59 #60 #63 #65)
- [satellite-review](satellite-review/brief.md): captured pages reviewed in one subscription session per up to 10 sites, per-site results in the gate-owned repairs envelope, and fresh results required by status and approval (#62 #63)
- [render-tight-lists](render-tight-lists/brief.md): renderer open rules respect markdown-it hidden tokens so tight lists emit balanced HTML, unblocking live-replay network-build
- [renderer-release-1-0-1](renderer-release-1-0-1/brief.md): frozen renderer release 1.0.1 carrying the tight-list fix so fresh network builds stop emitting unclosed <p>, unblocking live-replay network-build
- [variant-geometry](variant-geometry/brief.md): variant modules render distinct geometry and network assignment spreads header and hero pairs, released as a new frozen renderer, unblocking live-replay rendered review
- [ranked-list-heading](ranked-list-heading/brief.md): network-build audit finds the ranked list in real renderer output, so rank-placement client links pass, unblocking live-replay
