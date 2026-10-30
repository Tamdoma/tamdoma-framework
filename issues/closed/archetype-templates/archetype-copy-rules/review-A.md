# Review A: archetype-copy-rules

Base: `8c89b42d01`. Reviewed head: `35718d4504`.

## Findings

None at the Fix bar.

## Verification evidence

- `akrogon verify` on head: `verify leaf 35718d45046f8d72affe7097d27d4c59792c6960: green` (report).
- `check u1-heading-floor: 0` — all three `cross-site heading floor` tests pass: items routed `paragraphs`, one per carrying page (double-printed heading counted once), peer contributes and receives none (manifest bytes compared), punctuation-only heading skipped, own-root-title heading never a carrier, verdict-refresh (MISSING→bound→edit→STALE→rebind→clean) proven.
- `check citation-rule-agreement: 0` — `cross_site_heading_repeat` named in `verify.md` floor sentence and `repair-paragraphs.md` with `ranked list` clause; no `Source: ..., <ISO>` in the three page-kind files or the built `topn_list` writer context; inline forms and rank-item link ban pinned.
- `check topn-inline-citation: 0` — `ASSEMBLY_OK`; criterion 7 covered by unedited K4 tests per plan.
- `check verify-network-full: 0` (78 pass), `check assemble-page-full: 0` (78 pass) — no existing fixture broke on the new floor.

## Judgments

- D3 holds: `copy-evidence.json` serialization names its fields explicitly; `section_root_titles` absent → `evidence_sha256` shape unchanged.
- Peer contribution is proven, not assumed: `headingItems(one)` must contain `peer-9`, which fails if `collectPeerCopy` drops headings.
- `emit`/kind chain verified live: `ITEM_KIND` → `kind: 'paragraphs'` → repair briefs written under affected sites only.
- `headingRepeatFindings` mirrors `repeatFindings` shape (norm → slug set per site); `seen` is a harmless per-page dedup consistent with the slug-set semantics.
- Only doc surfaces describing the changed behavior are `verify.md` and `repair-paragraphs.md`, both edited; grep shows no other `Source:`/`cross_site_sentence_repeat` mentions in docs, kit, SKILL.md, or `write-review-copy`. No AREA.md in the diff.

## Verdict

`ready`
