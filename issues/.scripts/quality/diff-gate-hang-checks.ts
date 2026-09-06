import { lintBatch } from './diff-gate.ts';
import { formatQualityGateHangLine, QUALITY_GATE_HANG_MARKER, QualityGateHangError } from './quality-command.ts';

// A lint batch that hangs twice raises the hang error and, so the reader across the process
// boundary can classify the run, prints the machine-readable marker before raising.
export function runLintHangMarkerSelfTest(): void {
  const output: string[] = [];
  const log = console.log;
  const error = console.error;
  console.log = (line: string): void => {
    output.push(line);
  };
  console.error = (): void => {};
  let raised: Error | undefined;
  try {
    lintBatch(
      {
        repoRoot: '.',
        scriptsDir: '.',
        scopes: [],
        runDir: '.',
        spawner: () => ({ status: null, signal: 'SIGKILL', stdout: '', hung: true }),
        runFallback: () => Promise.resolve()
      },
      ['fixture.ts'],
      {}
    );
  } catch (thrown) {
    raised = thrown instanceof Error ? thrown : undefined;
  } finally {
    console.log = log;
    console.error = error;
  }
  if (
    !(raised instanceof QualityGateHangError) ||
    !output.some((line) => line.startsWith(QUALITY_GATE_HANG_MARKER) && line === formatQualityGateHangLine(raised))
  ) {
    throw new Error(
      `quality diff gate self-test: a twice-hung lint batch prints the gate-hang marker before raising: ${output.join('|')}`
    );
  }
}
