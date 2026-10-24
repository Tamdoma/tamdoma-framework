# Fork: stages

Question: does hooks:selftest run before core or inside it?

## Findings

- fast = cheap (26 s) then hooks:selftest (45-77 s in merge logs), before core (package.json `framework:verify:fast`) (A,B,C).
- 1 of 7 recent reds stopped in fast, at selftest after cheap passed; on the 22-run sample the move saves 45-77 s on 15 greens and costs about 205 s of core on the one selftest red (C).
- verify-speed kept fast before core for "selftest under browser load" (verify-speed/CHART.md Off route); the load concern was the nested spawnSync stall, a Bun 1.4.2 defect removed by the bun pin (bun-spawnsync-stall, closed 2026-10-08).
- One green run does not show an unchanged flake rate; the move must not ship together with the lane change (B).

## Taken

O2 (operator, 2026-10-20, "stages o2"): hooks:selftest moves into core's parallel set; cheap stays the only stage before core. A separate leaf after the lanes leaf, kept only if several real merge verifies stay green and get shorter, with every red reported (B's conditions).

Handoff note (draft review B F2, C D1): the leaf proves the keep condition with three green full verifies at its final head against three base runs; the real merges after it lands are a CHART.md Pending step for the door.
