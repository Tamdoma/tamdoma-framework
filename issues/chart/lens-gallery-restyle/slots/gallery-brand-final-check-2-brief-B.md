# Brief: gallery-brand final-shape check 2, slot B

Reading rule: read process text by named section for this step, locate a section before reading it, batch independent reads with bounded output, and read content you already hold at most once per session; unread, changed or compacted content stays readable; the full source is allowed when it is the subject of the work. Reads name sections, never line ranges.

Your check `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-gallery-restyle/slots/gallery-brand-final-check-B.md` R1 is accepted as a real gap. A replaces your R2 correction and the R1 recovery with one change [C2] to point 3 of the final shape:

[C2] Restyle's source check covers only reviewed bytes: every path in the round's `publish.json` except `index.html` and gallery-only assets (the same exemption `check-review-evidence.ts` applies), path and hash equal in `_lens-publish/round-NNN/`. Restyle writes the new `index.html` (and the presentation's gallery-only assets, removing gallery-only assets the new index no longer references) into that round directory in place, each file replaced atomically, then uploads, runs the identity check, then rewrites `publish.json`. No separate replacement directory. Any interruption leaves the reviewed bytes unchanged, so a rerun passes the source check and converges. Missing or changed reviewed bytes refuse and name the paths.

Return disagreements only, with evidence, or one line if none, to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-gallery-restyle/slots/gallery-brand-final-check-2-B.md`. Edit no other file.
