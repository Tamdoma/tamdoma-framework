# Intake: factory-update-fixture

## Scope

Destination: framework (registered key `framework`). Proposed grouping at open 2026-11-24 (A): #864, grouped by shared mechanism; the map may change the split. Goal: test:factory-update passes in a consumer that has fetched the framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#864
- Operator: door message 2026-11-24 "We'll chart them" (the seeds #864-#871 listed by A), then "Ok, I'm back, do it." and "and restart the two consultants in this tab. The panes are still there."

## Source: Tamdoma/tamdoma-framework#864

# test:factory-update project-wrangler fixture fails in a consumer that has fetched the framework: OLD_BASE exists locally but is not on the consumer's first-parent history

Source: Tamdoma/tamdoma-framework#864
URL: https://github.com/Tamdoma/tamdoma-framework/issues/864

Origin repo: MDConsultingNY/mdconsultingny

Unverified intake.

## Observation

After updating to release 099c88139d6e1fb9d0b62fa9a162799350976e96, `bun run test:factory-update`, run alone with no disk quota errors, fails one fixture:

```
Error: update run failed: exit=1 out=Genesis 5234db4668636cd438d31e14199d17a2cd65e601 is not on the first-parent release chain of 37efd228e04980bc2bcb84f4562fdfbc070d6a98
    at .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts:102:13
FAIL project-wrangler.fixtures.ts
```

## Location

`.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` and `requirePinned` in `.claude/skills/admin-factory-update/test/fixture-harness.ts:441`.

## Reproduction

In a consumer with `tamdomasource/main` fetched, run `bun run test:factory-update`. This failure was seen once. Two other runs did not reach a clear result: one hit the disk quota and one was a full verify under heavy load.

## Expected behavior

Not provided

## Urgency

Low. The suite and `framework:verify` exit 1 in this consumer. The real update to 099c8813 exited 0. Known workaround: none.

## Suspected cause

The fixture clones the consumer's HEAD and uses OLD_BASE 5234db46 as genesis. `requirePinned` checks only that the commit object exists. Here it does, through the fetched `tamdomasource/main`, so the fixture runs instead of skipping. OLD_BASE is on the first-parent history of `tamdomasource/main`, but it is not an ancestor of this consumer's HEAD, so the provenance check in `run-factory-update.ts:674` refuses. By reading, the previous release would also refuse ("Release history ended at ... before reaching genesis").

Whose view: agent.

Files read (installed copies, not the source repo): project-wrangler.fixtures.ts, fixture-harness.ts, run-factory-update.ts (parts).

Not inspected: the other fixtures that call `requirePinned`, and the previous release was not run. A pass in another consumer with the same commit fetched would disprove this.

Related reports: Tamdoma/tamdoma-framework#629 (closed, same fixture, different failure: reserved paths). Searched Tamdoma/tamdoma-framework, all states: "project-wrangler fixture", "requirePinned genesis", "first-parent release chain" (limit 6), and the filing account's reports since 2026-11-21 (limit 20).

## Source: operator door message 2026-11-24 (signposts reply, switch-on)

1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip

## Agent findings

None yet. #872 arrived in the 2026-11-24T13:01:04Z pull after the operator's "We'll chart them"; A includes it as a seed of the same uncharted set.
