# Signposts missed angles, slot C

Inspected: `issues/chart/report-owner-sweep/slots/signposts-draft.md`; `issues/chart/{report-owner-sweep,satellite-content-lane,dilutor-connection-retry,office-page-choice}/INTAKE.md`.

## 1. Missed angles

M1. When a producer and a checker disagree, where does the fix go? (a, recommended) Fix the earliest point that makes the state impossible or false, and delete the downstream check or exemption it makes redundant. (b) Add an exemption or tolerance at the checker. (c) Add a new check at the boundary between them. Draft 1 covers this only for human-gate misses. Steers #649 (batch lane vs page-assembly), #650 (script quality calls), #832 (count-only H1 gate), #863 (phone fit passes check), #876 (unlandable required fact passes prep), #878 (bare client name flagged as a repeated sentence).

M2. What proof closes a fix? (a, recommended) A deterministic fixture or test, plus a live or rendered run only where the defect cannot exist in a fixture (rendered width, live socket, Cloudflare API). (b) A live consumer rerun for every fix. (c) A code read only. Draft 2 asks this only for already-delivered reports, and every intake is unverified, based on installed consumer copies. Steers the done criterion and cost of nearly every leaf, notably #787, #863, #876-#881, and keeps #881 from becoming a flaky live-host test.

M3. Does a fix have to repair state already written in live consumers, or only work on new walks? (a, recommended) New walks only (draft 1, item 8a), with a named exception only where the operator grants a one-time repair on a named project. (b) Ship repair for existing state as part of each fix. (c) Readers tolerate old and new state indefinitely. Draft 1 bundles 8a without surfacing that these intakes are mostly existing state. Steers #819 (129 stale specs and the business record), #832 (writer pages already holding old H1s), #780/#781 (markerless consumers), #787 (triggers already created), #882 (competition reads already pointing at page keys to be dropped).

## 2. Drop or reword

W1. Reword draft 1. It bundles about nine carried rules into one same-or-change vote, so the operator cannot change one item. State the untested items as carried, and vote only on the items these charts test (1a, 5a, 8a).

W2. Reword draft 3 and remove #880 from what it steers. #877 is an agent rewriting a script-owned log, #879 is missing injected context plus a worker-made helper rewriting evidence, #880 is shared scratch space between forks. One script-only-writer rule gives no pick for #880.

W3. Reword draft 5 and remove #818 from what it steers. #818 is a composition contract case (writer framing plus canonical route data), not an operator choice. For #882 the missing pick is form and timing, not only home: an explicit service list in the business records, read before keyword research, cannot express "the 7 most-searched services," which is only known after research and was decided at the IA checkpoint. Options should include a volume-based cap applied at IA.

W4. Drop draft 6 as a signpost. Chart order is scheduling and changes no pick inside a chart. Keep it as a session note.

## 3. Operator-only needs

For charting itself, only one: O1. The yes or no on #780 and #781 (already needs row N1 in report-owner-sweep), plus a disposable markerless consumer copy if the answer is yes and the fix needs a live adoption test.

The rest arise only if M2 picks live proof:

O2. #787: Cloudflare access that can edit Workers Builds trigger variables and start a build, and the site's build variable values from the environment (the Shopify storefront domain and public token here; a secret build variable on a future site). Purpose: prove the variables are set before the first build on a real trigger.

O3. #882: approval to rerun the held IA checkpoint on the live med-spa project, and acceptance that competition reads already paid for (10 services per office) may be discarded or redone. Purpose: produce the agreed 79-page plan.

O4. #649, #863, #876-#881: access to the named consumer projects (Korvat, vein-center-doctor, the SafiraMD network) and a grant for the spend and time of a rerun (a 10-site build is about 15 minutes). Purpose: reproduce or prove on the original data. No key or login is named in these intakes.

O5. Report-owner-sweep generally: GitHub permission to close the delivered reports it names, with the delivering commit. No other report needs a key, login, or account.
