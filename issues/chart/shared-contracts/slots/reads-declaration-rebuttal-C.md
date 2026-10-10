# Reads declaration rebuttal, slot C, 2026-10-10

Read: reads-declaration-merged.md only. Disagreements only. Evidence dated 2026-10-10 unless stated. Tier: repo inspection = practitioner; operator correction = operator.

## R1 Declaration home: O1 (skill level) is the wrong unit

Disagree with O1. The read unit in this repo is already the subroutine, and the skill is too coarse to say which route reads what.

- test-audit-satellite-network/SKILL.md `routes:` has four routes (default, network-comparison, rendered-review-prep, rendered-review-verify) with different key inputs per route (payload_paths and network_config_path for network-comparison, site_root for per-site). A skill-level reads list cannot say which route needs dilutors.json, so step-checks (merged Agreed line 5, "same declaration feeds both checks") gets a list it cannot time. Practitioner.
- validate-handoff-schema.ts:1004 and :1334 flatten subroutine `inputs` into dispatch inputs. The handoff machinery already treats the subroutine as the declaration unit; a skill-level `reads:` would be a second unit with no consumer. Practitioner.
- skill.schema.yaml:12-250 has no inputs, reads, path or path_class grammar. O1 needs a new grammar invented in SKILL.md; O2 reuses the one that 348 of 537 subroutines already use for `inputs` (key, type, path_class) and 70 use for `outputs_written` (path, description, ownership). Practitioner.
- The O2 cost in the merged file ("subroutine grammar lives only in contracts-verify.ts:171-240, no schema file") is real but is also the fix: lift that grammar into a subroutine schema file in the same leaf, the same move Agreed line 6 already makes for `context`. It is not a reason to pick O1.

## R2 Pairing key: producer skill + artifact key fails on the first artifact

Disagree with pairing by producer identity + artifact key.

- dilutors.json has two writers. write-network-link-plan writes it (SKILL.md:61-64, :123) and write-satellite-content/scripts/finalize-network.ts:5-9 states it is "the single sequential writer of link-plan.json and dilutors.json, temp files plus renames", with the write at :366-376 and atomicWrite at :75-79. A pairing keyed on one producer skill picks one and misses the other. A pairing keyed on the schema file path (write-network-link-plan/dilutors.schema.json) binds both writers and all readers to one shape. Practitioner.
- Producer + key is shape-blind unless the key carries a schema. validate-producer-consumer-bindings.ts:132 binds keys only; `consumers:` is used by two skills (admin-activate-partner, test-audit-technical-seo), neither in the satellite set; `produces:` is present in 2 of the satellite and link-plan skills. LIVE_BLUEPRINTS at :14-18 covers three website blueprints, so the satellite-network blueprint is outside the live binding check today. Extending `produces` means extending a check that does not run on the skills where the first mismatch lives. Practitioner.

## R3 Coverage: K1 (all skills, explicit empty list, migrate before blocking) contradicts the binding decision

Disagree with K1.

- Taken 2a says contracts-verify "fails before merge on a mismatch". K1 defers the failing until 97 skills carry a reads list. The operator correction ("fix these issues from a systemic level, even if it requires a deeper dive or a bigger rewrite") asks for the stop, not a repo-wide inventory before the stop. Operator tier.
- `reads: []` on every skill is a maintained stock with no checker. validate-yaml-frontmatter.ts:29-41 enforces required_fields and unresolved tokens only; no unknown-key or completeness check exists, so an empty list is asserted by hand and drifts the moment a script adds a read. K2 instead derives coverage from the writer's `schema:` plus a scan of scripts, so the stock is computed, not maintained. Practitioner.
- The finite boundary B asks for in Q4 already exists under K2: six cross-skill readers of the five satellite site files at audit-core.ts:677-681 (admin-satellite-network-decommission, arch-plan-satellite-network, dev-render-satellite, test-audit-satellite-network, write-satellite-content, _shared build-record.ts:85 which is byte-only and exempt) plus deploy-accounts.yaml readers (dev-cf-workers-setup/scripts/setup-core.ts:7, dev-cf-workers-deploy/scripts/deploy-core.ts:89,708, run-access-gate.ts:23). That is the migration. Practitioner.

## R4 Completeness: partial concession, one correction

Concede that review and behavior tests remain and that a static scan is a heuristic. Disagree with "static checks cannot find hidden reads" as stated.

- The reads that caused #184 are literal path segments: audit-core.ts:677-681 joins siteRoot, '04-content', 'dilutors.json'. A path-tail match on `04-content/dilutors.json` finds it. The scan must match the path tail, not the basename (a basename scan collides on names like manifest.json). Practitioner.
- The second net is reader-schema-unbound: a reader that declares a read but does not import the schema file fails. The scan catches undeclared readers, the import check catches declared readers with hand-written types (DilutorManifest at audit-core.ts:143-145). Neither alone is complete; together they cover the two ways #184 recurs. Practitioner.

## R5 Open questions, answered

- Schema location: writer skill, readers import across skills. Precedent exists and runs today: deploy-accounts.schema.json is imported from dev-cf-workers-setup by deploy-core.ts:89,708 and run-access-gate.ts:23. For the dual-writer case in R2, the schema stays with the first writer (dilutors.schema.json already exists in write-network-link-plan) and the second writer's `outputs_written` names the same `schema:` path. Practitioner.
- Non-skill writers (B Q3): operator-authored files are declared as `outputs_written` of the skill that owns them, using the existing `ownership` field (deploy-accounts.yaml owned by dev-cf-workers-setup). Handoff infrastructure files written by .claude/workflow scripts are out of scope for this leaf; the decision is skill-to-skill contracts. Practitioner.
