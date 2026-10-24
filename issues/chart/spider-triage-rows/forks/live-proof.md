# Proof of the changed triage behavior

## Question

Q1. How does the leaf prove that the executing model now classifies the orphan and description-length cases by the new rules: rule-text checks only, or a fresh recorded model session?

### Carries

- [table-shape](table-shape.md), [orphan-row](orphan-row.md), [description-length](description-length.md) taken.
- Standing design (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`): a model stage replays recorded output, and a fresh call is made when a model-facing input (instructions) changed; a fresh call runs only under a covering grant.

## Findings

- Repo precedent: `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` header: "a leaf that changes spider-findings-ingest's instructions runs one real claude -p session of that stage through a consumer of this lane's committed tree and commits the session record plus stage outputs." The driver is `scripts/capture-page-inventory-ingest.ts` (`--manifest <bundle> --dest <case dir>`), parent `claude-sonnet-5-5`/medium, child pinned `claude-opus-5-5`/high, `ANTHROPIC_API_KEY` stripped so it runs on the host's Claude Code login. Recorded walls: 336 s (technical-page-inventory, 2026-10-12), 450 s (modernmedicalfl-g2b-full, 2026-10-18); `total_cost_usd` null in both. Session timeout `SESSION_TIMEOUT_MS = 1_800_000` in `.claude/workflow/scripts/lib/session-trace.ts`. (A)
- The recorded plan that labels 159-160 character descriptions `over_155_chars` shows the failure is in model execution, so a rule-text test alone can pass while the model keeps importing 155. (B,C)
- Options: 4a static rule-text tests plus one fresh capture session on an edge-case crawl bundle, committed and asserted semantically (B, C "by checker trace or fresh run", A after rebuttal); 4b static rule-text tests only, model adherence stated unproven (A's opening lean); rejected after both rebuttals and the repo precedent above.
- B and C asked for an unknown-pattern case keeping `unclassified-finding`. A crawl input cannot force the model to emit an unknown pattern without inventing a category, and the Runtime Safety Rule text is unchanged, so this stays a static check of the rule's presence.

## Taken

A's pick (autopilot, 2026-10-21): 4a.

Binding parts: the leaf adds a hand-written edge-case crawl bundle derived from `kit/fixtures/modernmedicalfl-g2b-full` holding one indexable URL listed in `sitemaps_all.csv` with 0 `Inlinks` in `internal_all.csv`, and descriptions of 155, 156, 160, 161, 170, 69 and 70 characters; runs `capture-page-inventory-ingest.ts --manifest <that bundle> --dest <new recording case>` once on the final instructions under the leaf's grant, re-recording rather than hand-patching; and a replay test over the committed `findings.json` and remediation plan asserts the orphan URL is one `sitemap-membership` `warning` item, not `unclassified-finding`, descriptions of 156-160 and 70 characters have no length finding, 161 and 170 are too-long `warning` + `review-needed`, and 69 is too-short `warning` + `review-needed`. Static tests assert every merged row has one valid severity and fixability and the Runtime Safety Rule remains.

Proof at charting: one capture run with the leaf's identity is required before handoff (Take operation-proof rule). It is a paid model launch, so it waits for the operator's approval of [slots/grant-draft.md](../slots/grant-draft.md).

Standing dissent: none (B and C asked for this; their unknown-pattern case is narrowed to a static check, reason above).

## Charting proof

- operation: one real analysis-stage session through `capture-page-inventory-ingest.ts`, run by the chart door under the approved grant in [slots/grant-draft.md](../slots/grant-draft.md)
- command: `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest <clean detached worktree of 70541b90a>/.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/manifest.json --dest <door scratchpad>/proof-case`; the worktree was needed because the driver's replay consumer refuses a dirty tree and the root checkout holds uncommitted `issues/` and `learnings/` edits
- identity: the host's Claude Code login through the `claude` CLI 2.1.306; `ANTHROPIC_API_KEY` stripped by the driver
- target: `claude-sonnet-5-5` medium parent, `claude-opus-5-5` high child pin, through `claude -p`
- version: source revision 70541b90a287e78ab4197943eab49f2ab910e5d6, 2026-10-21 13:27:49Z to 13:37:19Z
- result: exit 0, `validate-handoff: VALID`, wall 570 s, one `test-audit-technical-seo` dispatch in `session.json`, `findings.json` (509 findings) and `remediation-plan.md` produced, session `dc42b868-9007-4f6f-aafa-94b0de8ccd1d`, `total_cost_usd` null
- cleanup: `.temp/proof-case` removed and checked absent with `ls`; the scratch worktree removed with `git worktree remove` and checked absent from `git worktree list`; the recording stays in the door scratchpad, not committed
- limits: proves the driver, identity and model launch work on the current head; it does not prove the leaf's new rules (the instructions are unchanged here) or behavior on the edge-case bundle, which the leaf's own recording proves; 570 s replaces the 336-450 s basis for the time estimate
