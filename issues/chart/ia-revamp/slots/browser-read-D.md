# Browser-read process: slot D

2026-11-15. No paid call, no browser call, no `.env` opened. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`.

## 1. Process

- 1.1 Split the work. Page selection needs only the 12 result lists. The 60-page content read belongs to wireframing and reuses the saved lists.
- 1.2 Stages for page selection:
  1. Script builds the 12 phrases and URLs from the records. The keyword formulas are fixed (`R/skills/arch-create-ia/kit/process-local.md`, PLB-5). This withdraws my earlier claim that phrases do not exist before IA.
  2. Extractor reads each result page and saves the raw list. Haiku or no model at all (see 1.4).
  3. Classifier (smart model) labels each host once per client: competitor or not. That is one call over about 50 hosts.
  4. Script counts shared competitor pages per pair (S5).
  5. Smart model decides the middle band and records why.
- 1.3 Competitor filter sits at stage 3, before counting and before any content read. Map-pack sites are competitors by evidence. The label file is saved, so wireframing visits only competitor pages, about 40 of the measured 60.
- 1.4 Removing the retyping. Cheapest inside framework patterns: `blepsis eval <target> <expr>` "prints the result" (`R/skills/_shared/subroutines/connectors/browser-automation.md`, Canonical Operations). A Bash redirect puts it in a file. Nothing is retyped, nothing is cut at 1,000 characters, and the 12 reads become one Bash loop.
- 1.5 If claude-in-chrome stays: return one line per result (rank, host and path) and nothing else. The count uses nothing else. Estimate: output falls from about 29,000 tokens to about 3,000.
- 1.6 Estimates per client, page selection only, from the table:
  - With 1.4: about 2 minutes paced, under $0.01 for extraction, plus one classifier call.
  - With 1.5: about 90 seconds, about $0.01-0.02, plus the classifier call.
  - Measured today: 156-198 s and $0.04.

## 2. Keeping the IP in good standing

- 2.1 Fact first: Google's help page lists "search scrapers" and "automated services" as automated traffic that triggers its block (T2, https://support.google.com/websearch/answer/86640, fetched as a search summary 2026-11-15). Any design here is a small amount of that, and accepting it is the operator's decision.
- 2.2 No source gives a safe number. The only evidence is the door's: about 40 located searches in one day with no block.
- 2.3 Budget: 12 searches per client run, one tab, one at a time, never in parallel on Google. Pace is a named default with no source.
- 2.4 Reuse: every list is saved with its date. Reruns, targeted changes and wireframing read the file, not Google.
- 2.5 Stop rule: the first `/sorry` or CAPTCHA page stops all Google reads for that run. No retry that day. The phrases stop under S3.
- 2.6 Competitor sites: one read per page, at most a few pages per host, blocked stays blocked.
- 2.7 Order: all result lists, then the classifier, then competitor pages only.

## 3. Framework fit

- 3.1 My pick is blepsis through the existing connector, in a subagent, with no hook change. `R/hooks/pretool/pretool-personal-browser.ts` already demands it, it removes the retyping, and it keeps agents out of the operator's signed-in browser. This goes against "ignore blepsis for now", which was said during the test. The operator decides.
- 3.2 If claude-in-chrome is kept, the read must run in the main session, where the hook passes. A Haiku subagent on claude-in-chrome needs the hook weakened, which I would not do.
- 3.3 Skill and step: the read runs before IA as its own step, and IA's script reads the files. IA is a fork skill with no browser tool. Pattern for a skill driving the connector: `R/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`, Step 1 and Step 2.
- 3.4 Counting script pattern: `R/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `rankPagespeed`.

## 4. Smallest proof before handoff

- 4.1 Read the same 12 URLs once with blepsis and compare with the saved `run1.json` and `run2.json`. Pass is the measured bar: about 7.9 of 8 shared. This also shows whether a fresh profile draws a block.
- 4.2 One person searches 3 of the phrases by hand from the office and compares the top 8. This is the only check against a real local searcher.
