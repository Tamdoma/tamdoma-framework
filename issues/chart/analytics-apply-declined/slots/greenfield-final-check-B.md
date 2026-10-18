# Slot B: final-shape disagreements

## F1. Narrow the accepted cost's claim that apply catches a mistyped ID

`arch-create-analytics-config/subroutines/api/resolve-target.md:103–121` resolves the supplied public ID under authorized accounts and halts when no container is found. It does not compare the resolved container with an independent client identity. A wrong ID that identifies another accessible container can resolve successfully. Also, malformed/denylisted IDs remain rejected by `dev-build-astro/scripts/analytics-id-rules.js:1–3` and `scripts/verify-analytics-id.js:90–98`, so “any well-formed ID passes the build” overstates the whole build's contract.

Change the accepted cost to: “Build checks validate ID syntax and snippet execution, not container existence, publication or client ownership. A syntactically valid, non-denylisted wrong ID can pass. Apply rejects an unresolved/inaccessible target, but a different accessible container can resolve. Decline performs no remote target check.” This corrects the stated limit without adding a new check or restoring intake publication.

## F2. Make later publication explicit for the normal declined import

`arch-create-analytics-config/kit/templates/implementation-guide.md.j2:71–79` gives the general import steps but ends at reviewing and confirming the import. Publication appears at `:86` inside instructions tied to `offer_slug` and offer-specific exports. `subroutines/apply/declined-import.md:154–164` records manual import generation and no API calls, without adding a normal-client publish step. The proposed statement that “the client publishes after importing the decline file” therefore lacks an unambiguous general instruction.

Add a general numbered step after import confirmation: publish the imported workspace changes in the intended container, checking that its public ID matches the site's saved GTM ID. Keep offer-specific evidence instructions separate. This makes the deferred publication owner/action concrete when intake leaves the container unpublished.

Evidence: primary repository code/instructions, inspected 2026-10-17. Paths are relative to `.claude/skills/`; unqualified paths in F1 belong to dev-build-astro and in F2 to arch-create-analytics-config. The supplied live proof supersedes my earlier requirement to publish before build. Neither disagreement requires restoring that step.
