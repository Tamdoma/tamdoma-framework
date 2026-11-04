# Map C: site-identity

All evidence tier "code/file read" or "grep", read 2026-11-01. No suite was run.

## F1. Main fixture network: keep names or accept title names

Pick: leave the fixture control config untouched. All four titles pass the persona rule `generate-persona.ts:184`, so names become the titles with zero config edit. Cost: recorded artifacts go stale (below); the leaf must first run `test:satellite-fixture-network` to learn which checks turn red before requesting any paid re-record.

Rejected: pin `business_name_override`, or set `working_title`, to today's drawn names. Either edit changes `config_hash` (`init.ts:128`), the draw seed (`site-draws.ts:468-473`), so cells, sitemaps and dilutors all redraw and recorded content keyed to old slugs breaks far worse. Pinning by override also never exercises the new default, which is what the leaf must prove end to end. Title names leave that proof hole filled only at plan level (item 3).

What changes under the pick, by regeneration kind:

1. Deterministic, free: persona, schema, sitemap home title (`network-plan.ts:938`), tokens, logos. Real steps in the runner (fixture README step table), regenerated each run.
2. Deterministic test edits: `phases/pools-test.ts:66-76` (C4) asserts a drawn name carries a frozen name-topics word. Site-2's title has none of Pipe/Drain/Flow/... (`00-network/pool-observations.json` name_topics), so C4 turns red inside the cheap check (runner imports phases, `run-fixture-network.ts:1688`). Its premise is false for a title name; update it to skip default-named sites. Also `network-plan.test.ts:959` asserts a no-override site "keeps its generated name".
3. Model-recorded: `sites/site-*/04-content/chrome.json` (only 04-content file carrying old names). External-recorded: `07-build/dist` (86 files). The recorded-output rule (standing-design.md, Standing design lines) says a changed model-facing input invalidates a recording: re-recorded never hand-patched, fresh calls only under a grant. But no audit script reads `business_name` (grep: zero hits) and the runner copies weave and dist without comparing names, so these may pass silently inconsistent. Do not pay for a re-weave in this leaf; name the hole.

Homepage chain: untouched. Chain steps copy the committed seed personas; no init or plan runs on it, and the s1 `home-display.json` recording contains no business name. Only a seed regen by the PROVENANCE.md recipe would produce title names, moving audit-evidence keys and invalidating the G23 paid recording (grant consumed, `recordings/s1-display-copy/meta.json`). Nothing here needs one. Bookstore: untouched; its test asserts cells and identities only, never calls init (`fixture-network-bookstore.test.ts:109-160`).

## F2. Tests whose titles fail the persona rule

`"site-1 Fixture"` fails `^[A-Z]` at `generate-persona.ts:184`. Files with that pattern that call real init or plan (grep counts): `arch-plan-satellite-network/test/init.test.ts:38` (' Fixture Guide', runInit x24), `network-plan.test.ts:60` (runPlan x79), `one-client-link-e2e-runner.ts:137` (' fixture site'), `appended-page-records-e2e.test.ts` (verify its base config). These start failing at init. Pick: capitalize those titles to valid distinct names; relationship-style assertions (distinct names, home title equals name) survive. Rejected: a test exemption in init. Files with failing titles that never call init, plan or preview are unaffected (render, audit, gate, discard, deploy and rendered-pairs fixtures). Leave them; touching them reseeds their fixtures for no gain.

## F3. Where the default sits in the preview (defect in the easy implementation)

Pick: carry `working_title` as its own EffectiveSite field; allocation order kept, override, valid title, drawn; a title passes the same `clashingReserved` check as an override (`site-draws.ts:744-750`) and joins `reservedNames` only when allocated (`:797`), never pre-seeded for peer or kept sites (`:632-643`). Without the clash check, similar operator titles lose sibling-distinctness.

Rejected, with defect evidence: folding the title into `business_name_override` inside `effectivePreviewSite`. The kept-persona scan then compares the title against every recorded persona name and halts `PLAN_KEPT_OVERRIDE_MISMATCH` (`site-draws.ts:551-557`; same check `network-plan.ts:688-690`) for every already-planned network, and `generate-persona.ts:321` halts when `business_name` disagrees with the override. That breaks the lock's "already-planned networks keep recorded names".

Init refusal placement: on the fresh path only, next to the deferred-domain loop (`init.ts:181`), before `hostingLedger.assign` (`init.ts:212`) writes anything. The existing-ledger branch returns early; refusing there would strand pre-change ledgers the lock protects.

## F4. Invalid-title fallback key

Pick: fall back to the drawn name only for a site with a recorded persona or snapshot; a site with neither fails the preview naming the title. Init cannot police sites added later: once update cycles exist it returns without the hash guard, so a new site with a bad title reaches the preview, and a pure validity key silently recreates #512 for it. Cost: reuse the kept-site test the preview already computes. Either way the result needs a reason field for the lock's plan-log line, and ledger-less preview consumers (`build-pools.ts:824`, `dilutor-fit.ts:111`) must not turn a title problem into a pool failure.

## Pitfalls

P1. Fixture passes with persona/chrome/dist name disagreement (F1). Removed only by a name-consistency check at the real boundary, which is new scope; until then the leaf report must state it.
P2. Title length cap is 64 chars total and the class excludes colons and accented letters (`generate-persona.ts:184`); existing operator configs may hold longer titles. Removed by the lock's fallback plus the init error naming the rule.
P3. Duplicate or clashing titles across sites are only caught at plan. Removed by F3's clash check; an init-time duplicate check is optional.
P4. Name pools become fallback-only. Do not delete them; invalid-title and pre-change paths still draw.

## Question the brief does not ask

Q1. Should init also refuse two sites with the same working_title, since that is now a guaranteed plan failure the operator could learn about one phase earlier at near-zero cost?
