# Review A: homepage-art-fits-subject

- Base: `41a7a83323b7ba930c018283a0a77399501a8159`
- Reviewed head: `99be3eadec808bc0efc278de24d3cdf67d616251`
- Diff: `check-homepage-directions.ts`, `network-plan.md` rules 3 and 4, one `site-design.md` sentence, `homepage-directions.test.ts` (test commit `1fe066dbb3`).

## Verdict: ready

No Fix and no Nit.

## Criteria

1. Rule 3 names the subject sources (client `industry`, the site's `persona_angle` and `target_keywords`, overrides included), allows abstract geometry, and keeps the client/brand/business-name/domain ban word for word. Rule 4 moves variety to composition, typography, nav treatment, lockup, pinning and arrangements and bans borrowed themes. `site-design.md` carries the artwork sentence with the variety-reason clause, after the steering-inputs sentence. `site-design-repair.md`, the rendered review and `rendered-satellite-variety.md` are untouched (design exclusions hold). No shared constant, keyword list or motif-fit check was added. The model-choice reading is recorded in `plan.md` `## Implementation notes`. The motifs a real run picks stay unproven, as the brief states.
2. The exemption set is `client.industry` plus every `sites[].persona_angle`, `sites[].target_keywords[]` and `per_site_overrides[].overrides.target_keywords[]`, network-wide, tokenized as before. The denylist sources are unchanged. Proof: `homepage-directions.test.ts` `subject-word exemption`, red on the old exemption (`implementation/check-c2-red-current-1795572129431-1777353.log`, 0 pass 4 fail) and green on this head's content (`check-c2-subject-exemption-1795590545330-835179.log`, 4 pass). Planning also showed each source and the network-wide reach turning a case red when broken (plan.md red evidence).

## Realistic-source check

The schema (`satellite-network-config.schema.json`) types `persona_angle` as a string, both `target_keywords` as string arrays, and requires `overrides` on each override entry. So the new reads match real config shapes and `override.overrides` is never absent on a valid config.

Concrete scenario on a real fixture config (`test/fixture-network-bookstore/control/satellite-network-config.json`, client "Fern & Quill Books", industry "independent bookstores", site-1 keyword "used books portland"), base checker against head checker:

```
ok base exit=1
  site site-1 direction carries denied token "books"
ok head exit=0
brand base exit=1   (denied "fern", "quill")
brand head exit=1   (denied "fern", "quill")
```

`check review-a-bookstore-scenario: 0 .../implementation/check-review-a-bookstore-scenario-1795590734854-889768.log`. This is the #870 failure on a real config: "books" is the subject, but the old check refused it because it is in the client name and not in the industry token "bookstores". The head accepts it and still refuses the brand words.

## Verification evidence

- `akrogon verify` on `99be3eadec`: green (report).
- `design-instructions.test.ts` 21 pass, whole `homepage-directions.test.ts` 34 pass, `design-prep`/`log-outputs`/`homepage-chain-spine` 94 pass, `skills:typecheck` exit 0 (report logs). No rerun: no code change since, and no specific concern the scenario above did not settle.
- The second validator caller `design-prep.ts:507` passes the whole config, so the new fields reach it.

## Docs

No documented behavior changed. `SKILL.md:60-61` still says "industry-derived direction" and "from industry, direction and per-kind ideas", which stays true. No AREA.md is in the diff, and no AREA or README describes the denylist.

## Notes, not findings

- Rule 3 says an override's `target_keywords` is "included". No product consumer reads override `target_keywords` besides this checker (repo grep), so nothing defines replace-or-add semantics this wording could contradict.
- The design accepts that a subject word a business name shares (for example "family" in a persona angle and a business name) becomes allowed in a direction. Real fixture configs keep brand tokens ("fern", "quill", "cottonwood") apart from subject words.
