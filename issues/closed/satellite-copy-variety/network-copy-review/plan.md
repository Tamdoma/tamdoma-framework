# Plan: network-copy-review

## Decisions

- D1. Verify stays one script invocation; the judgment step is a step of the
  phase session, not a new runner. `verify-network.ts` collects and writes
  `00-network/copy-evidence.json`, reads `00-network/copy-verdict.json`, and
  exits 1 naming `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE` or
  `VERIFY_COPY_VERDICT_INVALID` so the session judges and reruns (halts leave
  no `repairs.json`, same as today). Every run accepts only behind a
  bound-fresh verdict; missing/stale verdict blocks acceptance even when no
  copy finding exists. Answers the open question: the verify phase already
  runs as a `write-satellite-content` skill session (blueprint `content-verify`,
  `subroutines/phases/verify.md`), so no new session machinery is built.
- D2. The one-copy-repair-per-page count lives in the network ledger:
  optional `site_ledger.copy_repairs` entries `{slug, finding, body_sha256}`
  written through `updateNetworkLedger` at emit time. A page named again by a
  copy finding while its body hash differs from the record halts
  `VERIFY_COPY_REPAIR_LIMIT` naming page and finding; a same-body re-emit
  (repair not yet landed) is not blocked. Answers the open question on
  persistence: ledger rows survive reruns and update cycles; a page
  `04-content` file would not prove the repair actually landed.
- D3. Verdict shape `00-network/copy-verdict.json`: `{_schema_version:"1.0.0",
  verdict:"pass"|"findings", bound_evidence_sha256, provenance, findings:[]}`.
  `bound_evidence_sha256` equals the `evidence_sha256` field collect writes
  (sha256 of the canonical sites array), so any changed or repaired page
  stales the verdict. `findings[]` entries carry `{finding, pages:
  [{site_id, slug, passage}]}`.
- D4. Evidence file `00-network/copy-evidence.json`: `{_schema_version,
  evidence_sha256, sites:[{site_id, read_only, pages:[{slug, kind, headings,
  opening_paragraph, client_mentions, heading_sequence,
  exempt_sentences}]}]}` covering affected sites plus read-only ledger peers.
  Headings = markdown `#{2,6}` lines; `heading_sequence` = their levels;
  `opening_paragraph` = first prose paragraph; `client_mentions` = sentences
  naming the dossier client name or domain; `exempt_sentences` = the
  normalized sentences the floor skipped for that page.
- D5. The floor widens from About+disclaimers to every manifest page kind.
  Sentence extraction drops markdown heading lines; a sentence repeated
  verbatim across two or more distinct sites emits
  `cross_site_sentence_repeat` on the affected copies only. Exemptions, all
  verbatim normalized matches against the page's own evidence/config:
  `supplied_facts` (kept), `quotations` evidence entries (verified
  quotations), `topic_bindings[].passage` and `claim_bindings[].claim`
  (required factual passages), marked `disclaimer_sentences` (kept),
  markdown headings and section-root display titles (conventional interface
  labels). A sentence is compared as authored unless it matches an exemption
  on the site carrying it; matching a topic term or provider name is never an
  exemption.
- D6. `quotations` joins `page-evidence.schema.json` and assemble-page's
  `EvidenceDraft` as an optional `string[]` (the schema is
  `additionalProperties:false`, so the field must be added or marked drafts
  fail assembly). Writers mark verified quotations like disclaimer sentences.
- D7. Verdict findings route `paragraphs` repairs under code
  `cross_site_copy_review` to every named page that is an affected-site
  manifest page, naming each colliding passage and site; findings naming only
  read-only peers produce no repair; a finding naming a page absent from the
  collected evidence halts `VERIFY_COPY_VERDICT_INVALID`. A peer naming in a
  mixed group never receives a repair and nothing under a peer dir is
  written.
- D8. One rule module `.claude/skills/write-satellite-content/subroutines/
  shared/cross-site-copy-rule.md` is the single source of the rule and the
  exemption definition (same pattern as `disclaimer-instruction.md`). The
  writer guidance line lives in `kit/quickref.md` "Writing brief" and states
  the rule verbatim; `subroutines/phases/verify.md` states the rule and the
  exemptions for the judgment step; `repair-paragraphs.md` resolves the two
  copy codes and points to the rule. `test/cross-site-copy-rule.test.ts`
  derives the statement from the rule file and asserts both surfaces carry it
  (agreement test).
- D9. Test plumbing in `verify-network.test.ts`: raw `runVerify` becomes
  `runVerifyOnce`; `runVerify` gains a two-pass wrapper that reruns with a
  hand-written `pass` verdict when the first run exits on
  `VERIFY_COPY_VERDICT_MISSING`, keeping existing cases one-line and making
  the wrapper itself exercise the missing-verdict exit. The obsolete
  "unmarked matching sentence on a non-About page does not flag" case is
  updated to expect the new flag — its old expectation contradicts the locked
  all-kinds scope.

## Notes

- No brief/design conflict found; the locked design refines the brief (floor
  blocks repeated authored prose, the three exemptions are identified from
  evidence or role, whole-page shingles in `audit-core.ts` unchanged).
- `emit` is unchanged: `cross_site_copy_review` joins `ITEM_KIND` as
  `paragraphs`, and `gate-repairs` needs no route change (`content-verify`
  already accepts `paragraphs`).
- Preserved open limitation: whether a live verify session catches a real
  repeated framing or token synonym stays unproven until the operator's live
  run (standing design recorded-output rule; proof here is hand-written
  verdicts through real routing).
- Held disagreement carried: B wanted the verdict as a declared spine stage;
  this plan keeps it leaf-local per the design's chain ruling.

## Checked conditions traced per criterion

- C4/C6 staleness: the verdict binds the whole collected surface, so a
  repaired or changed page cannot be re-accepted under the old verdict
  (stale arm of the C6 test rewrites a page after a pass verdict).
- C5 retry/no-double-count: the copy record is bound to the body hash at emit
  so the gate's natural rerun before the repair lands re-emits instead of
  falsely blocking, and a repaired body that still repeats does block; both
  arms in the C5 test.
- Read-only peers: peers feed collection and verdict collisions only; the
  C4 test asserts no `briefs` tree appears under the peer dir (mirrors the
  existing peer test's manifest-unchanged assert).
- Between collect and emit nothing else may accept: emit still derives
  verdict from bucketed findings only after the verdict gate passes, so a
  halt verdict path cannot write an envelope.

## Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (`aboutSentences`, `markedDisclaimers`, `RepeatSource`, `repeatFindings`,
  `repairBrief`, `main`, `ITEM_KIND`)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  (fixture builders, `writeEvidence`, `writeWeaveManifest`, `runVerify`)
- `.claude/skills/write-satellite-content/test/run-in-process.ts`
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
- `.claude/skills/write-satellite-content/subroutines/shared/disclaimer-instruction.md`
  and `chrome-copy-instruction.md` (shared-instruction pattern)
- `.claude/skills/write-satellite-content/kit/quickref.md` (`Writing brief`)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`ROUTE_KINDS`, halt→no envelope)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
  (`site_ledger` shape) and `scripts/satellite-ledger.ts`
  (`SiteLedger`, `updateNetworkLedger`)
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
  (`disclaimer_sentences`, `additionalProperties:false`) and
  `scripts/assemble-page.ts` (`EvidenceDraft`)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
  (`content-verify` gate, `repairs_with`)
- `.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts`
  (agreement-test pattern)

## Interfaces

- `<network_root>/00-network/copy-evidence.json` — written by collect every run.
- `<network_root>/00-network/copy-verdict.json` — written by the verify
  session (hand-written in tests), shape per D3.
- `site_ledger.copy_repairs: [{slug, finding, body_sha256}]` — optional
  array added to `ledger.schema.json` `site_ledger` and to `SiteLedger`.
- `page-evidence.schema.json`: optional `quotations: string[]` beside
  `disclaimer_sentences`; `EvidenceDraft.quotations?: string[]`.
- Item codes: `cross_site_sentence_repeat` (floor, existing) and
  `cross_site_copy_review` (verdict findings), both `paragraphs`.
- Halt codes: `VERIFY_COPY_VERDICT_MISSING`, `VERIFY_COPY_VERDICT_STALE`,
  `VERIFY_COPY_VERDICT_INVALID`, `VERIFY_COPY_REPAIR_LIMIT` (all exit 1, no
  envelope, stderr names the detail).

## Waves

Wave 1 (2 units, disjoint paths, no shared test resource, no dependency):

- U1 — implementation: `scripts/verify-network.ts`,
  `scripts/assemble-page.ts`, `data/page-evidence.schema.json`,
  `workspaces/seo/satellite-network/schemas/ledger.schema.json`,
  `workspaces/seo/satellite-network/scripts/satellite-ledger.ts`,
  `test/verify-network.test.ts`, `test/cross-site-copy-rule.test.ts` (new).
- U2 — instructions: `subroutines/shared/cross-site-copy-rule.md` (new),
  `kit/quickref.md`, `subroutines/phases/verify.md`,
  `subroutines/targeted/repair-paragraphs.md`, `SKILL.md` (subroutine table row).

Docs: agent docs touched = `kit/quickref.md`, `subroutines/phases/verify.md`,
`subroutines/targeted/repair-paragraphs.md`, `subroutines/shared/
cross-site-copy-rule.md` (new), `SKILL.md`. Human docs: none (runbook does
not describe the verify loop internals).

## Criteria → observation

Each proof command runs through `akrogon run-check --name <label> -- <cmd>`.

### C1. Repeated authored sentence on two sites' non-About pages → `paragraphs` repair naming both passages

- Boundary: `verify-network.ts main` over the tmp repo fixture.
- Before: today an unmarked repeated sentence on two `article` pages emits
  nothing (collection is About+disclaimers only).
- After: two `paragraphs` repairs, each item
  `cross_site_sentence_repeat` naming the sentence and the other site.
- Failure caught: non-About copy collisions invisible to the network gate.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "non-About authored repeat"`.
- Size: seconds. Rerun trigger: changes to sentence collection or
  `repeatFindings`.

### C2. Exemptions and the topic-term negative

- Before: `copy-evidence.json` does not exist, so the test's evidence-file
  read fails (red for missing collection machinery).
- After: fixture A — a repeated sentence recorded verbatim in
  `quotations` and one in `topic_bindings[].passage` yields no repair;
  fixture B — a repeated sentence containing only the provider name and a
  topic term yields the two `paragraphs` repairs.
- Failure caught: floor false-fails required repeats, or exempts authored
  sentences merely for naming the provider.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy exemptions"`.
- Size: seconds. Rerun trigger: exemption-set changes in collection or the
  evidence schema.

### C3. Evidence file content

- Before: `00-network/copy-evidence.json` absent (red).
- After: per site, each page entry lists `headings`,
  `opening_paragraph`, `client_mentions`, `heading_sequence`, `kind`; peers
  appear `read_only`.
- Failure caught: judgment step has no collected surface, or drops a
  required field.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy evidence file"`.
- Size: seconds. Rerun trigger: evidence shape changes.

### C4. Verdict routing

- Before: `copy-verdict.json` findings are never read (red: no repairs
  emitted from a hand-written findings verdict).
- After: a verdict naming affected pages routes `paragraphs` repairs to
  those pages naming both passages; a finding mixing an affected page with a
  read-only peer page repairs only the affected page and writes nothing
  under the peer; a peer-only finding emits no repair; a finding naming a
  page absent from the evidence halts `VERIFY_COPY_VERDICT_INVALID`.
- Failure caught: session findings stranded (not routed) or routed to a
  read-only peer.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy verdict routing"`.
- Size: seconds. Rerun trigger: verdict parsing or routing changes.

### C5. One copy repair per page then operator block

- Before: `copy_repairs` does not exist (red: no halt on second naming).
- After: a ledger `copy_repairs` row bound to a different body hash plus the
  repeat still present halts `VERIFY_COPY_REPAIR_LIMIT` naming the page and
  finding with no `repairs.json`; the same row bound to the current body
  (repair not yet landed) re-emits the repair.
- Failure caught: infinite repair loops on a page that cannot be fixed by
  copy rewrite, or the gate's own rerun falsely counted as a second repair.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy repair limit"`.
- Size: seconds. Rerun trigger: ledger `copy_repairs` shape or emit-order
  changes.

### C6. Verdict gate on acceptance

- Before: verify accepts with no verdict file at all (red).
- After: no file → exit 1 `VERIFY_COPY_VERDICT_MISSING`; a verdict bound to
  a different evidence hash → exit 1 `VERIFY_COPY_VERDICT_STALE`; a
  hand-written pass verdict bound to the current evidence → accepts with
  `repairs: []`; after a page is rewritten the same verdict stales again.
- Failure caught: acceptance without judgment, or a verdict reused after a
  repair changed the compared bodies.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy verdict gate"`.
- Size: seconds. Rerun trigger: verdict binding or emit order changes.

### C7. One rule read by writer and verify instructions

- Before: `cross-site-copy-rule.md` does not exist and neither doc carries
  the statement (red).
- After: the rule statement and exemption list derived from the rule file
  appear verbatim in `quickref.md` and `phases/verify.md`, and
  `repair-paragraphs.md` names the two copy codes and the rule path.
- Failure caught: writer and verifier drifting onto different rules.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`.
- Size: seconds. Rerun trigger: any of the four instruction files changes.

## Red runs at planning

- `check copy-agreement-red: 1` — `cross-site-copy-rule.test.ts`, 4 fail /
  0 pass: rule file missing, quickref carries no rule line, verify.md
  carries no rule/exemptions, repair-paragraphs names no copy codes.
  Log: `implementation/check-copy-agreement-red-1793035314470-3919054.log`.
- `check copy-review-verify-red: 1` — `verify-network.test.ts` filtered to
  the six new cases, 6 fail / 0 pass: no non-About repeat finding
  (expected 2 repairs, got 0), no copy-evidence.json, no verdict
  gate (expected exit 1, got 0), no `cross_site_copy_review` routing, no
  `VERIFY_COPY_REPAIR_LIMIT` halt.
  Log: `implementation/check-copy-review-verify-red-1793035340807-3941054.log`.
- `check verify-network-baseline: 1` — full file, 58 pass / 6 fail: the
  only reds are the six new cases; every pre-existing case is unaffected
  by the `runVerify` two-pass wrapper.
  Log: `implementation/check-verify-network-baseline-1793035350976-3943990.log`.

No criterion needs new proof machinery: every proof runs through the
existing `bun:test` file and tmp-repo fixture helpers already in
`verify-network.test.ts`.

## Implementation notes

2026-10-26 — recorded during implement against the committed tests:

- N1. `disclaimer_sentences` are repeat marks, not exemptions: a marked
  sentence counts toward the repeat floor at any length and still flags
  cross-site. D5's draft list named them under exemptions; the live tests
  and brief exemption set (verified quotations, required factual
  passages, conventional interface labels) do not, so the rule file and
  verify.md carry no disclaimer exemption.
- N2. A missing verdict halts only a run that would otherwise accept;
  a run already failing on findings emits them without a verdict.
  `VERIFY_COPY_VERDICT_STALE`/`_INVALID` halt unconditionally.
- N3. The verbatim floor for non-About kinds reuses the chrome-repeat
  minimum of 4 words; About pages and evidence-marked repeat sentences
  count at any length, matching the existing cases.
- N4. The `copy_repairs` ledger upsert warns and skips when the current
  ledger file itself fails `ledger.schema.json` validation
  (`updateNetworkLedger` validates before write); the read-side limit
  check is unaffected.
