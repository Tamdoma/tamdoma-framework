# Rebuttal: business-facts, slot C

1. **R2 identity guard: my attributed position is stale, and A's replacement is too weak.** P16 (Sanborn's listing has no address) kills address equality, and I withdraw it. But phone cannot discriminate offices either: the Buffalo and Sanborn records both carry phone 716-800-2847 (`locations/buffalo-ny/info.md` and `locations/sanborn-ny/info.md`, `## Facts`), and P15 returned the Buffalo office twice for bare brand keywords. The discriminating field in P16 is the website URL, matching each record's old location page. Guard I support: website URL must match the record; phone only corroborates the brand; a field absent from the listing is not a mismatch.

2. **2b's cost is stated too broadly.** Create-only is the procedure of one skill (`admin-add-business-records/SKILL.md`, Steps 1-2), not the write gate. `hooks/validation/business-write-gate.ts` (`DecideBusinessWriteResult`, operation `'Write' | 'Edit'`) allows edits during `info-gathering`, which is where 1a already runs. So for a new client the operator's first fill into existing record files is gate-legal (my P5). The "no skill may make" cost stands only for projects already past info-gathering, as Buffalo is. The merged cost line should say that, because the choice between 2a and 2b then differs for new projects versus retrofits.

3. **Missing option on page-plan join keys.** The merged open question records only D's shape, a plan entry naming its office folder. My P6 proposed the `check-purchase-facts.ts` invocation shape instead: the lock check takes the page plan and one record file as arguments, and IA supplies the pairing per landing page. That leaves the taken page-plan field set closed. Reopening it to add an office-folder field needs its own reason.

4. **2a stores `cid` with no consumer.** My Q-D asked this and my pick omits it. Nothing in the taken forks reads `cid`, and the integration's raw answer files retain it anyway (`integrations/dataforseo/README.md`, Paid commands). Store it in the record only when a reader is named.

5. **Misattribution in the rejected list.** "Browser extensions or page source (C,D: not scriptable, broke before)": I never claimed they broke before. Pre-note-1, I kept a browser extension as an operator aid and rejected only scripted extraction as framework code. After note 1 the aid is unnecessary, but the rejected line is not my evidence.

No disagreement with the rest.
