import { readDrillGitRoot } from './drill-effects';

export interface DrillCliOperations {
  run(controlRoot: string, mutation: string | undefined, control: boolean): Promise<string>;
  report(controlRoot: string): string;
}

function parseRunArgs(args: readonly string[]): { mutation?: string; control: boolean } {
  let mutation: string | undefined;
  let control = false;
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (value === '--control') {
      if (control) throw new Error('--control may appear once');
      control = true;
    } else if (value === '--mutation') {
      if (mutation !== undefined) throw new Error('--mutation may appear once');
      mutation = args[index + 1];
      if (mutation === undefined) throw new Error('--mutation requires a closed mutation name');
      index += 1;
    } else throw new Error(`Unknown drill run argument ${value}`);
  }
  return { ...(mutation === undefined ? {} : { mutation }), control };
}

export async function runDrillCli(operations: DrillCliOperations): Promise<void> {
  const [verb, ...args] = process.argv.slice(2);
  const controlRoot = readDrillGitRoot().trim();
  if (verb === 'run') {
    const parsed = parseRunArgs(args);
    process.stdout.write(`${await operations.run(controlRoot, parsed.mutation, parsed.control)}\n`);
    return;
  }
  if (verb === 'report' && args.length === 0) {
    process.stdout.write(`${operations.report(controlRoot)}\n`);
    return;
  }
  throw new Error('Usage: drill.ts <run [--mutation <closed>] [--control]|report>');
}
