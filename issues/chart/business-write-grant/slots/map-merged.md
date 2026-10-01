# business-write-grant map, merged A+B

Sources: slots/map-B.md, A verification on main 499729fb2, 2026-10-01. A read B's map before mapping, so A's part is verification plus one addition, not a blind map.

## F1 · Today's rule (B, A verified)
- Business root is global across workspaces (`paths.ts:48-60`). Write/Edit under it are denied only when the selected workspace's actor resolves to `user`. Unavailable, null, system or skill actor are allowed (`validate-orchestrator-work.ts:115-127`, A read).
- Bash does not use this rule. Recognized redirection and copy into business classify as allowed in every phase (B measured the classifier, no execution) (`classify-spec-bash-mutation.ts:804-811,1026-1064`).
- Parking the sentinel is not an authorization record and changes which workspace state every rule reads (`paths.ts:159-184`) (B).

## F2 · Default deny breaks documented writers (B, A verified)
- `journey-strategy-buildout` distill writes nine files to `.spec/shared/business/strategy/` after info-gathering, and its contributions feed that path to information-architecture, wireframing and SEO (`extension.yaml:3,12-25`; `distill-business-strategy.md:20-22`, A read).
- `dev-build-astro` auto media mode writes `/.spec/shared/business/media/media-manifest.json` (`media-asset-integration.md:123`, A read).
- Team CSV parser example output under business/team (`parse-team-csv.md:32-41`) (B).
- Blueprint assigns business template creation to the orchestrator at project-init (`local-business-website.md:11-18`) (B).

## F3 · Grant origin (B)
UserPromptSubmit sees submitted prompt text before the model. Ordinary checkpoint replies match the whole prompt (`userprompt-controls.ts:87-99`), but the override regexes match embedded lines (`:154-176`), so copying those makes a weak grant parser (B rebuttal F1). Hook state under the workspace orchestrator directory is agent-writable, so a grant flag there is forgeable unless the design prevents it (`validate-orchestrator-work.ts:297-310`).

## Forks, in order (A,B)
1. **owners**: how default deny coexists with generated business artifacts. B recommends moving generated outputs out of the business root so the folder means "operator-owned facts". Alternatives: named producer exceptions (reopens "every phase"), or keep denial and the operator does those later writes by hand, losing automation (B rebuttal F2).
2. **grant**: what creates a grant and proves operator origin. B recommends a whole-prompt UserPromptSubmit control. A adds an option: a sanctioned transfer step (a skill that moves from-client material into the structured files) entered by that control, instead of an open write window.
3. **scope**: which paths and operations a grant covers (B: selected destinations, Write/Edit, main session; from-client read-only; binary photo copy needs its own answer).
4. **lifetime**: one turn bound to session and workspace/phase (B), versus begin/end, versus park/restore (rejected direction in #106).

## Pitfalls (B)
R1 Bash bypass. R2 path aliases and symlinks. R3 checkpoint APPROVE is not a business grant. R4 shared root across workspaces, fail-closed on unavailable context. R5 existing tests expecting system-phase business writes to pass must change (`user-phase-gate.test.ts:194-218`).
