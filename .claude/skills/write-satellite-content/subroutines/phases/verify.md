---
name: verify
parent_skill: write-satellite-content
inputs:
  required:
  - key: mode
    type: enum
    values:
    - prep
    - finalize
    - verify
    description: Route selector carried by every handoff.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: providers_path
    type: path
    description: Path to `00-network/providers.json`.
  - key: network_id
    type: string
    description: Satellite network id, for example net-2026-09.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
  - key: gate_handoff_path
    type: path
    description: Path to this verify handoff JSON; the script reads its id as gate_handoff_id.
---

# Verify Phase

## Purpose

Recheck every finalized page of the network's affected sites plus update-cycle findings, judge cross-site copy against the shared rule, write one repair brief per flagged unit, and emit the gate-repairs envelope bound to this handoff's id.

## Procedure

The phase is collect, judge, verdict, rerun — plus a review-due dispatch when the sealed copy review no longer covers the current pages, and an operator decisions step only when the bounded copy cycle halts for answers. The same command runs collect and the acceptance gate; the judgment, verdict and decisions are session work between the runs.

### 1. Collect

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/verify-network.ts <network_id> <gate_handoff_path> [decisions_json_path]
```

The script writes `00-network/copy-evidence.json` — per site, each page's `slug`, `kind`, `body_sha256`, `headings`, `opening_paragraph`, `client_mentions`, `heading_sequence` and `exempt_sentences`, with read-only ledger peers marked `read_only` — plus its top-level `evidence_sha256`. On `VERIFY_COPY_REVIEW_DUE`, go to [Review-due](#5-review-due). When no `00-network/copy-verdict.json` binds that evidence it exits 1 naming `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE` or `VERIFY_COPY_VERDICT_INVALID`; those exits open the judgment step and are not a phase halt. A required text source on a compared peer that is missing or unreadable exits 1 naming `VERIFY_INPUT_FAILURE` with each site and file before the evidence file is written; that exit is a phase halt, not a judgment opening. Any other non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

### 2. Judge

Read `00-network/copy-evidence.json` and `subroutines/shared/cross-site-copy-rule.md`; that file states the rule and its exemptions. The judge applies it with these page-shape rules:

- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed. What the contact form does or does not do is such a drafting constraint.
- A point the facts do not back is left out rather than explained.

The mechanical floor reads every compared site's declared text — page bodies and headings, meta descriptions, chrome, sitemap labels, home display, site-package text, photo alts and link-plan anchors — and emits its verbatim repeats as `cross_site_sentence_repeat`, `cross_site_heading_repeat`, `within_site_heading_repeat`, `meta_description_repeat`, `chrome_copy_repeat` and `home_display_repeat` findings; the judgment is for what the floor missed — repeated framing within a site and across sites and token synonyms of another site's copy, plus repeated heading or framing shapes and headings narrating drafting inputs, missing sources or drafting constraints. A judgment finding is a `cross_site_copy_review`.

### 3. Verdict

One walk entry into content-verify is one copy cycle. The run halts `VERIFY_PHASE_ENTRY` when the workspace state lacks a `content-verify` entry matching this network, and one entry's judgments, rechecks and decisions share the cycle state `00-network/copy-judgment-state.json`, fresh on a new entry. The first judged verdict of a cycle is a full judgment of every collected page; each later judged verdict is a recheck against the recorded findings, keeping or closing each by `reference` and judging only changed pages as new.

Write `00-network/copy-verdict.json`:

```json
{
  "_schema_version": "1.0.0",
  "verdict": "pass",
  "bound_evidence_sha256": "<the evidence file's evidence_sha256>",
  "provenance": "verify-session",
  "findings": [{ "finding": "<what repeats and why>", "reference": 0, "pages": [{ "site_id": "<site>", "slug": "<page>", "passage": "<the colliding text>", "direction": "<structure to use and shapes to avoid for this page>" }] }]
}
```

`verdict` is `pass` with an empty `findings` array or `findings` with every judgment finding. `bound_evidence_sha256` equals the `evidence_sha256` of the evidence file just judged, so a changed or repaired page stales the verdict. Each `pages` entry names one colliding page and its passage verbatim. Each page the finding routes a repair to — every affected-site member, peers excluded — also carries a `direction`: this page's concrete structure to use and the shapes it must avoid, written against the current passages so each routed page gets a distinct target. Members that receive no repair need none. When rerunning a halted verdict with unchanged `findings` and `bound_evidence_sha256`, each finding binds to its own index in the stored verdict snapshot before reference or new-finding routing. Otherwise, in a recheck, `reference` is the integer index of a recorded finding in the stored verdict: a kept finding names its `reference` plus the `pages` subset still colliding, and a recorded finding left out of the recheck is closed. A finding without `reference`, or naming a page outside the referenced subset, is new; it must name at least one changed page, else `COPY_VERDICT_INVALID`. It may also name unchanged pages and read-only peers as collision context; repairs route only to its changed affected pages. Changed is measured on the page's judged evidence entry — the serialized entry without `body_sha256` — against the latest judged pass, and a page absent from the recorded baseline counts as changed.

A finding that routes to no affected page — every named member a peer — is a residual and must carry the judge's disposition:

```json
"disposition": { "choice": "accept", "reason": "<why the overlap is acceptable>", "evidence": "<what the judged entries show>" }
```

The run persists the disposition into the cycle state as a judge decision bound to the finding's pages, emits no repair and no operator disposition for it, and the gate closes when nothing else blocks. `accept` is the only lawful choice: when the overlap is not acceptable the affected copy must live on an affected page, which makes the finding routable instead. A changed judged entry on a bound page voids the recorded accept and the finding must be re-presented and re-disposed.

### 4. Rerun

Run the same command again. The script owns the run's outcome (result, coverage and halt) recorded beside the log; the agent's notes go in the log body. On `VERIFY_COPY_REVIEW_DUE`, go to [Review-due](#5-review-due). A `findings` verdict routes `paragraphs` repairs to each named affected page, naming each colliding passage and site; peers named in a finding only inform the repair text and never get a repair. A missing, stale or invalid verdict exits 1 naming `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE` or `VERIFY_COPY_VERDICT_INVALID` and never writes `repairs.json`; a verdict that leaves a routed page's `direction` absent or empty is invalid and the halt names the page. A required text source on a compared peer that is missing or unreadable exits 1 naming `VERIFY_INPUT_FAILURE` with each site and file before the evidence file is written; that exit is a phase halt, not a judgment opening. Any other non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

A `00-network/copy-judgment-state.json` that cannot be parsed or validated halts `VERIFY_COPY_STATE_INVALID` naming `discard state` as the recovery decision; a `discard_state` decision renames the file to `copy-judgment-state.json.invalid` and the cycle restarts at a full judgment with the count at 0. The same decision against a valid state file is refused.

The cycle is bounded under the shared HALT Protocol round bound in `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`: each run that routes copy repairs charges one round, at most 2, and a verdict that would route a third wave stops the cycle instead of writing repairs — `VERIFY_COPY_BOUND`, no `repairs.json`, the awaiting set recorded for operator decisions. A kept or new finding that routes to no affected page — every named member a peer — is a residual, and residuals no longer open an operator question: the copy judge closes each one in the verdict itself with a `disposition` recording `choice`, `reason` and `evidence`, which the run persists into the cycle state as a judge decision. A residual finding missing its disposition, or carrying a choice other than `accept` or blank reason/evidence, is a malformed verdict — `VERIFY_COPY_VERDICT_INVALID`, no `repairs.json`. A changed judged entry on a page a recorded accept binds voids it exactly like an operator accept: the finding must be re-presented and re-disposed.

### 5. Review-due

When collect or a rerun exits 1 naming `VERIFY_COPY_REVIEW_DUE`, the sealed copy-review record no longer covers the current page bodies and the named pages need a fresh review before any verdict work continues. The halt prints each due page as `<site>/<slug>` plus a `unit_ids: <list>` segment, fires only once no script finding occupies the buckets — repairs and finalization always run first — and writes no `repairs.json`. An absent record never halts: nothing was ever checked, so nothing is accused.

Dispatch `write-review-copy` through the canonical Skill lane. The handoff names phase `content-verify` and carries NO `route` key; per `handoff-drafting.md` the overlay's `inputs.unit_ids` is exactly the printed `unit_ids` list, and `writer_brief_path`/`writer_brief_section` match the `content-review` phase inputs — `/.claude/skills/write-satellite-content/kit/quickref.md`, section `Writing brief`. The review edits each due page's body source, reassembles and refinalizes it, and seals the copy-review record as its lane Exit.

After the review passes, rerun the same gate command. The rerun rechecks the within-site floor along with the rest of the mechanical floor, and floor repairs stay under the shared HALT Protocol round bound already named in [Rerun](#4-rerun) — no separate page-by-page cap applies. A missing or stale verdict sends the walk back to Judge for the current evidence. A failed or unfinished review blocks the phase close even if its seal was written. Close the phase after the rerun produces an empty repairs envelope and the phase-close checks pass.

### 6. Decisions

If the cycle does halt for operator answers — a bound (`VERIFY_COPY_BOUND`), a voided acceptance or an unanswered awaiting entry (`VERIFY_COPY_RESIDUAL`) — answer each awaiting reference by writing a decisions JSON file and rerunning with it as the third argument:

```json
{ "decisions": [{ "reference": "<residual ref>", "choice": "accept|repair_again|stop|discard_state", "reason": "<the operator's words>" }] }
```

`accept` closes the residual and requires a `reason`; the run emits the residual and its reason in the envelope's `operator_dispositions` and routes no repair for it — floor and every other item on the same pages still route, so with nothing else blocking `repairs` is `[]` and the gate closes. The acceptance binds every page the residual names, affected and peer alike, by its judged entry: a changed judged entry on a bound page voids it, leaves the decision unconsumed and returns the finding to judgment, while a body-only change keeps it. `repair_again` sends the residual back through routing once, lawful only while it still routes to an affected page. `stop` ends the cycle halted with no `repairs.json` and no closing rerun. `discard_state` applies only while the state file is invalid, carrying the reference `state` and a `reason`.

A decision naming a reference outside the awaiting set, a second `repair_again` for one residual, a `repair_again` for a residual that routes nowhere, or a `discard_state` against valid state halts `VERIFY_COPY_DECISION_INVALID`. Repeating an already-consumed decision exactly — same reference, choice and reason — is a no-op, so the same file can ride collect and rerun; a different choice or reason for a consumed reference halts `VERIFY_COPY_DECISION_INVALID`.

The decision rerun runs as a fresh `content-verify` dispatch; its clean completion supersedes the halted attempt.
