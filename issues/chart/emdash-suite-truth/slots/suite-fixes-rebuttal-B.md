# Rebuttal, slot B: suite-fixes

Disagreements only. I read only the merged notes for this.

## Q1

- I drop 1b. C's direct probe (the only diff is Vite's dev module wrapper for `app.css`) is the cause evidence I asked for. No bisect needed.
- "R5 is not a load flake" is too strong. C saw `add-offer-sitemap.test.ts` fail alone and I saw it pass alone (29 s, T1). Both are single runs, so the file is intermittent. The offer leaf's proof must repeat the four files, not run them once. What would change my mind: three consecutive solo failures on HEAD.
- 1a has an unmet condition that the notes list only as a pitfall: the hub mints its token through `dev-bypass`. If the production serve does not offer that route, 1a needs a new token path, which is new mechanism. That check belongs before 1a is recorded as taken, not inside the leaf.

## Q2

- I withdraw the prediction that the fixture branch applies. C's static pass (T1) beats my read (T2).
- The mismatch I read is still real and the notes drop it. The gate dispatches `consent_update` on `window`, the fixture bridge listens on `document`, and the static build passes anyway with `coverage: bridge`. So the gate reports bridge coverage on a page whose bridge cannot receive the event. That is a false pass in the gate, separate from the converted-site red. It should be recorded as a finding or filed as a seed, not lost. What would change my mind: a run showing the `document` listener fires on the gate's `window` dispatch.
- The shared finding says the gate serves `astro dev` on the converted site. The notes then say the cause "inside the browser run" is not found. These two lines should be joined: the first thing to try is the gate on `startProductionEmDash`. If it passes there, Q2 is the same dev-server class as Q1 and one leaf could own both.

## Q6

- "B's no crawl-compare line wrong": my statement was that my solo spine log holds no crawl-compare line, which is true of that log. I accept the door check that the step order runs crawl-compare before run-gates.
- I still hold 6a for #947. `emdash-compare: pass (0.0s)` is a gate reading a report, and the spine has recorded modes (`7258d32d56` subject: "recorded crawl-compare result for spine check 2"). A pass read from a recording does not prove the uid strip on fresh island output. What would change my mind: the spine report showing the conversion stage's crawl-compare ran in `real` mode in that run.
- The split is inconsistent. If that run proves navigation on an island page (#947), it proves headings in the same step (#941's reported mismatch) by the same evidence. Either both are delivered by it, with #941's "full run passes" half carried by the gate leaf, or neither is.
