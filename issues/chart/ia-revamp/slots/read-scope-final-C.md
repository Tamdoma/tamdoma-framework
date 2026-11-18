# Read-scope final-shape check, slot C

Findings only.

- X1 (F2, contradiction inside the line): F2 merges two different consult triggers into one rule. It includes "a thin read" as unsure, then requires agreement from at least 2 of the first 3 real competitors. The settings bar is `thin_real_competitors_below: 3`, so a thin read has fewer than 3 real competitors and cannot meet the 2-of-first-3 test as written. D's thin path was a suggestion at the existing thin stop. C's 2-of-3 path was for pre-read unsure flags and required at least 3 real competitors. F2 combines them without keeping their separate conditions. Title timing has the same defect: thin status is known only after IA marking, after the reader has left page 1, so titles cannot be saved for thin reads by a second call on the loaded page unless titles are saved before thin status exists.

- X2 (F2, mechanism the framework lacks as written): F2 says "the targeted route re-reads that page" for an IA-suggested phrase. The competition skill's existing targeted route clears a CAPTCHA stop and plans reads still missing from `phrases.yaml`; saved reads are kept and not read again (subroutines/targeted/resume-reads.md, Purpose, competition worktree). An IA-suggested phrase is not in `phrases.yaml`, and its service already has a saved read. That route cannot re-read it. F2 also drops the volume check that Consult round 4 records for C's trigger. As written, an accepted suggestion has no existing path into keyword output, volume data, or the read plan.

- X3 (F10, taken item missing): Operator round 1 item 6a says geo-area page sections are inferred from the actual location they fall under. F10 states the page rule, uniqueness, writing-agent facts, and mentions. It never states that a geo-area page's sections come from its parent office. That parent-office section source was carried through the consult rounds and is absent from the final shape.

- X4 (F10, part of 6i missing): Consult round 3 defines D's 6i as volume-ordered with ties by record order. The operator leaned to 6i in round 4 with the cap removed. F10 says only "ordered by volume". With Ads bucket volumes, ties are common, so the tie rule is part of the taken option and is missing.

No other findings in F1 and F3-F9, F11 under the four checks in the brief.
