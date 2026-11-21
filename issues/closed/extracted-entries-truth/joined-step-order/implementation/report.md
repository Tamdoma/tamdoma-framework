# Implementation report: joined-step-order

Serial-solo run (plan.md D8): one unit, no workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`): `008cc396383522df9389de72bd87e676183e1326` (origin/main; refresh at pass start — branch already up to date, rebase a no-op).
- Head: `28f1de2fe926fa56d36cc22a1fc34781be6ef5fb`.

## Changed files and reasons

- `44539a2351` `test(joined-step-order)` — new fixture `.claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/` (12 files): pass/reversed/crossed `{title, body}` runs, committed at plan.synthesis with `Test-Change:` trailers.
- `28f1de2fe` `fix(dev-build-astro)` — `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, port of Buffalo `61909e327` item-6 hunks only:
  - claims record `at: <value index>` in the value pass and the joint pass (link and link-paragraph claims keep no `at`, sort last);
  - `JOINABLE` gains `ordered-step`; `joinTarget` gives it the paragraph's two targets (norm + stripInline for `**Title**` lead-ins);
  - `arrayItemOf(leafPath)` extracts the enclosing `key[i]`; the joint loop breaks for `ordered-step` when the start item is scalar or the end item leaves that array item;
  - `byKey` iterates `matched` sorted by `at` so `binding.props[key].ref` keeps claiming-value order.

## Commands run and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `akrogon run-check --name jso-fixtures -- bun run test:check-extracted-entries` | `28f1de2fe` | green (`[PASS] joined-step-order`, suite verified) | implementation/check-jso-fixtures-1795247005055-1518844.log (`check jso-fixtures: 0`) |
| `akrogon run-check --name jso-hooks -- bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` | `28f1de2fe` | green (1 pass) | implementation/check-jso-hooks-1795247005346-1526922.log (`check jso-hooks: 0`) |
| `akrogon verify` | `28f1de2fe` | `verify leaf 28f1de2fe926fa56d36cc22a1fc34781be6ef5fb: green` | receipt kept by verify |

Pre-change red evidence (plan.synthesis, on the uncoded head): `check jso-fixtures: 1` — pass run emitted `broken-relation steps#ordered-step-2` + `EVIDENCE unbound-unit steps#ordered-step-1` (implementation/check-jso-fixtures-1795246861350-1476029.log). Violation demos: unbounded join passed `page-rev.json` (expected exit 1, got 0); join without `at`/sort failed `page-ok.json` with `broken-relation` on steps 1 and 2 (expected exit 0, got 1). Both edits discarded; recorded in plan.md.

## Criterion map

Done-criterion 1 (#749 Done when, item 6):

- `{title, body}` writer-order pass → `joined-step-order` fixture `data/page-ok.json` (`expectStatus: pass`, `expectEvidence: []`), green on head, red on main.
- Reversed fail → `data/page-rev.json` (two `broken-relation` findings, `expectEvidence: []`), green on head, red on main (exit 0).
- Title and body from different items fail → `data/page-cross.json` (`broken-relation steps#ordered-step-2` + `unbound-unit steps#ordered-step-1` evidence), proven bound by the discarded unbounded-join edit that passed reversed data.
- Existing joint-step-order verdicts hold → `joint-step-order.test.ts` green before and after.

## Credentials

None required; `akrogon status` printed no `Missing:` lines.

## Known limitations and unverified criteria

None. No slow runs, no paid launches, no grant use.

## Refresh record

Fetch + `git rebase origin/main` at pass start: branch already up to date, no movement (base `008cc396`, head `44539a235` → `28f1de2fe` after the fix commit).
