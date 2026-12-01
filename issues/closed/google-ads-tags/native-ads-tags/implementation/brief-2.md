# Worker brief 2 — U2 emission-and-csp

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-u2 (filled at wave creation)
Creation commit: 487a62417f4b060926d86dedf646c6b9ec2a1de7

## 1. Goal

Implement the emission half of `native_tags` (plan decisions D5, D9): the new native step in `generate-desired-state.md` with its three kit templates, and the `native_tags`-gated Ads CSP step in `security-hints.md` plus the matching `kit/contracts.md` rows.

## 2. Acceptance criteria

1. `generate-desired-state.md` gains a step that, when the `google_ads` record is `native_tags`, emits one `Google Ads - Config` (`dest_aw`), one `Google Ads - Conversion Linker` (`gclidw`, `parameter: []`) and one `awct` per label, from the kit templates; each `awct` copies the `firingTriggerId` of the `gaawe` tag whose `eventName` equals the label's event (`generate_lead`, `phone_call`); a label whose event has no `gaawe` tag halts `ADS_EVENT_MISSING` naming the event and the remedy.
2. The step states the Q4 rule: the apply halts before any write when the serialized file's Ads tags disagree with the record, so the emitter must produce exactly the shapes the apply checks (exactly one `dest_aw`/`gclidw`, exactly one `awct` per recorded label, `conversionId` digits without `AW-`, no other awct parameter keys).
3. Three new kit templates exist in desired-state dialect (lowercase types, `__TRIGGER_REF__` placeholders), modeled on `clarity-tag.json`.
4. `security-hints.md` gains a step gated on `google_ads.method == "native_tags"` emitting exactly the Ads origins per directive in §4, and no Ads origin appears anywhere outside that step in the document; `kit/contracts.md` `### CSP Contributions` gains the same gated rows.
5. The contract test `security-hints gates exactly the documented Ads origins on native_tags` in `.claude/hooks/tests/analytics-config-contracts.test.ts` passes; the other three native contract tests stay red because other workers own those documents — that is expected, never edit the test file or other units' documents.

## 3. Read-first list

- `subroutines/planning/generate-desired-state.md` — current step structure; the new step fits between Step 2 and Step 3.
- `subroutines/output/security-hints.md` — current steps and the `## Provider Evidence` and `## Domain Reference` sections.
- `kit/gtm-templates/clarity-tag.json` — the template pattern including its `_notes` block.
- `kit/contracts.md` `### CSP Contributions` — the Clarity/GTM/GA4 rows style.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` lines 460-485 — the exact assertions your work must satisfy (read-only; never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `subroutines/planning/generate-desired-state.md`, `subroutines/output/security-hints.md`, `kit/gtm-templates/google-ads-config-tag.json`, `kit/gtm-templates/google-ads-conversion-tag.json`, `kit/gtm-templates/google-ads-linker-tag.json`, `kit/contracts.md` — all under `.claude/skills/arch-create-analytics-config/`. No other file.

Binding facts:

- Emitted tags (desired-state dialect): `Google Ads - Config` type `dest_aw`, one `template` parameter `destinationId` holding the record's full `AW-<digits>`, firing on `__TRIGGER_REF__all_pages__`. `Google Ads - Conversion Linker` type `gclidw`, `parameter: []` explicitly (an empty array — the import verifier requires a `parameter` array), firing on `__TRIGGER_REF__all_pages__`. `Google Ads - generate_lead` / `Google Ads - phone_call` type `awct`, exactly two `template` parameters: `conversionId` = the digits of the conversion ID with `AW-` stripped (GTM refuses the prefixed form, HTTP 400), `conversionLabel` = the record's label for that event; the trigger is copied from the matching `gaawe` tag, never recomputed. `tagFiringOption: "oncePerEvent"` on the awct tags is correct and matches the event-tag shape.
- Template placeholders: the templates are data; the step text says which values the emitter substitutes from the record (`conversion_id`, the stripped digits, each label) and which it copies (the `gaawe` trigger ref). Use self-describing placeholder values in the template JSON such as `__CONVERSION_ID__`, `__CONVERSION_ID_DIGITS__`, `__CONVERSION_LABEL__`, `__EVENT_TRIGGER_REF__`, and document them in the template `_notes` the way `clarity-tag.json` does.
- Emission order in the step: config tag first, then the linker, then one `awct` per label in label order (`generate_lead`, then `phone_call`).
- Q6 halt: `ADS_EVENT_MISSING` naming the missing event and the remedy (add the corresponding goal so the gaawe tag exists, or use `ga4_import`/`none`). Both labels are always required — a landing page with no phone link cannot use `native_tags`; the step says so.
- CSP rows gated on `method: native_tags` (exact origins, `script-src-elem` written as `script-src` per the schema enum):
  - script-src: `https://www.googleadservices.com`, `https://www.google.com`
  - img-src: `https://www.googleadservices.com`, `https://googleads.g.doubleclick.net`, `https://pagead2.googlesyndication.com`, `https://www.google.com`
  - connect-src: `https://www.googleadservices.com`, `https://googleads.g.doubleclick.net`, `https://pagead2.googlesyndication.com`, `https://www.google.com`, `https://ad.doubleclick.net`
  - No `www.google.<TLD>` entries. Each item carries `producer: analytics`, `origin: analytics-config`, `request_kind` (script/image/fetch), `applicability: production` — the existing contribution shape.
- The contract test requires: the string `native_tags` within 10 lines of `googleadservices.com` in security-hints; a line matching both `native_tags` and the word step (case-insensitive) opening the gated block; per-directive host pairs within 6 lines of each other; NO ads host (`googleadservices.com`, `googleads.g.doubleclick.net`, `pagead2.googlesyndication.com`, `ad.doubleclick.net`) outside the gated step — this includes the `## Provider Evidence` and `## Domain Reference` sections: cite Google's tag-platform CSP guide there without naming the hosts. In `kit/contracts.md`, `native_tags` within 12 lines of `googleadservices.com`.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the six owned paths — the runtime scripts, other documents and all test files belong to other units or are locked; the exception is a revised brief from A.
- Do not edit `.claude/hooks/tests/analytics-config-contracts.test.ts` — tests are locked; a red or wrong expectation returns as a mismatch.
- Do not add Ads hosts anywhere outside the gated step in security-hints.md — the test asserts absence; the exception is none.
- Do not emit `googtag`/`gaawc` shapes or extra awct parameter keys — GTM and the Q4 check refuse them; exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: scope collision with parallel workers, locked tests as the contract, locked provider behavior, and shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Write the three kit templates. Criterion 3.
3. Edit `generate-desired-state.md`: the native step, the Q4 rule statement, the `ADS_EVENT_MISSING` halt row in Error Handling and validation lines, the `google_ads` input row. Criteria 1-2.
4. Edit `security-hints.md`: the gated step, provider evidence and domain reference additions without host names outside the step. Criterion 4.
5. Edit `kit/contracts.md` `### CSP Contributions`: the gated rows. Criterion 4.
6. Run the test command in §7; iterate until the security-hints test passes (the other three native tests stay red — correct).
7. Commit one commit with all work.

Advisory size: 6 files, under 28 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts -t "security-hints gates"
```

must pass. Keep output through `akrogon run-check --name u2-contract-tests -- <cmd>` and cite the printed `check u2-contract-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

The security-hints contract test passes, templates exist in the desired-state dialect, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
