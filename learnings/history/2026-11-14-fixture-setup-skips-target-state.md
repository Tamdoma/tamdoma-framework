# A proof's setup can write a later phase's artifact and skip the brief's target state

## Case

predeploy-topic-stock-refresh, 2026-11-14. The brief targets network #583, which is paused before content-prep. The stock c1 proof hit `DIRECTION_MISSING` from the replan preview's content forecast. Test-Change 577bd0e008 then added `writeDirectionForSite` for every site, "as setupForecastNetwork does". That file is written by content prep, so the passing proof ran a network state the target network does not have.

## Evidence

- Red before the setup change: implementation/check-impl-stock-c1-1794614907507-2043659.log (`DIRECTION_MISSING ... site-1/04-content/editorial-direction.json` from `forecastContent`).
- Reproduction with no direction file, red on c71cbae206: check-repro-no-direction-red-1794618588571-3758184.log. Green after fix 5e3b883f74: check-repro-no-direction-green-1794618616763-3770216.log.

## Learning

When a proof fails on a missing artifact, check which phase writes that artifact before adding it to the setup. If the brief's target is paused before that phase, the failure is a product gap, and the fixture must stay without the artifact.
