# Design: placeholder-binding-scope

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From placeholder-scope chart fork placeholder-rule, Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q3: 3a.

Reason (operator, recommended option): word matching is a form judgment, so it stops blocking. Truly empty required fields are still caught.

- validate-placeholders.ts stops blocking on bracket tokens, wording regexes, HTML comments and deferral phrases (:68,74-104,162-166,240). The whole-file "user approved" suppression goes (:179).
- Unresolved tokens are rejected only in declared required bindings, by their existing owners (index.ts:85,89). L08's business and control-plane protection lives there. The exact schema.md exemption stays.
- The agent review judges authored completion and quoted client copy (test-audit-deliverable). A narrow runtime-record list (state, logs, receipts, captured evidence, not the whole framework-owned set) is outside that content review.
- Done criteria: quoted "Coming Soon" in a report writes, intended published text writes, quoted [Name] writes, a missing required binding blocks.

Foreclosed: bracket blocker in deliverables (3b); runtime exemption alone (3c); blanket .spec or control-plane exemption.

### Carried lock
L08 placeholder exemption scope: closed issue spec-write-gate/derived-schema-placeholder design (lines 7,18). The exact `schema.md` exemption stays, and business and control-plane protection moves to required-binding owners.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.

### Explicit exclusions
- #131's Bash half (`spec-bash-write-unresolved`) goes away with bash-capabilities/bash-guard-removal. This leaf owns the Write/Edit path that caused the terminal deadlock, so #131 completes when this leaf delivers. There is no blocked-by.
- Deliverable obligation checks belong to log-contract/deliverable-obligations.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: Write/Edit cases go through the real PreToolUse hook entry with stdin payloads. Each required-binding block in the bounded set is tested through its own owner's real path (B).
- Fail-first: the #131 `state.md` case and the quoted "Coming Soon" report fail at HEAD and pass after the change.
- Deleting tests: tests asserting bracket, wording, comment or deferral blocks are deleted because the operator retired that expectation, and they are judged as one batch. The required-binding and `schema.md` exemption tests stay.
- Model-judged check: completion moves to the test-audit-deliverable model review. So one known-acceptable and one known-unacceptable case each run once for real and are recorded (done-criterion 4), and the report states what stays unproven. The launch is `skipPermissions: false` in the trusted consumer with a Sonnet 5.5 child, per the 2.1.292 launcher proof (verifier-boundaries chart) (B). No merge depends on a live model run.
- Writer and checker: test-audit-deliverable's instruction text is the single statement of the completion rule. No script copy of it survives.

## Leaf architecture
- Owned surfaces:
  - `.claude/hooks/validation/validate-placeholders.ts`
  - its call path in `.claude/hooks/index.ts`
  - the binding-specific checks of the bounded set below, only where the owner does not already reject an unresolved value (B)
  - `.claude/skills/test-audit-deliverable/` rule text for completion and the runtime-record list
  - matching hook tests and fixtures
- Required bindings (B). The bounded set is the control-plane writes with declared required fields (`validate-spec-path.ts:255-356`). The implementer confirms each owner at HEAD in planning. Where an owner does not reject an unresolved value, the leaf adds a check for that binding at that owner. No general wording scan replaces the lexical rules.
  - `.spec/config.md` required frontmatter fields (B). Owner: `validate-yaml-frontmatter.ts` with `config.schema.yaml` (`:19`, called at `index.ts:75`). A required field holding an unresolved template token is rejected and named.
  - `.spec/shared/infrastructure/partner.yaml` `name` (B). Producer: admin-activate-partner, schema at its `SKILL.md:83-90` (a Lens partner id slug). HEAD has no write-time check for it, so the leaf adds that schema check at the Write boundary.
  - `.spec/shared/infrastructure/deploy-accounts.yaml` required account fields (B). Owner: `validate-deploy-accounts.ts` (`index.ts:89`). Its four credential env-name fields already reject a non-name value (`:55-64`). The leaf adds value resolution for the other required account fields there.
  - `.spec/shared/business/` values that write-content units declare as required `inputs.business.*` (`write-content/kit/contracts.md`) (B). Owner: the consumer boundary, the handoff schema check that already binds `business_data_path` (`validate-handoff-schema.ts:1620-1626`). A dispatch whose required business key resolves to a missing or unresolved value is rejected and names the key.
  - `.spec/schema.md` keeps its exact exemption. `checksums.json` is generated, not authored, so it is not in the set (B).
- Not changed: `validate-spec-path.ts` lanes and families, the `schema.md` exemption, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047.
