# Brief: homepage-zero-close

## What

`network-homepage-design` closes through one command on every entry, `advance-phase --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`. `design-satellite-homepage/SKILL.md` step 7 loses its `enter-blueprint ... --at network-build` branch. A re-entry after a rewind with nothing owed leaves the manifest at `units: []` and closes. The plan finds the cause of the stale pending row from a red-first reproduction and fixes it.

## Why

#919: after a photo-only repair rewound to the photo gate and walked back into homepage design, the manifest kept a pending site-1 row from the earlier entry, advance-phase refused, and the operator closed the phase by hand. The documented zero-handoff bypass hides the failure instead of the gate accepting the closed state it already supports.

## Done-criteria

1. On the reported sequence (homepage design completed, rewind to the photo gate, photo-only repair, re-entry into homepage design with nothing owed), prep leaves the homepage design manifest with no pending unit and `advance-phase --from network-homepage-design --manifest ...` closes the phase. Proof: a design-prep test running prep and advance-phase over that sequence. When it is red on today's code, the fix turns it green and the report names the cause. When it is green on today's code (main's prep rewrites a new entry to the owed set), the test stays as the proof of this criterion and the report states the reported failure did not reproduce and which entry stamps the run observed (B,C).
2. A re-entry with owed units still writes those units and advance-phase still refuses until they are admitted. Proof: the existing design-prep tests stay green.
3. SKILL.md step 7 names only the advance-phase close. Proof: the reviewing seat's read.
