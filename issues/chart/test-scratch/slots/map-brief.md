# Map brief: framework test scratch (B, C, D, blind)

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/INTAKE.md and its linked files. Map the framework repo (/home/ivan/Work/infra/tamdoma/framework) independently. Don't read other slots' map files.

Goal: framework tests stop leaving temp files and folders behind, fixed at the source that creates them, not by more cleaning. Leaf temp is now on disk and swept after 2 h, so this is about speed, disk use and correctness, not RAM.

Answer:
1. Producers: each code path that creates temp or scratch outside a run's own lifetime, or leaves it behind when killed (file:line). Give its size and count evidence where you have it. Include bunx installs, scratch repos, build trees, browser profiles, fixed /tmp paths and socket-path fallbacks.
2. Overlap: which of these the existing test-cost leaves already fix (framework issues/open/test-cost/*). Cite the brief or design line. Name the gaps.
3. Forks: the real choices, for example a shared scratch helper vs per-site fixes, the socket path location, and isolated copies vs reuse. For each, say what each option could break later.
4. Split: suggested leaves by independent outcome, and any real dependency between them.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/map-<your slot letter>.md. Under 70 lines, file:line per claim, low-confidence items marked. Change nothing else.
