# Review A: satellite-photo-keep-guard

Base: bce7309df1aff2ff5d0820e3bb148f1d16939a59. Reviewed head:
43bf9628937792983224d30849c24b8cb5f9a3d8. Verdict: **ready**.

`debate: no` — no positions or rebuttals expected or present.

## Judged against plan/design/brief

- D1–D5 implemented as planned: `INLINE_TARGET_RE` exported once in
  `photo-image.ts` (render-page.ts untouched), `readExistingPhotos`
  dedupes the keep parse and feeds the guard, the keep-only guard sits
  after the done-omission pre-pass and before `buildPhotosDoc`, so a
  refusal leaves every `photos.json` byte-identical.
- `PHOTO_BODY_CHANGED` carries `siteId` = first violating site and the
  message lists every `site <id> page <url_path>` pair plus the literal
  `--reply done --placements` route — matches the brief's naming
  requirement and the site-dist halt style.
- Design open questions resolved as recorded: empty-set rule unchanged
  (missing/unparseable `photos.json` holds no entries, guard cannot
  fire); hash rewrite retained for non-inline placements.
- Exclusions held: `render-page.ts`, `site-dist.ts`, frozen bundles,
  U1 validators and `done`/`skip` replies untouched.
- Malformed-entry inputs can't crash the guard (regex coercion on a
  non-string target) and still halt downstream in `buildPhotosDoc` —
  same as base.

## Criteria ↔ tests

- C1/C2/C4 halt legs shown red on base (`error: expected halt`,
  `check-keep-guard-red-1792741756966-1998258.log`), green on head
  (`check-keep-guard-1792742003950-2232127.log`, 8/8). Byte-identity
  asserted over all four fixture sites including absent files.
- C3 both legs green (preserved behavior), including the non-inline
  re-record over a changed body — the criterion's second half.
- Build leg keeps the real `renderSites` `PHOTO_PLACEMENT_STALE`
  consumer proof with recovery through `done --placements`.
- `Test-Change:` trailer present and accurate for the only changed
  test file.

## Docs/index

No AREA.md in the diff. The changed behavior's doc pages were opened:
`photo-gate.md` step 6 and its halts list, runbook :66 and :110 all
carry the new rule; the rework table row still routes to the same
phase (the reply differs, the destination does not). Header comment
updated in step 6 wording consistent with the file. No documented
behavior left stale.

## Checks / receipts

`akrogon verify` on head → `verify cheap: 0`
(`implementation/check-cheap-1792742038911-2236143.log`), receipt
`verify leaf 43bf96289…: green`. `merge_checks` correctly deferred to
merge. Report covers files, commands, proofs, base/head and records no
unverified criteria.

## Findings

None. No Fixes, no Nits, no operator actions.
