# Chart map brief, analytics-port, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (sections "Baseline", "Forks per chart" the K8 line, "Removals" R9, "Needs raised beyond the signposts" the `dest_ga` line) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/INTAKE.md: seed Tamdoma/tamdoma-framework#795 copied verbatim, including its operator decision, its observation of six live runs, and its "Reference implementation in Tamdoma/buffalo-exterminators" section (file tables, how to copy, fixtures, commands, open items). Working outcome (to be settled by this map): the website analytics apply runs as scripts ported from the Buffalo reference implementation, with publish and live readback, and the JSON import stays the opt-out.

## Locks

1. Seed decision #795, taken at import, never re-asked: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/forks/seed-795.md `## Taken`. Google API path is the default; the operator adds only `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN` to the project-root `.env`; JSON import stays the opt-out. Scripts make the API calls, publish and read the live version back; no agent-written API calls from markdown. The GA4 config tag moves off `gaawc`; the first live run goes to the client's real container, not a scratch container. Buffalo is the first live test and its repo is the reference implementation: copy or read its code, do not rewrite it. Not in scope: `connectors/gsc-api`. Done when: the framework ships the reference code (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean. A finding against this decision is only a fact with evidence and a concrete consequence if built as written; preference or doubt is not one.
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/forks/signposts.md `## Taken` and `## Needs`. 3a: a contract lives in one executable definition every side imports; prose points to it. 5a: proof by committed fixtures replayed by script; any paid re-record cut into its own leaf. 6a: new walks only, no migration, no change to the Buffalo site. N1 (Google keys plus a grant naming a real GTM container and GA4 property) is pending and holds only this chart's live proofs and handoff; charting runs. N2 (paid budgets) supplied: A sets bounds. Reading of "simplify": a check at the boundary of the step owning the rule that lets a later step, stored copy or rerun be deleted counts; a check added on top of an unchanged pipeline does not.
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially the recorded-output line, the machinery line and the live-run line.

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md. Skill: `.claude/skills/arch-create-analytics-config/` (SK). Also `_shared/subroutines/connectors/`, `_shared/subroutines/mapping/goal-to-gtm.md`, `_shared/libraries/`, `.claude/workflow/scripts/run-execute-branch-live.ts`, the three website blueprints under `.claude/workspaces/website/blueprints/`, `dev-build-astro/subroutines/analytics/gtm.md`, `dev-build-astro/kit/`. Framework drift since Buffalo's installed release: `git log --oneline 1533d719d7..HEAD -- .claude/skills/arch-create-analytics-config .claude/skills/_shared` shows at least 593e3dd820, 61d609e090, 49881652c5, b7ba8ff103, 02f43369cb (GA4 click bindings), 6d2f1f9286, d5898a9a53, 9f17d681a8 (open-event-items).
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Reference range `f772a0b07..12d61837f6e77a9597b144a3f5ca0b974e924cae` (182 files). No later Buffalo commit touches SK or `_shared/libraries/google-api`. The seed names `f187d5f13` for the last two live fixes.
- Do not read any `.env` file. Key presence is checked later by a names-only script.
- Google APIs the scripts call: Tag Manager API v2 and GA4 Admin API (developers.google.com). The scripts' own calls are listed in `SK/scripts/apply-gtm-api.ts` and `_shared/libraries/google-api/index.ts` at the reference commit.
- Open leaves (check collisions, do not re-chart): /home/ivan/Work/infra/tamdoma/framework/issues/open/. Related closed seeds named in the intake: #23, #20, #180, #296; open #745.

## Task

Write a proportional territory map for this chart only:

1. Port mechanics: for each file group in the seed's tables (new, changed, templates/docs/blueprints, removed, fixtures), whether the framework copy changed since 1533d719d7 and so needs a hunk merge rather than a whole copy. Name the files where framework drift and the Buffalo diff touch the same lines (real conflicts), with the framework commit. State whether the seed's "Commands" still exist on framework main (`bun run skills:typecheck`, `hooks:verify`, the self-tests, the named test files).
2. Scope: does "ships the reference code below" cover the whole range (templates, docs, blueprints, trims, removals) or the code tables only? What the framework's own drift (GA4 click bindings, open-event-items) adds that the reference never saw, and whether the ported code must accept it.
3. The live Done-when clause: what "a live apply on a real container publishes and reads back clean" requires given Buffalo's container already holds version 10 from the reference run. What the converge rule (`readback-only` / `published-existing` / build) does on a rerun of identical content, and whether a readback-only run satisfies "publishes". Who runs the live apply (a leaf seat via a script, no model) and which identity, container and property. Whether 6a ("no change to the Buffalo site") is touched by publishing to Buffalo's GTM container.
4. The seed's "Open items": which are inside this chart's outcome (for example the readback proving the event fires, not only the stored version; `outputs.json` not cleared on halt; stale text), which are separate destinations, and which are recorded only. Readback alone said matched on version 7 while the lead could never fire.
5. The material forks still open after the locks and signposts, each as one question with two or three options, what each removes, and what it could break or invite later. At least cover: whole-range port vs code tables only; the live target and how a no-op rerun is treated; whether a headless hit check becomes part of the apply's proof.
6. Removals with evidence nothing else in the framework still reads them (the removed subroutines and templates, prose the scripts now own).
7. Proof: which done-criteria are pure script (fixtures, self-tests, stateful fake), which need the live run, and whether anything needs a paid model call.
8. Pitfalls over the work's lifetime (a hunk merge that silently drops framework drift; a live publish that overwrites a client's hand edits; a retried POST creating duplicates; a fixture regenerated against the wrong shape; keys or tokens printed in logs) and what removes each.
9. A proposed leaf split by outcome with actual dependencies only, naming any wait on other charts' leaves.
10. Foreseeable operator-only needs not already in signposts `## Needs` (N1 covers the three keys, scopes and a named container and property grant).

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
