# Brief: landing-census

## What
One landing census reader returns, from a landing copy deliverable folder, the base page, the legal pages and the section sequence with its ordered sections. A missing base page, section sequence, disclaimer or privacy policy fails by name. Variant pages are not part of the census (A).

## Why
Copy verify (#260) and composition maps (#273) both need the landing page set and section order, which today exist only as files no reader understands. One reader keeps them from drifting.

## Done-criteria
1. On the recorded happy landing deliverables it returns the base page, the legal pages and the ordered sections.
2. A missing base page, section sequence, disclaimer or privacy policy each fails naming the missing file (A,B).
