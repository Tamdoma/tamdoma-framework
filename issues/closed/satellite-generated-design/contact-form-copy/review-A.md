# Review A: contact-form-copy

- Base: `8d9d17959ff175d738886fcc161265f53d9d2cd7` (`AKROGON_BASE`, branch was at `origin/main`)
- Reviewed head: `142f61e9e`
- Diff scope: 4 files — `page-kind-contact.md`, `page-kind-anatomies.example.json`, `content-weaver-contract.test.ts`, `contact-no-reply.test.ts` (new).

## Verified against plan and criterion

- D1 ✔ `required_sections` is `the invitation` only; the `the no-reply note` instruction item and the "names no email, phone, or address and promises no reply" validation line are gone; `the service area note` renumbered 4→3. The "No invented phone, street address, email, or map location" line is byte-identical (the kept rule the criterion names). No other wording changed.
- D2 ✔ fixture contact `required_sections` is `["invitation"]`, `optional_sections`/`thank_you` untouched; still passes the shared `page-kind-anatomies.schema.json` validation pair (`minItems: 1`) — 62/62 in the same file.
- D3 ✔ assertion flipped to `["invitation"]` with a comment citing the real reason (form contradicts the note); the added subroutine text test covers instruction absence and rule presence.
- D4 ✔ `prepare-briefs.ts` untouched; verified no part/section field is emitted (`briefJson` writes schema fields + `contact_pair` only; schema is `additionalProperties: false`).
- D5/D6 ✔ no recordings re-captured; SKILL.md, `write-satellite-batch` frontmatter, `write-review-copy` lane, quickref, runbook need no change — each verified by grep, none names the no-reply part.
- Exclusions held: no form markup, no renderer change, no about/contact outline work, nothing under `issues/` on the branch.

## Evidence

- `check contact-anatomy: 0` (`check-contact-anatomy-1793032616164-2364892.log`) — red at `ef7a673e0`, green at `142f61e9e`.
- `check contact-no-reply: 0` (`check-contact-no-reply-1793032618487-2364998.log`) — real fixture-network prep + injected `## Subroutine: targeted/page-kind-contact`, `no.?reply`/`reach.?note` absent, `No invented…` line present.
- `check satellite-content: 0` (`check-satellite-content-1793032630838-2365708.log`) — 391 pass / 0 fail.
- `akrogon verify` green on `142f61e9e` (`check-cheap-1793032649130-2366967.log`).
- `Test-Change:` trailers present on every changed test-path file (`src/test-files.ts` rule), including the fixture JSON.
- No AREA.md in the diff. No lesson claims. No `Missing:` env lines; no grants used.

## Findings

None.

## Nits

- Nit 1: the existing test name `contact and thank_you anatomies carry no form or receipt sections` keeps "no form … sections" wording while the design makes a form real again. Asserted content (no *section named* `form`) is still correct; only the label reads stale. Deferred: names aren't behavior; a rename would churn the test file for no gain.

## Verdict

ready — criterion proven at the real boundary, diff minimal, no defects found.
