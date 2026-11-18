# Browser-read process, merged (A, B, C, D), 2026-11-15

Sources: slots/browser-read-{A,B,C,D}.md, measurements slots/browser-read-measurements.md. No rebuttal round yet; operator asked for the comparison directly.

## Agreed
- Haiku never judges; the smart model labels competitors once per client from host, path, title and map pack, before any content read (A,B,C,D). Map-pack sites count as competitors (D).
- One tab, one search at a time, never parallel on Google (A,B,C,D). About 12-25 searches per client (A 12-16, C about 25, D 12).
- Every read saved with its date and reused on reruns and in later phases; no re-search (A,B,C,D).
- First /sorry or CAPTCHA stops all Google reads for the run and goes to the operator; no retry (A,B,C,D). Blocked competitor pages stay blocked (A,B,C,D).
- No source gives a safe Google query rate (A,B,C,D).
- Proof: 3 phrases, process output vs a normal search, pass about 7 of 8 (A,C,D); B and D also want a person at the office.

## Differ
- Google policy: automated queries break Google's rules (spam policies, Machine-generated traffic; Unusual traffic help page). B: do not automate; the operator searches by hand and Haiku copies. D: accepting a small amount is the operator's decision. C: stop rules are the protection.
- Tool: D picks blepsis through the existing connector in a Bash loop: no model in extraction, no retyping, no 1,000-character cut, no hook change; against "ignore blepsis for now", operator decides. C keeps claude-in-chrome with a Haiku extractor, a new agent type the hook allows, and data saved by localStorage plus a file download (or clipboard) so nothing is retyped. B keeps the hook and has the main session or a person collect. A: hook allow or blepsis, operator decision.
- Content reads: D moves them to wireframing (existing `arch-create-wireframe/subroutines/research/page-section-intelligence.md`), competitor pages only. C keeps a filtered content stage in this process. B only if classification needs it.
- Step: C dispatches the read in the main session during info-gathering beside the business-info read; D runs it as its own step before IA, with IA's script reading the files; B passes main-session evidence into IA.
- Estimates (unmeasured): C about 4 min and $0.02 for the whole run; D about 2 min and under $0.01 (blepsis) or about 90 s and $0.01-0.02 (one-line Haiku output).
