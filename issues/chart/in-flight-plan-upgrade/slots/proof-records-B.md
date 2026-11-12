# Free observations B

The real opener reached withdrawal-only and pending-choice states, including
a sibling with no idea. An applied replacement was not reached. The real
plan command refused this fixture before writing any site file.

All executions used local user `ivan`, Bun 1.4.4, and HEAD
`cd21483bd5e9c9affb12f3e38b39662bf426ef69`.
HEAD was read before the work, after each first-run command, and after the
verification run. It stayed the same.

No ledger row was written by the observation harness. Records came from
the committed fixture, the real opener, the real planner, or the existing
deploy test helper explicitly permitted by the brief.
No init, model, network, deploy, release or git-write command ran.

Paths used below:

- Repo: `/home/ivan/Work/infra/tamdoma/framework`.
- Seed: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed`.
- First temp root: `/tmp/proof-records-B-ej3gh4y4`.
- Verification root: `/tmp/proof-records-B-verify-he89dd40`.
- Network: `homepage-chain-2026-q4`.

Both copies kept the seed config, ledger, personas and site files unchanged
during setup. Python copied `control`, `00-network` and `sites/site-*` into
the standard control/artifact layout. A `.claude` symlink provided read-only
access to repo assets. No sandbox config or seed/hash calibration was used.

## O1. Real early repair records

operation: Run the actual predeploy opener before and after rebinding the
committed fit rows. Observe withdrawal-only, pending choice and empty sibling.

command: The following opener command ran twice on each copy:

```sh
bun /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts homepage-chain-2026-q4 https://webstore.ansi.org/standards/nsf/nsfansi612010
```

Between those calls, this exact command ran on the verification copy:

```sh
bun /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --freeze --network-config /tmp/proof-records-B-verify-he89dd40/work/.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4/satellite-network-config.json --output-dir /tmp/proof-records-B-verify-he89dd40/work/seo/satellite-network/homepage-chain-2026-q4/00-network --pages recorded --judgments /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/dilutor-eligibility.json --now 2026-11-11T14:00:00.000Z
```

inputs: Committed homepage-chain seed. The copied ledger already has a
completed `network-plan` entry dated `2026-05-10T12:00:00.000Z`.
The first copy used `CLAUDE_PROJECT_DIR=/tmp/proof-records-B-ej3gh4y4/work`
and `TAMDOMA_TEST_SPEC_ROOT=/tmp/proof-records-B-ej3gh4y4/work/.spec`.
Verification used the same suffixes under its own root.
`TMPDIR` was the respective temp root. The commands ran from the repo root.
The opener used the real UTC clock, without an injected clock.
The freeze command read the committed eligibility file's existing `pages`
as its judgments input. It did not invent new judgments or fetch sources.

identity: Local user `ivan`. No credential used.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`; Bun 1.4.4.

date: First run 2026-11-11 14:13:46–14:13:47 UTC.
Verification 2026-11-11 14:15:07 UTC.

result: First opener exited 1 with
`HALT: PLAN_FIT_STALE: homepage-chain-2026-q4/dilutor-eligibility.json: config differs`.
It nevertheless committed the withdrawal. Only copied `control/ledger.json`
changed. No cycle or choice file was created.

Verification withdrawal fields:

```text
withdrawn_dilutors[0].url = https://webstore.ansi.org/standards/nsf/nsfansi612010
withdrawn_dilutors[0].withdrawn_at = 2026-11-11T14:15:07.392Z
withdrawn_dilutors[0].cycle_id = null
```

The freeze command exited 0. It rewrote only the sandbox fit artifact.
The second opener exited 0 and created a cycle. Its receipt named only
site-1 as receiving a repair idea. Again only the ledger changed.

Verification cycle fields:

```text
update_cycles[0].cycle_id = predeploy-dilutor-swap-20261111T141507Z
update_cycles[0].opened_at = 2026-11-11T14:15:07.730Z
update_cycles[0].gate_intent = null

update_cycles[0].sites[0].site_id = site-2
update_cycles[0].sites[0].state = open
update_cycles[0].sites[0].baseline = none
update_cycles[0].sites[0].ideas = []

update_cycles[0].sites[1].site_id = site-1
update_cycles[0].sites[1].state = open
update_cycles[0].sites[1].baseline = none
```

Neither site entry contains `baseline_revision` or
`baseline_dist_tree_hash`. Both have this `suggestions_sha256`:
`06d1ae8ca22e742d39fa0d3520724fe03526f9dd103d026a8e03151df4c6bf17`.

The entry at `update_cycles[0].sites[1].ideas[0]` contains:

```text
idea.kind = dilutor_refresh
idea.idea_id = site-dilutor-862f6a04
idea.replace_url = https://webstore.ansi.org/standards/nsf/nsfansi612010
idea.slugs = [home, awards-and-recognition]
idea.candidate_urls = 215 candidates
idea.candidate_urls[0] = https://www.nsf.org/knowledge-library/understanding-north-american-plumbing-codes
outcome.status = pending
planned_slug = null
```

There is no chosen replacement. Candidates are not choices.
No `update-choices` file exists anywhere in the copied artifact tree.
Site-2 is the observed sibling with an open no-baseline entry and no idea.
The first copy reached the same arrangement under cycle
`predeploy-dilutor-swap-20261111T141347Z`.

cleanup: Python `shutil.rmtree` removed each entire temp root in `finally`.
`Path.exists()` returned false for both roots after deletion.

limits: Re-freezing committed judgments proves the local record mechanics,
not fresh model judgment of those URLs against today's config. The first
opener failure is not a passing baseline. No chosen/applied state was
manufactured to get past the next required judgment.

## O2. Withdrawal identity from the ledger alone

operation: Read the actual ledger after withdrawal, after opening the cycle,
and after the failed plan run. No record mutation in this observation.

command: `python -` was the verification harness invocation. Its `state`
reader used `json.loads((control / 'ledger.json').read_text())` and projected
`withdrawn_dilutors`, cycle/site/idea fields and the last plan entry.
It ran as `state('withdrawal_only')`, `state('open_choice')` and
`state('after_plan')` in the same invocation as O1/O3.

inputs: Verification copy and environment from O1. Python read the ledger
directly, without consulting bodies to recover the withdrawn URL.

identity: Local user `ivan`. No credential used.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`; Python harness,
repo records produced by Bun 1.4.4 commands.

date: 2026-11-11 14:15:07–14:15:08 UTC.

result: **Yes for every reached state.** The independent identity is at
`withdrawn_dilutors[0].url`. It persists after the opener's fit refusal,
after cycle creation, and after the planner's refusal.
The pending idea also holds it at
`update_cycles[0].sites[1].ideas[0].idea.replace_url`.
Site-2's empty idea list contains no URL, but the network withdrawal still
identifies it without reading any site file.

The withdrawal's `cycle_id` stays null even after the later cycle is created.
It is not necessary or correct to join this withdrawal to the new cycle id
to recover its URL. A full replan can read the top-level withdrawal list
while dropping `update_cycles`. That is an available input, not proof that
today's fresh allocator already excludes it.

An applied state was not reached, so persistence in that state was not
measured here. No claim about it relies on a hand-made applied outcome.

cleanup: Both O1 roots were deleted and their absence checked with
`Path.exists()`. The readers created no records or separate artifacts.

limits: This proves that the URL is available in this real ledger.
It does not prove exclusion by the future shared full-plan calculation.

## O3. Today's plan command on the real open cycle

operation: Run the planner against the cycle made by the real opener.
Compare SHA-256 maps of every file under copied control and artifact roots.

command: Exact verification invocation:

```sh
bun /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config /tmp/proof-records-B-verify-he89dd40/work/.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4/satellite-network-config.json --control-root /tmp/proof-records-B-verify-he89dd40/work/.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4 --artifact-root /tmp/proof-records-B-verify-he89dd40/work/seo/satellite-network/homepage-chain-2026-q4 --now 2026-11-11T14:01:00.000Z
```

inputs: O1's open-choice state, original seed config/personas, frozen recorded
fit rows. Environment as O1. The explicit planner clock is the value above.
The first copy used identical arguments with its own temp-root prefix.

identity: Local user `ivan`. No credential used.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`; Bun 1.4.4.

date: 2026-11-11 14:13:47 UTC, repeated at 14:15:08 UTC.

result: Exit 1 on both copies:

```text
HALT: PLAN_UPDATE_INPUT_REFUSED: site-2: persona: recorded 90485e8472d853c8 != f53e1a146f9c44df
```

The real `affectedSites` result was `[site-2, site-1]` in config order.
Thus the sibling with no idea is an update target too, because the opener
made its cycle entry open. The run reached the update input guard and
refused site-2 before publishing any plan files.

Only `control/ledger.json` changed. No file was added or removed, including
temp files. All site and shared artifact bytes stayed equal.
The new `phase_log` entry has:

```text
phase = network-plan
site_id = site-2
status = failed
started_at = completed_at = 2026-11-11T14:01:00.000Z
input_hash = a921cec11ce5e7c56e126abb4c106d910d27f5c0f188480896572cc6e1751680
output_hash = empty string
deliverables = []
error = the refusal printed above
```

The cycle, pending idea and independent withdrawal were unchanged.
The old completed plan entry remains historical evidence of the fixture's
finished plan. This run added no completed plan entry.

cleanup: Both temp roots and their ledger/artifact copies were deleted in
`finally`, followed by an absence check.

limits: This is a measured failure, not a passing whole-route replan.
It does not establish which site files a successful update would rewrite.
The guard must not be bypassed by editing a ledger/persona to claim success.

## O4. Not-live evidence from the real reached states

operation: Invoke the actual `deployedSiteIds` and `affectedSites` helpers,
and check each configured site's pending-deploy path.

command: Exact final verification command:

```sh
bun /tmp/proof-records-B-verify-he89dd40/evidence.ts
```

The deleted local reader imported `lib/network-paths.ts`,
`lib/deployed-set.ts` and `lib/update-cycle.ts` from the repo.
It read the config and ledger at the resolved paths, called
`deployedSiteIds(id, config, ledger)` and `affectedSites(ledger, config)`,
then used `existsSync` on each
`<networkArtifactRoot>/<site_id>/09-deploy/deploy_pending.json`.
The first run used `bun /tmp/proof-records-B-ej3gh4y4/inspect.ts` for the
same evidence before opening, after the initial refusal, after opening,
and after the planner refusal.

inputs: O1/O3 copies and environment.
Reader inputs `PROBE_REPO=/home/ivan/Work/infra/tamdoma/framework` and
`PROBE_NETWORK=homepage-chain-2026-q4`.

identity: Local user `ivan`. No credential used.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`; Bun 1.4.4.

date: 2026-11-11 14:13:46–14:13:47 UTC and 14:15:08 UTC.

result: `deployedSiteIds` returned the empty set in all inspected states.
Both site-2 and site-1 pending paths returned false.
The final verification output was:

```json
{"deployed":[],"affected":["site-2","site-1"],"pending":[{"site_id":"site-2","exists":false},{"site_id":"site-1","exists":false}]}
```

cleanup: Reader scripts and all copies were inside the deleted roots.
Absence was checked after deletion.

limits: Local historical evidence only. No remote deployment status was
queried, and none is claimed for a customer network.

## O5. Opposite evidence from the existing deploy fixture helper

operation: Use the repo's deploy test helper to seed one completed deploy
entry, then call `deployedSiteIds`. Do not run the deploy function.

command: Exact invocation:

```sh
bun test /tmp/proof-records-B-ej3gh4y4/opposite.test.ts --timeout 30000
```

The local test imported
`.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts`
and called its actual `setupNetwork('proof-records-B', specs)` with:

```json
[
  {"siteId":"site-1","state":"live","domainStatus":"configured","deployedVersionId":"11111111-1111-4111-8111-111111111111"},
  {"siteId":"site-2","state":"domain_ready","domainStatus":"planned","deployedVersionId":null}
]
```

It then read the helper's config/ledger and invoked the actual
`deployedSiteIds(NETWORK_ID, config, ledger)`.

inputs: Existing committed helper, which reads the committed base fixture
config. Its generated root was
`/tmp/proof-records-B-ej3gh4y4/network-deploy-tests-proof-records-B-Uz9Lpj`.
`TMPDIR=/tmp/proof-records-B-ej3gh4y4` kept that root inside the probe.
The reader set `TAMDOMA_TEST_SPEC_ROOT` to the helper's returned `.spec` root.
Helper record clock: `2026-05-09T00:00:00.000Z`.

identity: Local user `ivan`. No credential used. The version id is fixture
data, not a response from a deployment service.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`; Bun 1.4.4.

date: 2026-11-11 14:13:47 UTC.

result: Test passed. `deployedSiteIds` returned `[site-1]`.
The helper itself created `phase_log[1]` with `phase='09-deploy'`,
`site_id='site-1'`, `status='completed'`, and output hash
`48f7fe6a785450f977c8c95b8196c3654c00b5fa5dc122b68ded19fa4fca30c1`.
Its deliverable names the helper-created
`network/site-1/09-deploy/deploy_log.json`.
Site-2 had no completed deploy entry. Neither site had a pending receipt.
The helper's offline-call log was empty. No deploy runner was called.

cleanup: The local test explicitly removed the helper root with
`rm(root, {recursive:true, force:true})` in `finally` and logged
`exists:false`. The helper's own cleanup hook also checked absence.
Python then removed the enclosing root and checked its absence.

limits: This proves the historical ledger-entry branch on an existing
repo-generated test fixture. It is not proof of a real deployment or of
pending-attempt reconciliation. The helper creates mock deploy artifacts
locally, as allowed by observation 5.

## O6. Existing renderer release and adoption steps, read-only

operation: Read the freeze script, version resolver, CLI consumer, upgrade
writer and named documentation sections. No release/adoption command ran.

command: Source reads included the exact command
`cat .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`.
Python named-section reads covered `runbook.md` `## Rework` and
`dev-render-satellite/subroutines/phases/run.md` `## Procedure`.
Python source extraction read `resolveRendererVersion` and the
`const upgradeFilePath` block of `design-prep.ts`.

inputs: Repo source and documentation only. No handoff, pin or release input
was written. The source `RENDERER_VERSION` is `1.16.0` at this HEAD.

identity: Local user `ivan`. No credential used.

version: HEAD `cd21483bd5e9c9affb12f3e38b39662bf426ef69`.
Bun 1.4.4 was observed for the probes, not used to execute release/adoption.

date: 2026-11-11. Source inspected before and after the 14:13–14:15 UTC probes.

result: The freeze entry is:

```sh
# Reference only. NOT RUN.
bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
```

Its documentation is the script's opening comment. It consumes
`RENDERER_VERSION` from `render-sites.ts`, bundles `render-bundle-entry.ts`
into `renderers/<version>/render.js`, copies runtime assets, writes closure
hashes and tested Bun runtimes, and invokes
`test/record-expectations.ts --record <version>` when expectations are absent.
It refuses an existing frozen bundle with RENDERER_VERSION_FROZEN, so a new
release needs a new source version. Old bundles are not overwritten.
No separate freeze instructions were found in the renderer Markdown files,
satellite runbook or `docs` Markdown search.

Adoption uses the existing JSON intent:

```json
{"to_version":"<released-version>","site_ids":["site-1"]}
```

The build entry consumes that file with:

```sh
# Reference only. NOT RUN.
bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network <network_id> --upgrade <network_root>/00-network/renderer-upgrade.json
```

`run-sites.ts` passes it as `renderer_upgrade` to `renderSites`.
`resolveRendererVersion` selects the explicit target for listed sites,
otherwise retains `07-build/build-record.json.renderer_version`, otherwise
uses the current source version. A rebuild alone does not move an old pin.
A successful audited build writes the new renderer version into its build
record. The photo gate also accepts the upgrade file.

Documentation locations:

- `.claude/workspaces/seo/satellite-network/runbook.md`, `## Rework`:
  `renderer_upgrade_path`, JSON shape and `run-sites.ts --upgrade` adoption.
- `.claude/skills/dev-render-satellite/subroutines/phases/run.md`,
  `## Procedure`: actual build CLI and optional upgrade argument.
- `.claude/skills/dev-render-satellite/SKILL.md`, `## Input`:
  optional `renderer_upgrade_path` handoff input.

There is also an existing automatic intent writer in
`design-satellite-homepage/scripts/design-prep.ts`.
At this HEAD it lists configured sites with a saved package or an emitted
design unit, an existing build record, and a recorded version below the
current `RENDERER_VERSION`. It writes
`00-network/renderer-upgrade.json` with that target and those site ids.
It can retain an upgrade candidate on a zero-unit prep rerun.
This is broader than only admitting pins below the package floor.

cleanup: No release/adoption artifacts were created. The read commands
created no temporary source copy. O1/O5 probe roots were already deleted.

limits: Read-only inspection. No new renderer freeze, expectation recording,
upgrade intent, rebuild or adoption was executed or proven here.

## Applied-choice boundary and findings

- **F1. Applied choice remains unproven.** The committed fixture search found
  no `update-choices` file to replay. The actual
  `write-satellite-content/subroutines/units/dilutor-choice.md` unit requires
  a judgment across the supplied source bodies and writes
  `04-content/update-choices/<cycle_id>/<idea_id>.json`.
  Its `dilutor_url` is the chosen candidate or null.
  I stopped before that model judgment and did not invent a choice file.
  Source `finalize-network.ts::resolveCycleSite` resolves that choice and
  can record `outcome.status='applied'`, `outcome.slugs` and
  `outcome.dilutor_url`. `update-units.ts::resolveDilutorEntry` reads it.
  The planner consumes applied swaps, rather than choosing a pending
  candidate on its own. These are source findings, not an observed applied
  outcome or a successful applied-swap plan run.
- **F2. Withdrawal survives an opener error without a cycle.** Its URL is
  in the top-level list before the stale-fit refusal. Dropping early cycles
  must preserve that list independently of a cycle-id join.
- **F3. The real pending state exposes an earlier blocker than my calibrated
  probes.** The unchanged committed seed refuses the no-idea sibling's
  recorded persona on the update path. The work order cannot cite this run
  as a passing baseline or a successful repair replay.
- **F4. Renderer adoption documentation and source differ in reach.** The
  runbook describes design upgrades below a floor. Current design-prep
  code admits eligible packages below the current renderer version.
  The address work must account for this existing path rather than claim
  that no automatic intent writer exists.
