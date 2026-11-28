# Intake: satellite-content-lane

## Scope

Framework repo, five standalone issues, one per report (CHART.md `## Destination`). In scope: each report's expected behavior on current main. Out of scope: CHART.md `## Off route`.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#876
- GitHub: Tamdoma/tamdoma-framework#877
- GitHub: Tamdoma/tamdoma-framework#878
- GitHub: Tamdoma/tamdoma-framework#879
- GitHub: Tamdoma/tamdoma-framework#880
- Operator: door message 2026-11-25 (switch-on), door t1xr

## Source: Tamdoma/tamdoma-framework#876

# Satellite prep writes editorial-direction required_facts naming places absent from the page allowlists, so 40 of 49 site pages ship without the required sentence and no check catches it

Source: Tamdoma/tamdoma-framework#876
URL: https://github.com/Tamdoma/tamdoma-framework/issues/876

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

On network `safiramd-alpharetta-ga-2026-11` (satellite-network-v2, framework release a1fa171), content-prep wrote `editorial-direction.json` required facts that name places the page briefs' `proper_noun_allowlist` does not carry.

- site-2: the required fact "The desk answers questions for North Fulton and North Atlanta readers on weight management, laser hair removal, spider veins, PRP for hair loss, excess sweating and hormone therapy." is on all 49 site-2 briefs. "North Fulton" and "North Atlanta" are on the allowlist of only 2 of them (`home`, `editorial-policy`). `assemble-page.ts` rejects the names as `unknown_proper_noun`, so 40 of 49 site-2 pages ship without the required sentence.
- site-5: Mountain Park, Cobb County and Chattahoochee Nature Center are in the required fact but on no brief allowlist. Writers cut them and closed pages with a Roswell-only line.
- site-8: Country Club of the South, Gwinnett County and Chattahoochee River, same pattern. Writers closed with a Johns Creek-only line.

`check-editorial-direction.ts` exited 0 at prep. content-verify r1 reported the site-2 gap but routed no repair, because no writer can land the sentence (its agent ran `unknownProperNoun` against the `hormone-therapy` allowlist and confirmed the rejection). The gap is only recoverable by re-running prep, re-writing the site's pages, then finalize, review and verify again.

## Location

write-satellite-content `phases/prep` (editorial direction and `prepare-briefs.ts`/`page-brief.ts`), `check-editorial-direction.ts`, `assemble-page.ts` proper-noun check, satellite-network-v2 content-prep through content-verify.

## Reproduction

1. Run content-prep on a network where the prep agent writes a required fact naming a place that is not the site's target city, a region from config, or a page-title subject.
2. Run content-writing. Writers either drop the sentence or cut the names.
3. content-verify reports the gap (if at all) with no repair route.

Seen on 3 of 10 sites in one network run.

## Expected behavior

A required fact every page must carry is landable on every page of that site, or prep refuses it before briefs and batches are written.

## Urgency

Medium. Sites ship with weaker local signals than the direction asked for, and the only fix is a full prep rerun plus rewriting the site. Workaround: narrow the required fact to allowlisted names by hand and rewrite the site's pages.

## Suspected cause

Agent's view. `check-editorial-direction.ts` never reads `required_facts`: a grep for `required_facts`, `allowlist` and `unknownProperNoun` in it returns nothing. `editorial-direction.ts` only schema-checks `required_facts` as an array of strings. `page-brief.ts:121` copies `direction.required_facts` into every brief, while `page-brief.ts:96` builds `proper_noun_allowlist` from `buildPageProperNounAllowlist(inputs.allowlist, title, sitemapPage, topic publishers, {dilutors, citations, regions})` (`content-weaver-contract.ts:1423`). For a site with no review geography, `prepare-briefs.ts:257` sets the site allowlist to the client name, target city and author only. Nothing adds the required facts' proper nouns, and nothing checks the required facts against the per-page allowlists. So prep can mandate a sentence the assembler rejects on most pages.

Files read: `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts`, `editorial-direction.ts`, `page-brief.ts`, `prepare-briefs.ts` (245-275), `content-weaver-contract.ts` (1423-1450), all installed copies in the consumer from release a1fa171, not the destination source. Evidence files: `seo/satellite-network/safiramd-alpharetta-ga-2026-11/site-2/04-content/editorial-direction.json`, `site-2/04-content/briefs/hormone-therapy.json`, `.spec/workspaces/seo/logs/writing/write-satellite-content/2026-11-24-content-verify-safiramd-alpharetta-ga-2026-11-r1.md` (session notes F3).

Not inspected: the prep subroutine text that tells the agent how to write required facts. Would disprove: a prep-time check elsewhere that compares required facts to allowlists.

Related reports: Tamdoma/tamdoma-framework#559 (closed: allowlist omitted dilutor publishers and region names; regions are now added, but required-fact names still are not), Tamdoma/tamdoma-framework#319 (closed: review allowlist ignored provider facts; same class of allowlist gap). Searched Tamdoma/tamdoma-framework, all states: "required_facts allowlist" (limit 8, none), "unknown_proper_noun" (limit 8), and the filing account's reports since 2026-11-22 (limit 30).

## Source: Tamdoma/tamdoma-framework#877

# content-verify session agent rewrote the script's DONE log to PARTIAL with a residue after routing repairs, so batch-lane repair refuses the round with GATE_LOG_HALTED and the run needs an operator edit

Source: Tamdoma/tamdoma-framework#877
URL: https://github.com/Tamdoma/tamdoma-framework/issues/877

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

Network `safiramd-alpharetta-ga-2026-11`, satellite-network-v2, framework release a1fa171, content-verify round 2 (`content-verify-safiramd-alpharetta-ga-2026-11-r2`).

1. `verify-network.ts` found 2 floor findings and wrote 2 `paragraphs` repairs to `_variant-review/repairs.json`. In round 1 the same situation left the script's log as `result: DONE` / `coverage: complete`.
2. In round 2 the session agent then rewrote the log frontmatter to:
   ```
   result: PARTIAL
   coverage:
     residue:
       - copy judgment (verdict not written: the floor still has 2 findings, so repairs route first and judgment runs on the next clean floor)
   ```
3. The unquoted `: ` inside the residue item makes YAML read it as a mapping, so the completion hook blocked with `LOG_FACTS_UNRESOLVED ... coverage residue must name each obligation as a non-empty list of strings`.
4. After quoting that item (operator-approved, format only), `batch-lane.ts repair ... content-verify write-satellite-batch <gate-handoff>` still refuses with `GATE_LOG_HALTED:<log path>`, because a residue coverage counts as halted for the repair lane.

So a verify round that worked (repairs written, no halt) cannot dispatch its repairs. The only ways forward are hand-editing the gate log's result (which Claude Code's auto-mode classifier refused as undermining oversight) or re-running the gate, which spends a copy-cycle round.

## Location

write-satellite-content route `verify` (`subroutines/phases/verify.md`, `scripts/verify-network.ts`), log-facts parsing in the skill completion hook, `.claude/skills/_shared/scripts/batch-lane.ts` repair (lines 458-467).

## Reproduction

1. Run content-verify where the floor still has findings, so the script writes repairs and no copy verdict.
2. Let the session agent record the unjudged copy step as a residue in the log.
3. Run `batch-lane.ts repair` against that gate handoff.

Seen once (r2). In r1 the same agent left the script's log untouched.

## Expected behavior

A verify run that wrote repairs ends in a state the repair lane accepts, whatever the session agent appends to the log.

## Urgency

Medium. It stops the content lane mid-gate and needs an operator decision. Workaround: the operator sets the log back to the script's `result: DONE` / `coverage: complete`, or re-runs the gate.

## Suspected cause

Agent's view. `verify-network.ts:2912-2918` writes `result: DONE` and `coverage: complete` when it routes repairs. Nothing stops the session agent from rewriting those script-owned frontmatter fields afterwards. `batch-lane.ts:461-467` treats `coverage.kind === 'residue'` the same as a HALT ("Same outcome rule as skill-completion.ts"). The agent judged "copy judgment not run yet" as unfinished work, although `verify.md` line 49 says a missing verdict on a non-clean floor "opens the judgment step and is not a phase halt". Contributing: free-text residue items are parsed as YAML, so a colon in prose breaks log-facts.

Files read: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (log write near 2912), `subroutines/phases/verify.md` (39-102), `.claude/skills/_shared/scripts/batch-lane.ts` (452-467), all installed copies in the consumer from release a1fa171, not the destination source. Evidence: `.spec/workspaces/seo/logs/writing/write-satellite-content/2026-11-24-content-verify-safiramd-alpharetta-ga-2026-11-r2.md` (r1 sibling for comparison).

Not inspected: skill-completion.ts log-facts parser. Would disprove: a documented rule that the verify session must record a pending judgment as residue.

Related reports: Tamdoma/tamdoma-framework#392 (closed: repair lane refused rendered-variants repairs with GATE_LOG_HALTED because the review had to write HALT when emitting repairs; same lane, different producer), Tamdoma/tamdoma-framework#680 (closed: coverage residue handling at phase close). Searched Tamdoma/tamdoma-framework, all states: "GATE_LOG_HALTED" (limit 5), "LOG_FACTS_UNRESOLVED residue" (none), "PARTIAL verify log repairs" (limit 5), and the filing account's reports since 2026-11-22 (limit 30).

## Source: Tamdoma/tamdoma-framework#878

# content-verify flags the client's own business name in a comparison table cell as a cross-site repeated sentence, so repairs must rename the client to clear the floor

Source: Tamdoma/tamdoma-framework#878
URL: https://github.com/Tamdoma/tamdoma-framework/issues/878

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

Network `safiramd-alpharetta-ga-2026-11`, satellite-network-v2, framework release a1fa171. content-verify r2 routed 2 `paragraphs` repairs whose only item is:

```
cross_site_sentence_repeat: "SafiraMD Medical Aesthetics and Wellness Center" also on site-2, site-3, site-4, site-5, site-6
```

on `site-10/rf-or-standard-microneedling` and `site-10/radiofrequency-against-ultrasound`. The "sentence" is the client's full business name alone in a comparison table cell or a bullet lead-in. Round-1 repairs on other sites cleared the same finding only by renaming the client in the cell (site-6 wrote "SafiraMD", site-3 wrote "SafiraMD Medical Aesthetics and Wellness Center (www.safiramdmedspa.com)").

## Location

write-satellite-content content-verify mechanical floor (`scripts/verify-network.ts`), exemption rules in `subroutines/shared/cross-site-copy-rule.md`.

## Reproduction

Any network where two or more sites carry a comparison or ranked table with the client's dossier name alone in a cell. Seen on 6 sites in one run.

## Expected behavior

A bare business name (client or provider) standing alone in a table cell or label is not a repeated sentence.

## Urgency

Low to medium. It costs repair rounds toward the copy-repair bound and pushes writers to vary the client's legal name across sites. Workaround: rename the client in the cell per site.

## Suspected cause

Agent's view. `cross-site-copy-rule.md` "Exempt matches" lists supplied facts, verified quotations, bound passages, headings and method headings, and says "A sentence is never exempt only because it names a topic term or provider." A cell holding only the client name matches none of them, so the floor counts it. #561 fixed the same class for ranked-list rows holding a provider's dossier name and town. This looks like the same pattern on comparison table cells and bullet lead-ins holding only the client name.

Files read: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (11-20), installed copy from release a1fa171, not the destination source. Evidence: `seo/satellite-network/safiramd-alpharetta-ga-2026-11/_variant-review/findings.json`.

Not inspected: the floor's sentence splitter in `verify-network.ts`. Would disprove: the cell text carrying more than the name in the evidence's sentence list.

Related reports: Tamdoma/tamdoma-framework#561 (closed: ranked-list rows holding only a provider's dossier name and town flagged as repeated sentences; this is a recurrence on a different row shape), Tamdoma/tamdoma-framework#428 (closed: list markers and domains flagged as sentences). Searched Tamdoma/tamdoma-framework, all states: "cross_site_sentence_repeat" (limit 6), "sentence repeat table cell" (none), "exempt sentence client" (limit 6), and the filing account's reports since 2026-11-22 (limit 30).

## Source: Tamdoma/tamdoma-framework#879

# write-satellite-batch context never states the anchor_judgments entry fields, so most content batch workers read assemble-page.ts or guess from assembly errors against the do-not-read rule

Source: Tamdoma/tamdoma-framework#879
URL: https://github.com/Tamdoma/tamdoma-framework/issues/879

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

Network `safiramd-alpharetta-ga-2026-11`, satellite-network-v2, framework release a1fa171, content-writing round 1 (38 batches) and repair round 1 (19 batches). Worker reports, quoted from batch hand-backs:

- b2: "I read `assemble-page.ts` and `content-weaver-contract.ts` once, to get the anchor-judgment field names, against the 'read only `work.items` paths' rule."
- b4: "I had to find the evidence schema for `anchor_judgments` by trial runs of `assemble-page.ts`. The required fields are `anchor_text`, `target_url`, `verdict` (YES/NO) and `rationale`."
- b13, b25, b33, r2-b24 and repair b-runs: the same, reading `content-weaver-contract.ts` or `assemble-page.ts`.
- b17, b23: learned the format "from the assembly errors".

Contributing: several workers built their own evidence-generation helper scripts, and b24's helper rewrote 6 evidence files after `ASSEMBLY_OK`, dropping the `generation` stamp. Those 6 units stayed pending and needed a round-2 batch.

## Location

`.claude/skills/write-satellite-batch/SKILL.md` (worker instructions), `.claude/skills/write-satellite-content/kit/quickref.md` (injected kit).

## Reproduction

Dispatch any write-satellite-batch page unit whose body carries a link. Seen on most of 57 batches in one network run.

## Expected behavior

The injected context names every field the evidence draft needs, so a worker can write it without reading scripts or iterating on assembly errors.

## Urgency

Low to medium. Each batch spends extra tool calls and tokens, workers break the read rule, and hand-made helpers raise the risk of post-assembly rewrites. Workaround: none needed per batch, workers recover.

## Suspected cause

Agent's view. `write-satellite-batch/SKILL.md` line 74 spells out `claim_bindings` entry fields in full (`{claim, provider, dossier_ref: {kind, key}, source_url, observed_at}`) but says only "one anchor judgment for every link the final body will carry" for `anchor_judgments`, with no entry shape. `quickref.md` lines 14 and 49 name `anchor_judgments` and `anchor_judgments_body_sha256` without fields. Line 68 says "Do not read any file other than the paths named in `work.items`", so the shape is unreachable within the rules.

Files read: `.claude/skills/write-satellite-batch/SKILL.md` (68-99), `.claude/skills/write-satellite-content/kit/quickref.md` (14, 49), installed copies from release a1fa171, not the destination source. Evidence: `.spec/writing/logs/write-satellite-batch/2026-11-24-content-safiramd-alpharetta-ga-2026-11-r1-b*.md`.

Not inspected: `subroutines/shared/repair-page-procedure.md`, which also mentions `anchor_judgments`. Would disprove: an injected subroutine for page kinds that states the entry fields.

Related reports: Tamdoma/tamdoma-framework#519 (closed: evidence drafts carry invented ids and stock rationales; different defect, same evidence draft), Tamdoma/tamdoma-framework#634 (closed: unstamped batch pages flip to pending after finalize; related to the post-assembly rewrite seen here). Searched Tamdoma/tamdoma-framework, all states: "anchor_judgments" (limit 6), "evidence draft format" (limit 6), "generation stamp evidence" (limit 5), and the filing account's reports since 2026-11-22 (limit 30).

## Source: Tamdoma/tamdoma-framework#880

# Parallel write-satellite-batch forks still share one session scratchpad: workers overwrote each other's helper scripts and the scratchpad was cleared mid-round, deleting the orchestrator's batch tracker

Source: Tamdoma/tamdoma-framework#880
URL: https://github.com/Tamdoma/tamdoma-framework/issues/880

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

Network `safiramd-alpharetta-ga-2026-11`, satellite-network-v2, framework release a1fa171, content-writing round 1: 38 `write-satellite-batch` batches through `meta-batch-slot-6..10`, 5 forks at a time.

- b11 hand-back: "Another batch worker overwrote my first `hash.sh` and `finish.sh` with a site-4 version, and the scratchpad was later cleared. I recreated my helper under a private folder."
- b25 hand-back: "Another agent overwrote my scratch `hash.sh` mid-run, so I moved my helper scripts to a private scratchpad directory."
- The orchestrator's own helper `scratchpad/batch.ts` (used to update the `parallel_execution` block in state.md between dispatches) disappeared mid-round. The next call failed with `Module not found`. Only another fork's folder `b11-s3-mine/` was left.

Contributing, same round: b19 ran a `sed` over every file in `site-5/04-content/bodies/`, touching 3 bodies owned by batch b18, then reverted them by hand. The later manifest sync showed them complete, so no harm was found.

## Location

`write-satellite-batch` via `meta-batch-slot-*` forks (`context: fork`, `background: true`), content-writing and content-verify repair lanes. The scratchpad is the per-session directory Claude Code gives the parent session.

## Reproduction

1. Keep a file in the parent session's scratchpad.
2. Dispatch 5 write-satellite-batch forks at once and keep the queue full.
3. Forks write `hash.sh`-style helpers to the scratchpad root. Watch for overwrites and a cleared scratchpad.

Seen in one 38-batch round. At least 2 workers and the orchestrator were affected.

## Expected behavior

Each fork works in scratch space no other fork can overwrite or clear, and forks never delete the parent's scratch files.

## Urgency

Medium. A worker running another worker's helper can hash or write the wrong site's files. The orchestrator lost its batch tracker mid-round and had to rebuild it. Workaround: the parent keeps its files in a uniquely named subfolder, and workers pick private subfolders on their own.

## Suspected cause

Agent's view. Supported pattern, unknown mechanism: forks share the parent's scratchpad (their files landed there), workers choose generic helper names like `hash.sh`, and nothing in `write-satellite-batch` assigns per-batch scratch space. A grep for "scratchpad" in `.claude/skills/write-satellite-batch/` and the slot skill found no guidance. Which fork cleared the scratchpad, and with which command, was not captured.

Files read: grep only of `.claude/skills/write-satellite-batch/`, `.claude/skills/meta-batch-slot-6/` and `.claude/skills/_shared/common-boilerplate.md` for "scratchpad", installed copies from release a1fa171, not the destination source. Evidence: batch hand-backs in `.spec/writing/logs/write-satellite-batch/2026-11-24-content-safiramd-alpharetta-ga-2026-11-r1-b11.md` and `-r1-b25.md`, `-r1-b19.md`.

Not inspected: the fork transcripts, for the removal command. Would disprove: a per-fork scratch directory the harness already assigns that these workers ignored.

Related reports: Tamdoma/tamdoma-framework#434 (closed: parallel design-satellite-homepage forks share the parent scratchpad and the orchestrator's scratch folder disappeared; this is a recurrence on write-satellite-batch), Tamdoma/tamdoma-framework#51 (closed 2026-09-26: parallel forks of the same skill share one scratchpad and clobber each other's working files), Tamdoma/tamdoma-framework#800 (closed: a batch worker overwrote evidence files owned by other batches; related to the b19 sed). Searched Tamdoma/tamdoma-framework, all states: "scratchpad" (limit 6), "batch worker shared" (limit 6), "sibling batch files" (limit 6), and the filing account's reports since 2026-11-22 (limit 30).

## Source: operator door message 2026-11-25 (switch-on)

"Let's do all of them. Full autopilot mode. Slot b consultant: agy neon high effort, slot c consultant: pi muse wonder full 1.0. Default lifecyle slots. Full autopilot mode. w-framework watcher agent is ready so nudge as you hand off. Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Answering A's offer in the door (t1xr, 2026-11-25): (1) check the seven open reports no leaf owns (#649, #650, #787, #818, #819, #832, #863), close the delivered ones and chart the rest; (2) chart the seven new reports #876 to #882; (3) the operator's yes or no on #780 and #781. A's reading: "all of them" hands all three; option 3 needs the operator's own yes or no, so it is needs row N1, not an A pick. Reports #883 to #911, pulled at 2026-11-25T10:36:12Z after the offer, are not handed; A asked the operator whether to add them.

## Source: operator door message 2026-11-25 (slot C model swap)

"I had to swap this consultancy model to SWE 2.1 Max just so we don't get confused, okay?" then "slot C"

## Agent findings

- #876: the report's "every page must carry" is refuted (prep.md says "stated where relevant"); the defect is a required fact landable on few or no pages. The named places have no source in any input (forks/required-facts-landable.md).
- #877: confirmed on main; the completion hook also blocks on the agent's residue, not only the repair lane (forks/script-outcome-home.md).
- #878: confirmed; the floor is `_shared/libraries/network-text/index.ts`, where table cells are never exempt (forks/bare-name-exempt.md).
- #879: confirmed; hand-copied field lists already drifted (repair-page-procedure.md lists 7 of 8 refusal fields) (forks/evidence-fields-rendered.md).
- #880: Write/Edit isolation already exists (#51 hook, ancestor of release a1fa171); the overwrites went through Bash, driven by the inline hash one-liners (forks/batch-scratch-dir.md).
