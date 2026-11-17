# Brief: authoring-quotas

## What

Skill authoring and audit text stop demanding counts: the 7+ and 3+ validation checklist items, `INSUFFICIENT_VERIFICATION` under 3 items, and the 40-80 word description range are removed. Where checks are authored, the text says: whoever proposes a script check names its one-right-answer source, otherwise the model decides and records it.

## Why

No source names 7, 3 or 40-80 (audit-C C3, #674). These quotas are how new sourceless checks get written.

## Done-criteria

1. A skill spec with one verification item and a 20-word description passes authoring validation, and `INSUFFICIENT_VERIFICATION` no longer exists. Proof: own test or the existing validation path named in the report.
2. The authoring text in meta-create-skill and meta-update-skill-subroutines tells the author to name a one-right-answer source for each script check or leave the call to the model. Proof: reviewing seat reads the text. No wording test (scope-and-remedy 1a).
