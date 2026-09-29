Slot C.

### 1 · Does a join path exist today?

No. A named workspace owns one runtime state root and one artifact root `<name>/` (orchestrator/workspace-activation.md:63-86). Deploy config is one `deploy.yaml` per workspace with one `worker_name` and one repo (dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md:29-56). `dev-build-astro` takes one `output_path` and one `project_name` per spawn (orchestrator/input-resolution.md:291-304). `[project]` only names deliverable folders (advertising-landing-page.md:420-423,766). Phase 0 creates shared business inputs and workspace anchors, not a project list (:200-235). A second offer run in the same workspace today overwrites the walk state or builds a second Astro project into the same artifact root. Blueprint calls leave the callee parked and do not restart a walk (orchestrator/blueprint-call.md:45-49).

### 2 · How a second offer's walk starts

- **2a (recommended)** Per-offer walks inside one workspace. `admin-select-blueprint` may start a new walk in a workspace whose walk finished, taking the offer slug as `project_name`, and the deploy phases read the existing `deploy.yaml` as a join. Smallest change: one field in workspace state for the current project, and `admin-select-blueprint` accepts a finished walk as a start condition (SKILL.md:96-108). Deliverables already carry `[project]`.
- **2b** One workspace per offer sharing a deploy target. Each workspace has its own artifact root, so there is no single Astro project to join (workspace-activation.md:81).
- **2c** A mini-blueprint per later offer (operator's question). It is a one-execution plan for Direct Mode work and would restate the landing walk's forty phases every time (admin-design-mini-blueprint/SKILL.md:6,21-23).

Pitfall: workspace `selected_extension_ids` are written at selection (SKILL.md:105-107), so each new walk answers the extension offers again, which is what a first-vs-later choice needs.

### 3 · Static join

- **3a (recommended)** The offer enters as `src/offers/<slug>/` with routes `src/pages/<slug>/index.astro` and `<slug>/v/[variant].astro`, one variant manifest per project (advertising-landing-page.md:766-773). Legal pages stay one shared set. `forms.yaml` gains one declaration per offer with its own env name, and prep confirms the env (:816). Analytics apply is already create-or-skip by exact name and never deletes (arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:5-37), so add-without-removing holds when every resource name carries the offer slug. Proof that running offers are unchanged: build before and after the merge and compare the other offers' `dist/<slug>/` folders as an equality set. The checksum script covers fixed source files only (dev-build-astro/scripts/verify-astro-checksums.js:20-25), so this is a new gate on the verification-round pattern.
- **3b** Copy the whole build and diff every file. Shared chunks change hashes on every build, so it fails for the wrong reason.
- **3c** No proof, trust the folder split. A shared layout or global stylesheet change goes unnoticed.

Pitfall: hashed shared chunks under `_astro/` differ even when an offer's HTML is unchanged, so the compare reads HTML after stripping asset hashes, the same narrow normalization as verification 1a.

### 4 · Existing standalone landing projects, and dependency

- **4a (recommended)** Leave existing projects alone. A client's next offer starts the hub, and the old project joins only if the client wants one login, rebuilt as an offer folder.
- **4b** Move every standalone project into a hub. It is a rebuild of a live page for no client request.

Static multi-offer is its own issue, and the EmDash join depends on it: join-mode deploy, per-offer walks and the unchanged-output gate are all static-side work, and the EmDash extension only adds REST create, compare and publish on top (landing-hub 1a).
