import type { IssuesOrchestrator } from '../lifecycle';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import type { PairIterationInvariantState, ReconciliationOptions } from './iteration-context';
import { freshCapture } from './iteration-context';
import type { AdoptedPair, FreshCapture } from './postcondition-policy';
import { benchResumeFingerprintFromCapture } from './postcondition-policy';
import type { TemplateValidation } from './reducer-policy';

export type PairIterationRuntime = {
  readonly adopted: AdoptedPair;
  readonly config: IssuesOrchestrator;
  readonly validation: TemplateValidation;
  readonly options: ReconciliationOptions;
  readonly connector: HerdrConnector;
  readonly effects: HostEffects;
  readonly operational: OperationalState;
  readonly invariantState: PairIterationInvariantState;
  readonly signal?: AbortSignal;
};

export async function refreshIterationCapture(runtime: PairIterationRuntime): Promise<FreshCapture> {
  const capture = await freshCapture(
    runtime.adopted,
    runtime.options.execRoot,
    runtime.connector,
    runtime.effects,
    runtime.signal
  );
  runtime.invariantState.resume = benchResumeFingerprintFromCapture(capture);
  return capture;
}
