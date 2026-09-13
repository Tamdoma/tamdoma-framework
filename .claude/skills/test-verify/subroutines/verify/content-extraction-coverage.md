# Content Extraction Coverage

Read:
- `phase_handoff_path`
- the source markdown path named in `phase_handoff.inputs`
- the extracted JSON path named in `phase_handoff.outputs`

Cross-reference:
- For each user-authored section marker or heading in the source markdown, verify a corresponding extracted data key or structured record exists in the JSON output.

PASS threshold:
- PASS only if every required source section is represented in the extracted output.

FAIL threshold:
- FAIL if any required source section is missing, renamed beyond recognition, or mapped to an empty value.

coverage_basis: scope=census; surface=every user-authored section marker/heading in source markdown; renditions=extracted JSON output
