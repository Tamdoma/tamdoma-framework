# Review A: template-files-are-stems

Base: `9c9a9f63d7109ee40fedd2ba5fa72f1d278fcd01`. Reviewed head: `a864344a344d16a6e401a51ebb5bb2bca7d56409`.
Scope of diff: `family-membership.ts` (+137), `family-resolver.test.ts` (+334), new committed fixture `wireframes/stem-set/` (6 files). 8 files, all inside the plan's owned surface.

## Evidence

- `akrogon verify` receipt green on head `a864344a3` (`check cheap: 0`, `implementation/check-cheap-…4108766.log`).
- `check family-resolver: 0` 31/31 at head; `check family-suites: 0` 43/43; `check build-routes: 0` 10/10.
- Red evidence at planning: `family-resolver-pre` (9 rule cases red on pre-change code), `family-resolver-break2` (2 parity cases red under the writer-mode R1 break, reverted).
- Own probes: check on recorded `design-compose-batch` compositions dir without embedded manifest → exit 0, unchanged output (criterion 6 live). Recorded planner manifest copied into the dir → sorted `AssignmentError[]` carrying `WIREFRAME_PATH_INVALID` naming the declared `/.temp/...` path, resolved through `resolveRepoPathField` — confirms the repo-rooted path branch end to end.

## Criterion coverage

- C1: `manifest + one file per stem` asserts byte-equal stdout to the manifest-less run; claimed stem-named and type-named (`location`/`SERVICE-LOCATION`) files pass. Shown red under R1.
- C2: `STEM_IN_TWO_TEMPLATES` detail names `service-location.json service-location-7.json` and the stem; `TEMPLATE_KEY_NOT_STEM` on the single `service-location-7.json` names key + stem. The unclaimed-file rule follows the manifest's own `path` claim (plan D6): the split files are not claimed, so `key === stem` is required; the recorded manifests confirm `unit_id`/`path`/`templateType` naming agree, so the owner-join matches Step 2b's kept naming where the planner ran.
- C3: `FAMILY_SPLIT_STEMS` on `service` names both stems; members' routes are the writer census routes as the brief names.
- C4: `MEMBER_NO_STEM` for `route: null` (detail `census route null`) and for `ROUTE_STEM_MISSING` (detail names member + route + reader message).
- C5: form refusal `WIREFRAME_PATH_INVALID` per declaring unit naming the `wireframe_path`; `WIREFRAME_ROOTS_DISAGREE` names both resolved roots; unreadable root per-unit naming the `wireframe_path` — proven live in the probe above.
- C6: missing-manifest dir and all-null manifest produce identical output (existing 22 tests unchanged + parity tests); census mode never opens the manifest (malformed-manifest case).

## Judged defects

None found. Specifically audited:

- Census mode reads no manifest (gate built only in the writer branch); flag validation order and usage exit-2 unchanged.
- `resolveFamilies` in-process callers (`image-slot-assignment`) pass no `stemGate`/`manifestErrors` and behave exactly as before — matches the design's check-only scope.
- `EMPTY_FAMILY`, `FAMILY_MEMBER_NO_WRITER_PAGE` and `FAMILY_SPLIT_STEMS` templates contribute no stem entry, so a spanning file cannot register in `STEM_IN_TWO_TEMPLATES` — consistent with the plan.
- `TEMPLATE_KEY_NOT_STEM` claim match is path-equality on `templates/<key>.json`; a planner-written unit always claims its own file, so a legitimate Step-2b naming (unsplit type name or split stem name) never trips the rule.
- Every refusal keeps the sorted `AssignmentError[]` + exit-1 contract; `parseErrors` shape holds.
- `resolve()` on the resolved root prevents `..`-aliased roots from comparing distinct.
- `Test-Change` trailers on `9dfd7b0b`, `12939a9b`, `84ebee176` cite criteria honestly — both corrections are genuine fixes of cases that could not fail for the intended reason (verified by reading them; the corrections are themselves proven by the now-red pre-change and now-green head runs).

Docs: no documented behavior changed — no new flags, no prose contract altered; the header comment inside `family-membership.ts` documents the gate. No `AREA.md` in the diff.

## Nits

- N1: `stemGateOf` catches any throwable from `readWireframes` and labels it `WIREFRAME_PATH_INVALID` (`<path> … names a root holding no readable wireframe set: <message>`). A `TypeError` from a `wireframe.ts` bug would be reported as an input problem and routed to `planner`. Deferred: `readWireframes` is exercised through the whole suite; a real library bug surfaces identically as exit 1, only mislabeled. A narrow catch (`WireframeError`/`ENOENT`) would promote this if wireframe errors grow non-`WireframeError` throws.
- N2: `MEMBER_NO_STEM` uses producer `composer` for both refusal causes; for `route === null` the defective record is the writer manifest (a writer-side missing route), so the halt routes to the wrong producer for that sub-case. Deferred: the criterion names only member + route, the detail carries the full diagnosis, and the producer taxonomy has no closer value than `composer` for a composition-pages[]-driven check; a producer fix would need the route to come from elsewhere anyway.

## Verdict

`nits` — all six done-criteria proven at the CLI boundary on the reviewed head, `checks` green receipt present, no Fixes and no operator actions.
