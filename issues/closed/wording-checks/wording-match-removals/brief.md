# Brief: wording-match-removals

## What

Four wording checks go: the body-block hook's shape list and title-word skip (a heading is blank only when nothing sits before the next heading of the same or higher level), the 12-word benchmark proximity reject in the citation check and its script copy, the "conflict" word test in the variant-count proof, and the "lead angle should score 80+" gate (the score stays evidence).

## Why

None has a source (audit-C C4, C5, C7, C10). The hook misses sections starting with `**` or a number; proximity is not evidence a range is unsourced; the proof's next line already checks the requirement id.

## Done-criteria

1. A section whose only content is an image, HTML, a subsection, or a line starting with `**` or a number writes with no body-block complaint; a heading with nothing before the next same-or-higher heading is still reported. Proof: own test, fail-first.
2. A cited percentage range beside a benchmark word passes the citation check; an unbound claim and a literal folklore string still fail. The checker records its sourcing call with reason and evidence weighed in the validation report it writes. Proof: own test in the fixture script, with the fixture that expected the proximity reject updated (`kit/fixtures/validation/source-citation-check/06-unsupported-target-range/expected.json`, D M2); Proof: the record takes function checks only (present, keys valid, reason not blank); the reviewing seat reads the recorded choice on a run the leaf makes anyway or an existing recording, and where neither exists the report states the choice is unproven. No paid call. (B F12)
3. The committed variant-count recordings pass without the word "conflict" and still fail when the requirement id is missing. Proof: existing proof script on its recordings, one deliberate break.
4. No angle text or checklist blocks below a score; the campaign model picks with the score as evidence. Proof: reviewing seat reads the text.
