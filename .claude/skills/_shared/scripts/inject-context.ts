// Prints the context a forked skill needs, chosen by the skill's own frontmatter routes:
// principles, kit quickref and contracts, the libraries mapped to the route's subroutines, and the
// route's subroutine documents. Used from a SKILL.md `!` line so the worker starts with everything loaded.
//
// Usage: bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path> [route-name] [--page N]
//        bun .claude/skills/_shared/scripts/inject-context.ts --render <slot-name> <handoff-path> [--page N]
// --page N prints page N (1..PAGE_COUNT) of the build ending in its fingerprint line; a page past
// the end of content is the fingerprint line alone. No --page prints the full build.
// Route resolution: argv override -> handoff.route -> blueprint phase route.
// Routed non-batch phases must declare route even with a handoff override; direct handoffs
// must name a route. No implicit default route.
import { PAGE_COUNT, checkFit, formatRefusal, paginate } from './context-pages';
import { buildContext, buildSlotRender, type BuildResult } from './context-build';

// An exit-path error: code 1 for failures, 2 for usage. run() writes the
// message to stderr and returns the code so in-process callers see the same
// text and code as the CLI.
class CliError extends Error {
  constructor(
    message: string,
    readonly code: number,
  ) {
    super(message);
    this.name = 'CliError';
  }
}

const fail = (message: string): never => {
  throw new CliError(`inject-context: ${message}`, 1);
};

const usage = (form: 'direct' | 'render'): never => {
  throw new CliError(
    form === 'render'
      ? 'inject-context: usage: inject-context.ts --render <slot-name> <handoff-path> [--page N]'
      : 'inject-context: usage: inject-context.ts <skill-name> <handoff-path> [route-name] [--page N]',
    2
  );
};

// --page N: integer 1..PAGE_COUNT, else usage exit 2. Any other token is positional.
const parseArgs = (
  argv: string[]
): { positional: string[]; page: number | null; badUsage: boolean } => {
  const positional: string[] = [];
  let page: number | null = null;
  let badUsage = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--page') {
      const raw = argv[i + 1];
      const n = raw === undefined ? NaN : Number(raw);
      if (page !== null || !Number.isInteger(n) || n < 1 || n > PAGE_COUNT) {
        badUsage = true;
      } else {
        page = n;
      }
      i++;
    } else {
      positional.push(argv[i]);
    }
  }
  return { positional, page, badUsage };
};

// Emits the build result: full text without --page, or page N ending in its fingerprint line.
// A fit refusal is exit 1, empty stdout, one structured stderr line.
const emit = (result: BuildResult, skill: string, page: number | null): void => {
  if (result.status === 'fail') fail(result.reason);
  if (page === null) {
    process.stdout.write(result.text);
    return;
  }
  const failures = checkFit({
    skill,
    route: result.routeName,
    batch: result.batchName,
    handoffText: result.handoffText,
    text: result.text,
  });
  if (failures.length > 0) fail(formatRefusal(failures[0]));
  const paged = paginate(result.text);
  if (paged.status === 'fail') {
    // checkFit ran the same pageBodies walk and reports every paginate failure first;
    // this fires only if the two walks ever diverge.
    fail(`pagination failed: ${paged.reason} at line ${paged.lineIndex}`);
  }
  process.stdout.write(paged.pages[page - 1]);
};

export function run(args: string[]): number {
  try {
    if (args[0] === '--render') {
      const { positional, page, badUsage } = parseArgs(args.slice(1));
      const [slotName, handoffArg] = positional;
      if (badUsage || !slotName || !handoffArg) usage('render');
      emit(buildSlotRender(slotName, handoffArg), slotName, page);
    } else {
      const { positional, page, badUsage } = parseArgs(args);
      const [skillName, handoffArg, routeArg] = positional;
      if (badUsage || !skillName || !handoffArg || positional.length > 3) usage('direct');
      emit(buildContext({ skillName, handoffPath: handoffArg, routeArg }), skillName, page);
    }
    return 0;
  } catch (err) {
    if (err instanceof CliError) {
      console.error(err.message);
      return err.code;
    }
    throw err;
  }
}

if (import.meta.main) process.exitCode = run(process.argv.slice(2));
