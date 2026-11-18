# read-scope final-shape check: slot D

2026-11-16. Read: fork sections Carries, Operator rounds 1-5, Consult rounds 2-4, Final shape. Checked in code: the read skill's routes (`arch-extract-competition-data/SKILL.md` in the worktree), the keyword skill's targeted subroutines, `write-review-copy/SKILL.md`, `write-content/kit/contracts.md`, `settings.yaml`.

F3, F5, F6, F9 and F11: no findings. Seven findings on the rest.

## Findings

| Code | F line | Kind | Finding |
|---|---|---|---|
| X1 | F2 | Mechanism the framework lacks | "The targeted route re-reads that page" does not exist. The read skill's `targeted` route only resumes unread reads after a CAPTCHA stop (`SKILL.md` routes table, `targeted/resume-reads`). The keyword skill's `targeted` route replaces one whole office (`targeted/apply-change.md:5`). Neither takes a new phrase for one page. My round 4 note called this "the existing rerun". That was wrong. |
| X2 | F2 | Contradiction inside the line | A thin read has fewer than 3 real competitors (`settings.yaml:29`). "At least 2 of the first 3 real competitors' titles agree" can then pass only when exactly 2 exist and both agree. With 1 real competitor it never passes. The operator's words were "take the first real competitor" (round 4). |
| X3 | F2 | Cannot check | The fork records "Taken: 1j" but not the text of option 1j. I could not compare F2 with what the operator took. |
| X4 | F10 | Mechanism the framework lacks | "The writing agent finds real, sourced local facts" has no home today. The writer takes place facts from `facts/local.md` entries (`write-content/kit/contracts.md:113`). The copy reviewer removes "a claim no record supports" (`write-review-copy/SKILL.md:126`). A fact the writer finds and does not save to a record gets removed. F10 must say where the found fact and its source are saved. |
| X5 | F10 | Taken item with no rule | Operator round 5: "they all need to be unique all the time". F10 builds a page on Ads code, type and volume alone. It has no rule for an area where no real fact is found. That page would not be unique. |
| X6 | F10 | Taken item missing | Operator round 1, 6a: "the sections can be inferred from the actual location they belong to". F10 does not say a geo-area page takes its sections from its parent office's read. |
| X7 | F8 | Narrower than what was taken | 3a and 3c were taken for "unread pages". F8 covers only "services past the cap". A page whose read was skipped by a CAPTCHA is also unread (signposts S3 correction from S21). F8 should name both, or say they differ. |

## Smaller points

- P1 Carries not named as reopened. The fork says locks must be respected or named as reopened. F1 reopens E10b/S5 (bare head term), because the city phrase can now be read. F10 reopens S7 (the town read decides the town page). No F line says so.
- P2 5b (no operator stop before the reads) is taken in round 1 and appears in no F line.
- P3 F2's trigger is wide at the small offices. The fork's own facts say 20 of 24 service entries at Niagara Falls and Sanborn have unknown volume. Under "unknown volume, bucket tie", most services there count as unsure. This is a consequence to state, not an error.
- P4 Operator round 4 said "we will not put any restrictions, so, not at most 10 pages per site". F10 reads that as the cap only and keeps the 20+ floor and the Neighborhood rule. I read it the same way. The operator has not confirmed those two gates in words.
