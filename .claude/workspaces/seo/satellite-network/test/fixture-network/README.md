# fixture-network

Checked-in fixture tree for the satellite-network leaf (4 sites, plumbing niche,
Tucson AZ + Albuquerque NM). Producers: network init, provider build, pool build,
network plan (persona, sitemap, schema, link plan, dilutors, slot plan), design
tokens, image bootstrap, anonymizer, audits, status report, gate approval, and
deploy preflight run as real script steps; research/content/dist and domain
purchase are checked in as recorded model/external outputs.

D17 swap rule: to swap a later leaf's step in, change the step's `run` to its real
implementation, set `kind` to what the step now is, delete the step's recorded files, and keep
every downstream consumer check unchanged.

Step table (`buildSteps()` order; report prints kind/run per step):

| step | kind | run |
| --- | --- | --- |
| network-init | script | real |
| network-provider-discovery | script | real |
| network-pool-build | script | real |
| network-plan | script | real |
| per-site-persona | script | real |
| per-site-ia | script | real |
| per-site-design-system | script | real |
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

Recorded research observations (provider plus pool, the pool file is a live
research recording) are replayed as inputs to the real provider and pool build
steps; `network-pool-build` freezes `00-network/pools/` plus `citations.json`,
then `network-init` + `network-plan` draw every site's persona, sitemap, schema,
link plan, dilutors and slot plan from them.

Run: bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts

convention: control/anonymizer-network-config.json points network_filename_ledger_path
at the per-run control dir via a process-relative path (cwd is the run root).
