// Prints the next browser step of a run: the CAPTCHA stop, DONE, or the next read page with its url, js and save command.
//
// Usage: bun next-read.ts --run <dir>
// Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { nextStep, runReadsCli } from './competition-reads';

if (import.meta.main) {
  runReadsCli('next-read', ['run'] as const, (args) => [nextStep(resolveRepoPathField(args.run))]);
}
