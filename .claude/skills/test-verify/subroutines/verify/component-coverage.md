# Component Coverage

Read:
- `phase_handoff_path`
- the composition map or component reference artifact from the current phase
- the component output directory referenced by the handoff

Cross-reference:
- For each referenced component identifier, verify a corresponding component file exists on disk.

PASS threshold:
- PASS only if every referenced component resolves to a real file.

FAIL threshold:
- FAIL if any referenced component is missing or duplicated ambiguously.

coverage_basis: scope=census; surface=every referenced component identifier; renditions=component files on disk
