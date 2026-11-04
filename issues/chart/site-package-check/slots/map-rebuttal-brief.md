# Brief: disagreement-only rebuttal on the merged map (seat B or C)

Reading rule: read process text by named section; locate a section before reading it, batch independent reads with bounded output, read content you already hold at most once per session; sections not yet read, changed content and content lost to compaction stay readable; full source allowed when it is the subject; name sections, never line ranges.

Read only /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/slots/map-merged.md. Return one rebuttal: only points where you disagree or where the notes misstate your map or the code, with evidence (file and function). Judge A's O2d concretely against the code: does frozen `prepare` on a scratch copy really validate the package without writes to the real site, does it cover the rules that differ between versions, what breaks. Name what would change your pick. Under 30 lines; "none" if no disagreement.

Return path: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/slots/map-rebuttal-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/slots/map-rebuttal-C.md. Then run exactly one shell command: hc send t3k "done <your seat letter>: <your return path>". Edit no other file.
