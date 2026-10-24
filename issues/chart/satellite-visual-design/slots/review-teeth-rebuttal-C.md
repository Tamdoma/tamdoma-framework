# Rebuttal C: review-teeth

Disagreements only. Main 042d4644d, 2026-10-21.

## Misattributed

- Bounded repair rounds are listed as (B,C). Mine was an unasked question, not a position. My answer now: one judgment-repair round per site per review cycle, then the operator decides, so a varying verdict cannot loop rebuild and recapture.

## Disagreement with A: pool-time distinctness does not replace per-network judgment

A's 1a rests on distinctness being a property of the fixed pool, proven once at pool build. Two problems.

- Distinctness is a property of a rendered pair, and the rendering is not fixed by the pool. Under the taken design-profiles fork, the persona seed still picks each site's colours (Taken Q4 4a), and content length, photos, hero and column modules all vary per site. Two profiles that differ on pool fixtures can converge on real pages: a hero-treatment difference disappears on a site whose hero has no photo, and two seeds can land close palettes on different profiles. Pool checks cannot see any of that because the content does not exist yet.
- A's mechanical invariants repeat today's failure one level up. #344's sites already differed on assignment axes and still looked alike; "every pair differs on at least two axes" is the same kind of guarantee. One of A's example invariants is also unpriced: no two profiles sharing a heading family, across a taken pool of at least 16 profiles, means at least 16 heading families at two weights each inside every frozen closure. That contradicts the small-pool intent of the taken font answer and multiplies the font bytes and licensing the design fork just bounded.

Pool-time pairwise checks are worth having as the first layer (they cut the judgment load, and the design leaf should carry them). They are not a substitute. Under 1a, when a converging pair slips through, the next detector is the operator at the human gate, which is the #344 outcome with better inputs.

A's own evidence cuts toward 1b's shape: WebDevJudge (cited by A, not fetched by me) has pairwise judging beating single grading. 1b is pairwise with named captures; that is the strongest form of model judgment on the table, and it is checked by a deterministic repair and recapture, not trusted as a grade.

## Disagreement with B: no standalone per-site quality verdict

A per-site "unfinished" verdict with no similar peer has no repair unless it names a concrete defect, and concrete single-site defects already have routes: P1 measured fails, impeccable hard-fails, and the `module_defect` and `page_content` findings that halt or block in `verify-rendered-review.ts:199-293` (merged evidence). A verdict beyond those is taste with no named change attached: if the recorded profile applied correctly, "unfinished" does not say what to rebuild. Single-site plainness stays with pool acceptance, where the fix (improve or drop the profile) actually lives.

## Where slots differ: my answers

- 1a versus 1b: stay 1b, and adopt A's pool-time pairwise checks into the design leaf as a first layer, not as a replacement for per-network judgment.
- Per-site quality verdict: no; single-site finish fails only on concrete named defects through existing P1 and finding kinds.
