# Brief: excerpt-allowlist-names

## What

A satellite page's proper-noun allowlist includes the names its own topic-fact excerpts print. One helper in `content-weaver-contract.ts`, `excerptProperNouns`, takes each excerpt's multi-word runs plus single capitalized tokens, with `®™℠` and edge punctuation stripped, skipping a plain Title-case word that opens a sentence. `buildPageProperNounAllowlist` takes the page's facts (publisher plus excerpt) in place of its `extra` string list, so prep (`page-brief.ts`), assembly (`assemble-page.ts`), verify (`verify-network.ts`) and the home display (`home-display.ts`) build one allowlist the same way. The duplicate publisher spread in `assemble-page.ts` goes.

## Why

#922: site-7's "which lip filler brands" page had one fact, "There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®.", and assembly rejected "Juvederm, Restylane" as unknown proper nouns, so the page could not answer its own question. Excerpts are verified verbatim against captures, yet the allowlist never read them.

## Done-criteria

1. With the #922 excerpt as a page's fact, body prose "Juvederm, Restylane and Perlane", "Juvederm®, Restylane®", "Restylane, Juvederm" and "Both Juvederm and Restylane" pass `unknownProperNoun`; "Invented Health Group" fails. Proof: own test in `content-weaver-contract.test.ts`, red before the change.
2. The skip rule holds exactly: "A fixture fact excerpt." adds no entry; "The American Academy of Dermatology" yields "American Academy" and not "The", and "American Clinic" still fails (A,C); a marked or internal-capital token opening a sentence ("Juvederm® is", "Nd:YAG is") is kept. Stated limits, each a case with that expected result: "Juvederm Institute" passes (an excerpt token plus one invented word); with an excerpt opening "Juvederm is a filler", "Both Juvederm" still fails. Proof: own tests in `content-weaver-contract.test.ts`.
3. Prep, assembly and verify accept a page whose body repeats its excerpt's brands and still reject an unsourced two-word name, from one allowlist. Proof: own cases in `assemble-page.test.ts` and `verify-network.test.ts`; `prepare-briefs-live-plan.test.ts` asserts the prepared `proper_noun_allowlist` equals the builder's output over the brief's facts.
4. Recorded briefs stay byte-identical: `client-voice-spine.test.ts` and the `page-brief-baseline` byte test in `prepare-briefs.test.ts` pass unedited. Fixture-network briefs whose excerpts gain entries match what prep now writes, and every test reading them passes; a weave recording bound to them is re-recorded with `record-fixture-weave.ts --units`, never hand-patched (A,B).
