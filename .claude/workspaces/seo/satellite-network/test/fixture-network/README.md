# fixture-network

Checked-in fixture tree for the satellite-network leaf (4 sites, plumbing niche,
Tucson AZ + Albuquerque NM). Producers: persona, sitemap, provider build, image
bootstrap, anonymizer, audits, status report, gate approval, and deploy preflight run
as real script steps; research/pools/design-tokens/schema/content/link-plan/dist and
domain purchase are checked in as recorded model/external outputs.

D17 swap rule: to swap a later leaf's step in, change the step's `run` to its real
implementation, set `kind` to what the step now is, delete the step's recorded files, and keep
every downstream consumer check unchanged.

Step table (`buildSteps()` order; report prints kind/run per step):

| step | kind | run |
| --- | --- | --- |
| network-provider-discovery | script | real |
| per-site-persona | script | real |
| per-site-ia | script | real |
| per-site-design-system | model | recorded |
| per-site-schema-discovery | model | recorded |
| per-site-authority-links | model | recorded |
| per-site-image-bootstrap | script | real |
| per-site-content-weave | model | recorded |
| per-site-build | external | recorded |
| per-site-dom-anonymize | script | real |
| per-site-audit | script | real |
| network-comparison-audit | script | real |
| network-preapproval-status | script | real |
| network-human-gate | script | real |
| per-site-domain-purchase | external | recorded |
| per-site-deploy-preflight | script | real |
| network-status-and-drip | script | real |

Recorded research observations and pools are replayed as inputs to the real provider,
persona, and sitemap steps rather than as their own step.

Run: bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts

convention: control/anonymizer-network-config.json points network_filename_ledger_path
at the per-run control dir via a process-relative path (cwd is the run root).
