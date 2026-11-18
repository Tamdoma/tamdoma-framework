# Rebuttal: page-selection, slot D

2026-11-15. Disagreements only. `R` = `/home/ivan/Work/infra/tamdoma/framework/.claude`. Everything not listed: no disagreement.

## RB1. Q3, counting script pattern (misattributed)

`check-keyword-duplicates.ts` reads the IA and writes nothing. I named `R/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `rankPagespeed`: it reads raw integration output, applies a thresholds YAML and writes a result file that a later check reruns.

## RB2. "Where slots differ" 4, "hard bands (D)" (wrong)

My bands are not a gate. The middle band goes to the model, which records why. The numbers are named defaults, which is S5 verbatim: "the model decides with the brief's numbers as named defaults in one place with source". B's "no number decides" leaves S5 with nothing to name.

## RB3. Directory handling, missing my reason

A site-type exclusion (C) needs a list of site types or a model call per result. A frequency count needs neither and is reproducible by script.

## RB4. New evidence: I accept the reading, with two limits

Accepted: the DataForSEO organic answers so far cannot carry the rule. My two families fit the AWR description, and P25 shows even the on-topic family misses the browser.

Limits of P25 as written:
- It counts hosts. The rule counts pages. "8 of 8 hosts shared" between mouse and rat can be directories with a different page per query. Recount by URL before reading it as "one page".
- One browser, one day, signed-in state not recorded.

## RB5. Which source the rule should rest on

The rule rests on whichever source passes the browser comparison. Today only the browser does. Order of preference:

- S-a Browser read of the same `check_url` set. Pattern exists: `R/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`, Step 1 "Set Up Browser Session" and Step 2 "Competitive Page Analysis", through `connectors/browser-automation` (`open_tab`, `eval`). The read saves each result list as a raw file, and the same script counts it. A CAPTCHA or block stops that phrase under S3 with no retry and no workaround. Whether automated reads of Google pages are acceptable is the operator's call.
- S-b DataForSEO `serp`, kept only behind a gate: an answer counts when it agrees with a browser read of its own `check_url`. AWR dates the problem to mid-September through October 2026, so it may clear.
- S-c Ahrefs `serpOverview` (`R/skills/_shared/libraries/ahrefs-client/index.ts`). Country level only, untested.

Smallest proof for any source: two phrases already read in the browser, the source's top 8 against the browser's top 8 by URL, same hour. Pass is 6 of 8 shared, since AWR says normal gaps are a few positions. For S-a the proof is a second browser profile, signed out, agreeing with the first.

## RB6. Consequence the merged notes do not draw

The `search-volume` command and the script are unaffected. The step that reads SERPs changes owner if S-a is taken: IA is a fork skill with no browser tool (`R/skills/arch-create-ia/SKILL.md`, frontmatter `tools`), so the browser read cannot run inside it as written.
