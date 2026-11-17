# Brief: satellite-prose-pins

## What

Satellite writer tests stop asserting guidance sentences verbatim. The sentence pins in `chrome-label-context.test.ts`, `contact-no-reply.test.ts`, `cross-site-copy-rule.test.ts`, `display-copy-rule-context.test.ts` and `reader-focused-copy.test.ts` are deleted as one batch, including the docs check in `chrome-label-context.test.ts` that forbids "22" in two documents (D N2); assertions on structured fields and behavior stay.

## Why

Three correct guidance rewrites went red on these pins and were patched by hand (closed/sameness-contracts/writer-part-lists/review-B.md:79, closed/sameness-contracts/earned-rank/implementation/report.md:83, closed/home-about-formula/writer-move-duties/implementation/report.md:53; merge-attempts.jsonl:668,670,696). A sentence pin is a proxy for whether the guidance says the right thing, which is the reviewing seat's reading.

## Done-criteria

1. Rewording a guidance sentence those files pinned leaves the satellite writer tests green, while each kept assertion on a structured field or behavior still fails on a deliberate break. Proof: own test run of the five files, with the rewording and the breaks shown in the report and reverted (B F5, D N1).
2. The report lists each deleted assertion with its reason (proxy for wording) or the kept test that catches the same bug. Proof: reviewing seat reads the batch.
