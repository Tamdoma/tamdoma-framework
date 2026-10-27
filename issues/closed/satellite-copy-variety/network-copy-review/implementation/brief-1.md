# Sub-brief 1: verify-network copy floor, evidence, verdict gate, repair limit (plan D1–D7)

## 1. Goal

Implement plan decisions D1–D7 for leaf network-copy-review: the
content-verify gate collects cross-site copy evidence on every page kind,
accepts only behind a verdict bound to the collected bodies, routes verdict
findings to `paragraphs` repairs on affected pages, exempts verified
quotations/required factual passages/conventional interface labels from the
verbatim floor, and halts the network on a second copy repair of the same
page.

## 2. Acceptance criteria

All planned tests pass, unmodified (they are committed red on this branch):

- `non-About authored repeat`: repeated verbatim sentence on two sites'
  article pages → 2 `paragraphs` repairs, each item
  `cross_site_sentence_repeat` naming the sentence and the other site.
- `copy exemptions`: repeated sentence recorded in `quotations` or bound as
  a `topic_bindings[].passage` → no repairs; repeated sentence carrying
  only the provider name + topic term → 2 repairs.
- `copy evidence file`: a run with no verdict exits 1
  `VERIFY_COPY_VERDICT_MISSING` and writes `00-network/copy-evidence.json`
  with per-site `read_only` flag and per page `{slug, kind, headings,
  opening_paragraph, client_mentions, heading_sequence}`.
- `copy verdict routing`: a findings verdict routes `paragraphs` repairs
  (`cross_site_copy_review` items naming the finding text, both passages
  and sites) to affected pages only; peer-only findings emit nothing;
  nothing written under the peer dir; a finding naming a page absent from
  the evidence halts `VERIFY_COPY_VERDICT_INVALID`.
- `copy repair limit`: a ledger `copy_repairs` row bound to a different
  body hash + the repeat still present → exit 1
  `VERIFY_COPY_REPAIR_LIMIT` naming site/slug and finding, no
  `repairs.json`; the same row bound to the current body re-emits.
- `copy verdict gate`: missing verdict → 1 `MISSING`; verdict bound to a
  different hash → 1 `STALE`; bound `pass` verdict → exit 0 `repairs: []`;
  a rewritten page then stales the verdict again.
- The `runVerify` test wrapper (already committed) must stay working: a
  first run exiting on `VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)` gets a
  hand-written `pass` verdict bound to `evidence_sha256` and one rerun.

A test that stays red after your code is correct returns as a mismatch —
you write or edit no test.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (whole file; key sections: `aboutSentences`/`normalizeSentence`,
  `RepeatSource`, `markedDisclaimers`, `affectedRepeatSource`,
  `peerRepeatSource`, `repeatFindings`, `repairBrief`, `ITEM_KIND`, `main`)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  (fixture helpers `makeRepo`/`writeEvidence`/`writeVerdict`/`runVerifyOnce`;
  the new `describe('network copy review')` block is the contract)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
  (`EvidenceDraft` interface, evidence draft handling)
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
  (`disclaimer_sentences`, `additionalProperties: false`)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
  (`site_ledger` properties, `additionalProperties: false`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
  (`SiteLedger`, `updateNetworkLedger`, `networkLedgerPath`)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (`sha256`, `MarkdownDocument`, `bodyLinks`)
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Plan (contract):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/plan.md`

## 4. Change list and needed interfaces

Paths this unit owns (no other unit may touch them):

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`

Changes, from plan D1–D7:

1. Evidence + verdict files at `<network_artifact_root>/00-network/`:
   - collect writes `copy-evidence.json` every run before the verdict gate:
     `{_schema_version: '1.0.0', evidence_sha256, sites: [{site_id,
     read_only, pages: [{slug, kind, headings, opening_paragraph,
     client_mentions, heading_sequence, exempt_sentences}]}]}`.
     `evidence_sha256` = `sha256(JSON.stringify(sites))`. Per page:
     `headings` = markdown `#{2,6}` heading texts; `heading_sequence` =
     their levels `[2,3,...]`; `opening_paragraph` = first non-heading
     non-empty paragraph text; `client_mentions` = body sentences naming
     the dossier client name or client-website host (case-insensitive);
     `exempt_sentences` = normalized sentences skipped by the floor on
     that page. Affected sites `read_only: false`, ledger peers `true`.
   - verdict: `copy-verdict.json` `{_schema_version: '1.0.0',
     verdict: 'pass'|'findings', bound_evidence_sha256, provenance,
     findings: [{finding, pages: [{site_id, slug, passage}]}]}`.
     Missing file → halt `VERIFY_COPY_VERDICT_MISSING`; unparseable or
     wrong shape → `VERIFY_COPY_VERDICT_INVALID`;
     `bound_evidence_sha256 !== evidence_sha256` → `VERIFY_COPY_VERDICT_STALE`.
     All halt exit 1 through the existing `haltErr`/verdict-halt path (no
     `repairs.json`, no envelope — same as today).
2. `repeatFindings` widened to every manifest page kind for affected sites
   and peers (rename `aboutPages`/`aboutSentences` accordingly — the test
   file imports `aboutSentences` and `normalizeSentence`; keep both
   exported names working, e.g. `export function pageSentences` plus
   `export const aboutSentences = pageSentences` — check what the
   committed test file imports and keep it compiling).
   Sentence extraction drops markdown heading lines (`^#{1,6} `) before
   the split.
3. Per-site exemption set: normalized `supplied_facts` values (existing),
   `disclaimer_sentences` (existing), plus new: `quotations` evidence
   entries, `topic_bindings[].passage`, `claim_bindings[].claim`, and
   sentences equal to a markdown heading or a section-root display title.
   An exempt occurrence is skipped for that page; the same sentence on a
   site without the mark still flags. Collected exempt sentences land in
   `exempt_sentences` on the evidence page entry.
4. Verdict routing (after mechanical findings): for each `findings`
   verdict entry, every `pages[]` member must appear in the collected
   evidence or halt `VERIFY_COPY_VERDICT_INVALID` naming it; members on
   affected sites get a `cross_site_copy_review` item whose detail names
   the finding text, this page's passage, and each colliding
   `site_id/slug` + passage (including peers). Peer-only findings emit
   nothing. Add `cross_site_copy_review: 'paragraphs'` to `ITEM_KIND`.
5. Copy-repair limit: new optional `copy_repairs` on ledger `site_ledger`
   (schema: array of `{slug: string, finding: string, body_sha256:
   string}`, `additionalProperties: false` on the item; `SiteLedger` gains
   `copy_repairs?: {slug: string; finding: string; body_sha256: string}[]`).
   Before emit, for each bucket carrying a copy item
   (`cross_site_sentence_repeat` or `cross_site_copy_review`): if the
   site's ledger row already has a `copy_repairs` entry for that slug
   whose `body_sha256` differs from the page's current body hash → halt
   `VERIFY_COPY_REPAIR_LIMIT` naming `site_id/slug` and the finding; same
   hash → proceed (same round, repair not yet landed). After a successful
   emit, upsert each copy-flagged page's record through
   `updateNetworkLedger(networkLedgerPath(networkId), ...)` (the script
   already imports both) — same-slug row replaced, never appended twice.
   Peers are never recorded.
6. `page-evidence.schema.json`: add optional `quotations` `{type:
   'array', items: {type: 'string', minLength: 1}}` beside
   `disclaimer_sentences` (no `dependentRequired`, no hash binding — plan
   D6). `assemble-page.ts` `EvidenceDraft` gains `quotations?: string[]`.
   No assembly-time verbatim check (deferred to implementation judgment —
   verify exempts verbatim matches only, so an absent string simply does
   not exempt).
7. Nothing under a peer's artifact dir is ever written (existing rule —
   keep `peerRepeatSource` read-only; verdict routing skips peer members).

Ordering inside `main`: existing checks → collect + write evidence file →
verdict load/bind check → verdict findings → copy-limit check → repair
briefs + emit → ledger record (only after emit returns 0 and verdict is
`fail`, i.e. repairs were actually emitted; the pass path records nothing).

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the owned list — U2 owns the docs
  (`quickref.md`, `phases/verify.md`, `repair-paragraphs.md`,
  `cross-site-copy-rule.md`, `SKILL.md`) concurrently. Exception: none.
- Do not write or edit tests — the committed tests are the contract; a red
  or wrong expectation is a mismatch return, never a test edit. Exception:
  none.
- Do not add a schema file for the verdict/evidence docs — the verdict is
  a session-written artifact parsed defensively; only ledger and
  page-evidence schemas change. Exception: none.
- Do not record `copy_repairs` for non-copy findings, before emit
  succeeds, or on a pass. The block is copy-findings only — the brief's
  "one copy repair" scope. Exception: none.
- Do not emit an envelope on any verdict halt — `repairs.json` must stay
  absent so the gate phase stays open (existing halt behavior). Exception:
  none.
- Do not keep a second copy of the rule inside the script — D8 puts the
  rule in a doc file; the script just implements the floor. Exception:
  none.

Reasons restated: cross-unit path disjointness keeps the wave mergeable;
tests are locked after planning; verdict/evidence are session artifacts,
ledger and evidence are schema artifacts; the limit's semantics are what
the committed tests assert; halt must not write an envelope.

## 6. Ordered steps

1. Read `verify-network.ts` repeat/evidence sections + the test file's new
   `describe('network copy review')` block end to end. (advisory: ~6
   files, ≤25 turns)
2. `ledger.schema.json` + `satellite-ledger.ts`: `copy_repairs` field
   (criterion 5).
3. `page-evidence.schema.json` + `assemble-page.ts` `EvidenceDraft`:
   `quotations` (criterion 2's marking path).
4. `verify-network.ts`: heading extraction, opening paragraph, client
   mentions, per-page exemption sets, evidence-file write
   (criteria 2, 3).
5. `repeatFindings` all-kinds + heading-line exclusion + exemptions
   (criteria 1, 2).
6. Verdict parse/bind/halts + `cross_site_copy_review` routing +
   `ITEM_KIND` (criteria 4, 6).
7. `copy_repairs` limit check + post-emit ledger upsert (criterion 5).
8. Run the targeted commands below; iterate until green.

## 7. Commands

Setup first (fresh worktree): `flock "$(git rev-parse --git-path
akrogon-install.lock)" sh -c 'bun install --frozen-lockfile
--backend=copyfile'`

Then keep output via run-check:
```
akrogon run-check --name u1-verify-network -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts
akrogon run-check --name u1-typecheck -- bun run hooks:typecheck
```
(A also runs `cross-site-copy-rule.test.ts` separately — U2's surface.)

## 8. Done-when, evidence and report

All six new cases in `verify-network.test.ts` pass and no pre-existing
case regressed; `hooks:typecheck` clean. Commit your own work on the
worktree's detached HEAD with message
`feat(network-copy-review): cross-site copy floor, verdict gate and repair limit`
(no test files touched, so no `Test-Change` trailer).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
