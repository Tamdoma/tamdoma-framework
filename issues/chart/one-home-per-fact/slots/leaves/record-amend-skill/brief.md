# Brief: record-amend-skill

## What

Add a skill `admin-amend-business-records` that edits existing business records from an operator decision. Its handoff lists the records in `outputs.business_paths` and one `inputs.amends` item per change, `{path, change, decision: {words, date}}`, `words` the operator's decision quoted verbatim. The worker changes only those files, by Edit, then searches the business folder, the unit specs, `meta-mapping.md` and the writer pages for the old fact and writes in its log every other record and every unit still stating it, each with its reason. The hooks name the skill (`BUSINESS_RECORD_AMEND_SKILL`): `classifyDeclaredBusinessPath` admits its record paths, `buildDeclaredOutputAuthority` puts them in a new `amend_business_paths` window list, and `decideBusinessWrite` admits, before its `info-gathering` branch, only a worker's Edit to an existing file on that list, denying anything else on that list there. `validate-handoff-schema.ts` refuses an amend item with a blank decision. The orchestrator runbook gets one line: an operator decision that changes a recorded fact dispatches this skill with the decision quoted and with no other dispatch live. `admin-add-business-records` does not change.

## Why

No skill can change an existing business record, so an operator decision that removes or changes a fact leaves the old fact in the source of truth and the operator edits records by hand (Tamdoma/tamdoma-framework#833; Buffalo kept a removed rating in four records, #819).

## Done-criteria

1. With an `admin-amend-business-records` dispatch admitted outside `info-gathering`, a worker's Edit to an existing record listed in `outputs.business_paths` is allowed at the real PreToolUse entry.
2. Under that dispatch, a Write to the listed record, an Edit to a record not listed, an Edit to a listed path whose file does not exist, and an Edit under `from-client/` are each denied with the gate's block message.
3. An `admin-add-business-records` dispatch is still denied an Edit and a Write to an existing record.
4. An amend handoff whose item has a blank `decision.words` or `decision.date` is refused at dispatch, naming the item.
5. The skill's `SKILL.md` states the inputs, the Edit-only rule, the search scope, and the log list of other records and units with reasons; the orchestrator runbook states the dispatch trigger and the no-other-dispatch-live rule. The reviewing seat reads both.
