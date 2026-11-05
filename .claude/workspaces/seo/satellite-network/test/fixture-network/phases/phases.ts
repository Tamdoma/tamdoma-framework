// Editable phase list for the fixture runner. The runner imports each listed
// module (relative to this directory) after the step list finishes and calls its
// exported runPhase(). Empty list = no-op.
export const PHASES: string[] = [
  'contract-test.ts',
  'boundary-test.ts',
  'negative-suite.ts',
  'pools-test.ts',
  'rendered-pairs-test.ts',
  'working-title-test.ts',
  'chain-negative.ts',
];
