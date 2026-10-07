# Brief: placeholder-binding-scope

## What
`validate-placeholders.ts` stops blocking Write/Edit on bracket tokens, wording regexes, HTML comments and deferral phrases (`:68,74-104,162-166,240`). The whole-file "user approved" suppression (`:179`) goes as well.

Unresolved values are still rejected in a bounded set of declared required bindings, each by its own schema, producer or consumer boundary owner (B). L08's business and control-plane protection lives there. The set and owners are listed in design.md (B). `index.ts:85` (`validateSpecPath`, path only) and `index.ts:89` (deploy-accounts registry and env-name checks) do not check values, so they are not the general owners (B). The exact `schema.md` exemption stays.

test-audit-deliverable's instructions state the completion judgment. Authored content left unfinished is a finding. Quoted client copy such as "Coming Soon" or "[Name]" inside a quotation is not. A narrow runtime-record list is outside that content review: state, logs, receipts and captured evidence, not the whole framework-owned set.

Outcome: quoted client copy and framework runtime state write normally, and a truly empty required binding is still blocked.

## Why
#131: a workspace's orchestrator `state.md` became permanently unwritable, because its phase log quoted client placeholder text and the placeholder deliverable mode rejected the write. Word matching is a form judgment, so it stops blocking. Truly empty required fields are still caught by their owners.

## Done-criteria
1. Each of these Write/Edit operations goes through the real PreToolUse Write hook and succeeds: a report quoting "Coming Soon", intended published text containing "Coming Soon", a report quoting "[Name]", and a workspace `state.md` whose phase log quotes client placeholder text (the #131 case). Proven by the leaf's own hook tests in `bun run hooks:selftest`.
2. With the lexical scanner removed, a Write that leaves any binding in the bounded set unresolved is rejected by that binding's owner, and the rejection names the binding (B). One negative case per binding in the set goes through its owner's real path (B). The same file with quoted placeholder wording in a free-text field is accepted (B). The exact `schema.md` exemption still applies.
3. No lexical placeholder rule and no "user approved" suppression remain in `validate-placeholders.ts` (`git grep` of the retired patterns is empty).
4. One real test-audit-deliverable run on a known-acceptable deliverable (quoted "Coming Soon" in client copy) raises no completion finding. One real run on a known-unacceptable deliverable (a published body section left as "[Client Name] provides [service]") raises a completion finding. Both runs use `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the test-audit-deliverable child on Sonnet 5.5, the launch mode proven in the 2.1.292 launcher proof (verifier-boundaries chart) (B). The report records the model, date, capture command and both outputs, and states what stays unproven (borderline wording).
