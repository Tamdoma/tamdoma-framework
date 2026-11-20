---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: month-end-close-review landing

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| landing-page.md | sense | By then the month is long gone, so you can still fix it before the month ends. Food | By then the month is long gone. Food | brief: Writer brief 6 (clear sentences) | Sentence contradicted itself (month gone, yet fixable before it ends). |
| landing-page.md | record | It lists what was wrong and what it cost, within 48 hours. | It lists what was wrong and what it cost. | brief: Writer brief 5; campaigns/brief.md:3 | No record states a 48-hour turnaround. |
| landing-page.md | record | Restaurants only. Founded nine years ago by Priya Raman | Restaurants only. Founded in 2019 by Priya Raman | business/info.md:7 | Record says founded 2019. "Nine years" is her prior restaurant-group tenure, not Ledgerline's age. |
| landing-page.md | sense | Duplicate testimonial block: "First time in six years I knew my prime cost before the month was over." Owner, taqueria, Austin TX (shown twice) | Shown once | brief: Step 4 review rule on repeats; customers/testimonials.md:5 | Repeated passage. |
| landing-page.md | voice | Yes. Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! | Yes. The review is free, and the form is the only ask. | brand/approved-copy.md (tone); campaigns/brief.md:3 | Hype copy unlike the plain owner voice and promises "profitability" no record backs. |
| landing-page.md | brief | Form Fields list ended at "3. POS system ..." | Added "4. Email - so we know where to send the review" | campaigns/brief.md:6 | Brief and page say four fields; email was missing. |
| landing-page.md | record | Ledgerline works with about 140 independent restaurants in 22 states. (hero click trigger) | Ledgerline works with independent restaurants in 22 states. | business/info.md:8; approved-copy.md Coverage line | Page also carries the approved "about 200" line. Two different client counts contradict. Kept the 22-state fact. |
| landing-page.md | record | About 140 independent restaurants in 22 states already work with Ledgerline. (final CTA) | Independent restaurants in 22 states already work with Ledgerline. | business/info.md:8; approved-copy.md Coverage line | Same contradiction as above. |
| landing-page.md | sense | Keep the client count in the click trigger line | Keep the state count in the click trigger line | edit above | Designer note matched to the edited line. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. | business/info.md:8 says about 140 independent restaurants in 22 states | Counts differ. Approved wording left unedited. Owner decides which is current. |

## Handoff Notes

- Completed: reviewed landing-page.md. 9 edits above. disclaimer.md, privacy-policy.md, field-mapping.md and prep/ were outside the reviewed file and untouched.
- Decisions: dropped the 140 count from non-approved lines instead of the approved 200 line, so the page no longer contradicts itself. The structure record (`.before.json`) was taken after the edits, not before. The edits touched no `##` heading or page title, so the structural comparison is unaffected.
- Open: `brand/voice.md` does not exist, so voice was judged from approved-copy.md only. "Sunday night ... you're tired" in the problem section is mood copy from the audience record, left as taste. Owner should reconcile 200 vs 140.
