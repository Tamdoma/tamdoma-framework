# Sub-brief 3: correct stale text describing the legacy GA4 Configuration tag

Worktree: /home/ivan/.akrogon/worktrees/framework/apply-proves-its-run-u3
Creation commit: fba993dc9c (leaf HEAD at wave-1 launch)
Unit owns:
- `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md`
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (message text only)
- `.claude/skills/arch-create-analytics-config/verification-gates.json` (`analytics-apply-output.description` only)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (one comment line only)
Shared test resource: none. Prerequisites: none (wave 1).

## 1. Goal

Implement plan decision D5 (leaf apply-proves-its-run). Four files carry text written for the legacy GA4 Configuration tag (`gaawc`) or telling the reader to set/remove a trigger on the destination tag; the shipped shape is `dest_ga` (`.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` Step 1b): `GA4 - Config` fires on `Pageview - All Pages` for full page loads; event tags carry `measurementIdOverride`. The done-criterion is read by the reviewing seat against that shape — no keyword test.

## 2. Acceptance criteria

1. `.claude/hooks/tests/analytics-config-contracts.test.ts` ~line 385: the assertion message `'goal-to-gtm.md GA4 Configuration tag must reference __TRIGGER_REF__all_pages__'` describes the tag it pins. Rename "GA4 Configuration tag" → "GA4 destination tag" (message text only, nothing else in the file).
2. `SK/verification-gates.json` `analytics-apply-output.description` (~line 17): replace with a description matching what `scripts/verify-analytics-apply.js` actually does. Keep it one string value; suggested wording: "Blocking gate for analytics-apply-execute. Reads the always-written preflight branch artifact (analytics-apply-branch.json). Declined GA4-direct, declined-with-import and offer-import runs pass under their own rules (a declined GTM run must carry a gtm-container-import.json that verify-gtm-import.js accepts). Apply-elected runs pass only when outputs.json exists for the branch targets, records a published container version, and its readback matched the import file and key events with the live version equal to the published one; fails when apply was elected but outputs.json is missing, unpublished, for other targets, or the readback did not match, so a halted run cannot pass on a previous run's file." Adjust minimally for accuracy against the script (`SK/scripts/verify-analytics-apply.js` lines ~95-160) — the key fix is dropping "non-empty variables/triggers/tags" (not what the script checks) and the stale framing.
3. `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md`:
   - In the Astro "GTM Configuration" list (~lines 31-43) replace item 3 (`Remove the default Page View trigger` from the destination tag (`GA4 - Config`)) so no item sets or removes a trigger on the destination tag. The shipped container's `GA4 - Config` (`dest_ga`) fires on `Pageview - All Pages`, which covers full page loads; the SPA `page_view` dataLayer push the site builder emits is a dataLayer event no shipped trigger consumes — the correct text says the `page_view` custom-event trigger fires a GA4 event tag carrying the measurement ID, and that the destination tag's All Pages trigger covers full loads (so steps 1-2 stand and item 3 becomes something like: "Keep the destination tag (`GA4 - Config`, `dest_ga`) as shipped: its `Pageview - All Pages` trigger covers full page loads. The SPA `page_view` push is a dataLayer event the shipped container does not consume on its own; the Custom Event Trigger above plus a GA4 event tag sends it to GA4.").
   - Pitfall 1 "Double Page Views" (~line 226): remove the advice "Disable GTM's default 'All Pages' trigger for GA4 tags." — removing `all_pages` from `dest_ga` contradicts the shipped shape. Corrected advice: the destination tag's All Pages trigger must stay; a `page_view` event tag that also fires on the initial `astro:page-load` duplicates the initial page view, so scope the custom-event trigger or dedupe, never remove triggers from the destination tag.
4. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` ~line 204: the comment `// GTM GA4 Config tag should have "Page views" trigger set to this event` tells the reader to set a trigger on the config tag. Correct it to describe the shipped shape, e.g. `// page_view dataLayer push for SPA navigations; the destination tag's All Pages trigger covers full loads (a custom-event consumer for page_view is a container-side change)` — one comment line, same position, no other edits in this file.
5. Nothing else changes; the file still builds (`verification-gates.json` stays valid JSON).

## 3. Read-first

- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` Step 1b (the `dest_ga` shape this text must not contradict)
- `SK/scripts/verify-analytics-apply.js` `verifyApplyOutput`/`verifyDeclinedBranch` (what the gate checks)
- `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md` whole file
- The four owned files
- `ponytail.md` in this skill folder (read it)

## 4. Change list and interfaces

Per section 2. Message-only, comment-only, description-only edits plus the spa-tracking item 3 and pitfall 1 rewrites.

## 5. Do-not, reasons and exceptions

- Do not change any behavior, expectation, schema key, or gate config besides the named `description` string.
- Do not edit any test's assertions — the contracts-test change is the assertion message string only. Any other edit to `analytics-config-contracts.test.ts` is out of scope.
- Do not edit `apply-gtm-api.ts`, `execute-run.md`, `goal-to-gtm.md`, or `open-event-items.ts` (other units own them or they are the reference).
- Do not run `git stash`; WIP-commit + `git reset --soft fba993dc9c` if needed.
- Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- A conflicting requirement or a text you cannot reconcile with the `dest_ga` shape is a mismatch with evidence. Exception: revised brief from A.

Restated: four files, text-only edits, no behavior changes; contradictions return as mismatches.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the read-first list, then edit each owned file per section 2.
3. `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts` — passes (message-only change).
4. Commit ONE commit touching only the four files. The commit changes an existing test file, so its message ends with a `Test-Change:` trailer:

```
Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts message text only: the tag shape is dest_ga (GA4 destination tag), not the legacy GA4 Configuration tag; no assertion changed
```

Advisory size: 4 files, ~15 lines, under 10 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts`
- `node -e "JSON.parse(require('fs').readFileSync('.claude/skills/arch-create-analytics-config/verification-gates.json','utf8'))"` or `python3 -c "import json;json.load(open('.claude/skills/arch-create-analytics-config/verification-gates.json'))"` — valid JSON
- Keep output through `akrogon run-check --name u3-stale-text -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

One commit on the detached HEAD touching only the four owned files, with the `Test-Change:` trailer. Report the commit hash and the fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
