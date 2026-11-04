# Brief: fixture-weave-recorder

## What

A recorder command, run with `--grant "<approved literal>"` as the homepage-chain recorder is (fixture README, Command inventory) (A,C), re-records named content units and, when named, the site's chrome unit (write-satellite-batch chrome units, SKILL.md:98) (A,B) of the checked-in satellite fixture network (.claude/workspaces/seo/satellite-network/test/fixture-network/) through real write-satellite-batch sessions, one batch per site, the way `record-satellite-write-stage.ts` records the Summit fixture: scratch consumer from committed HEAD, real prepare-briefs, real batch session on the model and effort the framework pins for write-satellite-batch, read at run time (operator, 2026-11-03), real finalize, the content-verify copy cycle (copy-verdict judgment session and at most one repair round, at the framework pins) and verify (A, proof 2026-11-03), recording written last with grant, cost, session and revision meta, scratch consumer and trust keys removed. Units not named keep their recorded bytes, and the weave manifest changes only in the named units' entries (A,C). The fixture README's command inventory lists the command.

## Why

The fixture's recorded content (`sites/*/04-content`) has no capture command (fixture README, Command inventory), so a change to a model-facing input can only be hand-patched today, which the recorded-output rule forbids. The about-identity-title leaf (Tamdoma/tamdoma-framework#537) changes the about briefs of all four fixture sites and needs this recorder.

## Done-criteria

1. Known-good case: re-recording one fixture site's about unit with unchanged inputs writes a recording whose meta names grant, session, cost, revision and date, leaves every other unit's and every other manifest entry's bytes unchanged, the real finalize accepts it, and the real verify reports no finding this run caused: a mechanical finding outside the named units must be in the verify baseline taken on the untouched fixture before any session, and a copy-review finding that cites no named page is carried because unnamed pages stay byte-unchanged (operator, 2026-11-03, design "Baseline diff" and "Only what we touched"); the whole spine is not required here because recorded-build still copies the old dist (A,B).
2. Deliberate break: a run whose `--grant` literal is missing or differs from the approval recorded for the recorder, or naming a unit that is neither a page in the site's sitemap nor its chrome unit, refuses before any session launches and leaves the fixture unchanged.
3. A failed session run removes its scratch consumer and trust keys and leaves the fixture unchanged.
