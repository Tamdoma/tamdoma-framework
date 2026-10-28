# Merged opening map (A + B)

Sources: [map-A.md](map-A.md), [map-B.md](map-B.md). Tags show which slot holds each point.

## Systemic cause (A,B)

Most reports are one fact with two authorities that drift: path spelling vs manifest (A,B), launcher vs worker identity (A,B), run result vs verdict (A,B), live vs replay terminal rule (A,B), design check vs build/link plan (A,B), renderer intent written after its consumers (A,B), manifest status vs outcome store (A,B). B adds: handwritten parsers inferring structure from punctuation/indentation (#420, #428, #438) (B; A agrees). Fix by keeping one authority and deleting the other path. No generic framework rewrite (B).

## Charts (A split, B agrees on independence)

| Chart | Reports | Leaves (parallel) |
|---|---|---|
| satellite-design-lane | #429 #439 #433 #432 #427 #431 #436 #440 (#434 off route) | unit path authority; design attempt identity; directions revalidation; renderer intent; client-link rule; contact form copy |
| satellite-review-render | #435 #437 #423 #417 (close #404 #416 #418) | package chrome measurement; package layout repair route; responsive photos |
| progression-evidence | #424 #426 #444 #430 #445 | terminal evidence; verification verdict; worker identity; checkpoint skip; analytics record update |
| local-verify-parsers | #419 #420 #425 #428 #438 | schema gate base; spam kit parse; path-with-space fixture; sentence extraction; manifest status |
| template-image-slots | #441 #442 | census input; explicit template image source |
| emdash-convert-parity | #443 | convert preservation; zone pagination; probe failure status; repo path boundary |

No cross-chart implementation dependency (A,B). Acceptance-only couplings noted by B (A1-A5 in map-B.md) stay as proof notes, never blocked-by.

## Superseded or held (A,B)

- #404 fixed by dcf95e7bf (site reviews P1-only, no peer pins) (A,B).
- #416 fixed for current builds by e3cef45a3 (pooled path retired, package logo sized); frozen bundles keep the old markup by design (A,B).
- #418 fixed by 68bfa1e19 (package validator rejects raw hex roles) (A,B).
- #434 no deleting actor identified; no code change justified (A,B). Stays open, recorded only.

## Points where slots differ

- #438: B picks a YAML parser for sync; A picks removing the manifest status projection (19 docs read it) so the outcome store is the only authority. Settled in local-verify-parsers.
- #419: B picks moving the gate out of cheap into an explicitly based lifecycle check; A picks the gate deriving its own base (merge-base with origin/main) so the arg/env path and the UsageError disappear. Settled in local-verify-parsers.
- #427/#431: B picks a narrow chrome producer step before design; A picks a deterministic chrome migration in the step that moves the target. Settled in satellite-design-lane.
- #428: B picks sentence-splitter (installed); A picks Markdown-aware prose extraction then a sentence segmenter, either package acceptable. Settled in local-verify-parsers.
- #436: B picks running the audit's link rule at save; A picks putting the rule in the renderer that both save-check and build run. Settled in satellite-design-lane.
