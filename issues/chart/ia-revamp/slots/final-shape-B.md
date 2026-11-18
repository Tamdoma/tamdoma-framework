# Final-shape check: B

1. S1: agree.
2. S2: defect. When a candidate has reported volume and another is null, “nulls go to the record name” could override the highest reported volume. Specify whether only an all-null set uses the record name. Source: `forks/page-selection.md`, Taken E10a, requires the highest-volume service term.
3. S3: defect. A global “3+ merge” conflicts with S6's requirement that every city's read agree. State that the global service decision requires agreement across city reads. Source: `forks/page-selection.md`, Taken E9 and E19.
4. S4: agree.
5. S5: agree.
6. S6: agree.
7. S7: agree.
8. S8: agree.
9. S9: defect. “About 25 ... at most” leaves the hard limit unclear, but S18 requires a script to check against a limit. Define the exact cap and how to handle exceeding it. Source: `.claude/skills/_template/SKILL.md`, Input Validation (BLOCKING).
10. S10: defect. The per-read rule requires an office city even for S8 and S13 national/e-commerce routes, which use target country rather than an office. Define the route-appropriate location and validation. Source: `forks/page-selection.md`, Taken E17a/E17b and E15c.
11. S11: agree.
12. S12: agree.
13. S13: agree.
14. S14: agree.
15. S15: agree.
16. S16: agree.
17. S17: agree.
18. S18: defect. “7 of 8 vs saved runs” does not say which runs or how to score a phrase with fewer than eight results. Name the baseline and denominator so a failing or thin result cannot pass by interpretation. Source: `forks/page-selection.md`, Taken E3 and E9.
