# Reference scan extension coverage

Case: team-data-relocation review B, 2026-10-01.

Evidence: the new old-path scan reads five extensions, while the live .claude tree also contains .mjs, .html and .txt files. A broader review scan found no stale reference, so this remained a Nit.

Learning: match a reference scan’s file coverage to its stated contract. An extension allowlist cannot prove absence across every text file under a directory.
