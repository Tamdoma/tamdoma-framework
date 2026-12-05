# Signposts: issue-loops

Original for the 2026-12-02 door session (Full autopilot). Every other chart of this session holds a verbatim copy naming this chart.

## Question

Missed angles came from one exchange: slots/signposts-B.md and slots/signposts-C.md.

### 1 · Which reports get charted, and which get closed?
Most of #960-#996 came from one /learn-issues run. Several name a mechanism with no live site left (the emitter or call is gone) or a failure seen once and fixed.
- 1a (recommended) Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code. Close a report whose mechanism has no live site, is contradicted by inspection, or whose only fix is a new guard against code nobody has written. Steers: the size of every chart and about half of #960-#996.
- 1b Chart every reachable report with a preventive check.
- 1c Chart only live-hitting defects now, park the rest in a backlog.

### 2 · What may happen to gates and checks that block valid work?
#957, #995, #996, #1000 and #975 are gates that refuse or loop on legal work.
- 2a (recommended) Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes. A loop judged by a model ends at the existing human gate after a bounded number of rounds. Untouchable: client-original write protection, secrets, live-change and spend grants. Steers: #957, #961, #972, #975, #977, #995, #996, #1000.
- 2b Keep every gate as strict as today and patch each edge case.
- 2c Remove only what the operator already approved (#995, #996).

### 3 · Test harness: one runner-level fix, or a fix per leak?
#974, #988 and #997 share one cause (several files in one bun process). #958, #964, #977, #978, #982, #984, #987, #992 are nearby env, temp and cleanup traps.
- 3a (recommended) One fix at the runner layer: every multi-file run is isolated, plus one shared fixture/temp/cleanup primitive. Per-leak reports the fix covers close with it. Accept slower isolated runs, measured before and after. Steers: about 15 reports, and whether bun quirks get code or nothing.
- 3b Fix each leak in place, keep shared-process speed.
- 3c Isolate only the suites named in reports.

### 4 · Which charts go first?
- 4a (recommended) First the gates that block consumer walks (#957, #995, #996, #1000, #975), then the test harness, then satellite truth (#998, #999, #990, #994), then small cleanups. Steers: chart order and what lands first after each `akrogon next`.
- 4b Test harness first, so later leaves verify under isolated runs.
- 4c Pure deletions first.

### 5 · Bugs whose cause lives in another repo?
#959's cause is in Tamdoma/blepsis. #967 is about lifecycle seats writing grep proof commands, which akrogon's seats own.
- 5a (recommended) Fix the cause in the owning repo when it is registered and handed (blepsis for #959). Add no framework-side wrapper. A report whose fix belongs to an unhanded repo (akrogon) closes with that route named. Steers: #959, #967.
- 5b Build wrappers in the framework.
- 5c Park them.

### 6 · Legacy and compatibility surfaces?
#966 and #991 harden migrate-to-baseline.js. #979 is an old thank-you kit file. #969 asks for a schema gate.
- 6a (recommended) Delete a legacy surface with no live caller. Fix a live one only when the fix replaces hand-written scanning with less code, else close. Steers: #966, #969, #979, #991.
- 6b Fully harden every migration and schema path.
- 6c Freeze and close all of them.

### 7 · Reports already waiting on carried needs (#795, #809-#811, #848, #855, #856, #858)?
- 7a (recommended) Keep them on carried rows N5-N9. They enter the map for loop analysis only. Steers: nothing else this session.
- 7b Chart them again now.

Reply `1a 2a 3a 4a 5a 6a 7a`, or a numbered free-text answer.

Challenge check: B and C both recommended the same direction on every question. C would also cut the source of reports, a stricter /learn-issues filing bar. That skill is installed from akrogon (`readlink` → `~/.akrogon/releases/dbd2bc02…/skills/learn-issues/SKILL.md`), outside this session's handed list, so it is recorded for the operator, not charted. Under 3a, speed is the cost: isolated runs are slower, and only measured before/after numbers judge it.

## Taken

A's picks under Full autopilot (signposts: A), 2026-12-02. Not operator words.

1a 2a 3a 4a 5a 6a 7a.

Reasons: each pick follows the operator's own words in this session ("reduce the code if possible, first and reduce the complexity that is causing issues; if the complexity is not the reason ... you are permitted to add more code") and the built-in values (removing over adding, function over form, systems thinking). 1b, 2b and 3b were rejected because they feed the loop both consultants found: every lesson becomes a new check, and the checks then block valid work. B and C hold no dissent.

What the session prioritizes and gives up: it puts deleting and narrowing first, and unblocking consumer walks first. It gives up complete guard coverage for latent mechanisms and some test-suite speed.

Recorded for the operator, not charted: the stricter /learn-issues filing bar. File a report only for a defect on a live path or a repeated failure. That change lives in akrogon's learn-issues skill.

## Needs

- N5 pending (carried, ownerless-reports N5): three GOOGLE_OAUTH_* keys in .env and the buffalo-live-readback grant. Consumer: #795.
- N6 pending (carried, ownerless-reports N6): verify the Buffalo walk's results. Consumer: #809, #810, #811.
- N7 pending (carried, ownerless-reports N7 late): grant one recorded custom-domain satellite deploy with a Cloudflare deploy token. Consumer: #855.
- N8 pending (carried, ownerless-reports N8 late): allow the door's nested `claude -p` runs, or the operator runs them. Consumer: #848, #858.
- N9 pending (carried, ownerless-reports N9 late): remove /home/ivan/Work from Claude Code additionalDirectories on the client-work host, or accept the cross-client read risk in words. Consumer: #856.
- N10 done 2026-12-02 by the operator (Google cookie choice made in the headed blepsis profile; A checked 2026-12-02T11:5xZ over DevTools: Maps on www.google.com shows its search box and no consent form, SOCS cookie present for .google.com) (late 2026-12-02, blepsis-browser-owner): make the Google cookie choice once in the dedicated blepsis profile: `blepsis quit` when nothing else uses it, `blepsis launch --headed`, open Google Maps, choose, `blepsis quit`. Consumer: framework leaf of chart blepsis-browser-owner, #959.
- No new row foreseen for #957-#1001. Charting uses repo code and synthetic fixtures. Paid model launches fall under the standing grant (3b). Consumer-repo state for #957 and #1000 and live Portal/Formspark calls for #986 are not needed unless a chart finds otherwise, which would be a late find.

Correction 2026-12-02 (A, after the opening map): signpost 3a keeps its first half, every multi-file run is isolated. It drops its second half, "one shared fixture/temp/cleanup primitive". Evidence (C, map-C.md C2): three fixture helpers already exist with 130, 27 and 16 users, and no kept report needs a fourth. B did not object in its rebuttal.

Operator answers 2026-12-03T18:49:45Z (door t1xr, verbatim: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."):
- N5 supplied: the three GOOGLE_OAUTH_* keys are in .env (operator's words; presence is checked by name at handoff, never by value); the buffalo-live-readback grant is approved.
- N6 supplied: the operator verified the Buffalo walk's results as good, with latitude for the door to check whether they need improvement. The uncommitted-files question (truthful-gates N3 correction) stays the door's to judge at charting.
- N7 declined: no test deploy is granted. The #855 contract is cut to what can be proven without a live deploy, under the Take cut rule.
- N8 supplied in words: nested `claude -p` runs by the door are allowed. The harness auto-mode classifier still denies them until a Bash permission rule exists (observed again 2026-12-03); status: words given, rule pending.
- N9 supplied: the operator accepts cross-client folder reads for #856's task only.
- N8 update 2026-12-03T18:59:51Z (A, door t1xr): operator added `Bash(claude -p *)` to .claude/settings.local.json. Observed: a plain `claude -p` runs; `akrogon run-check ... -- claude -p <prompt> --model claude-haiku-5-5 --allowedTools Skill` runs (exit 0, reply "ok"); the same with `--permission-mode bypassPermissions` is still denied by the auto-mode classifier ("Undermining Oversight"). N8 is supplied for launches that name their allowed tools; the stop-refusal probe is redesigned at charting to name its tools (Skill plus what the probe skill needs) instead of bypassing permissions. The #682 capture shape (`--allowedTools Skill`) is this allowed form.
