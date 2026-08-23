#!/usr/bin/env bun

import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { resolveHerdrBinaryPath } from './connector-contract';
import { SETTLE_DEBOUNCE_MS } from './driver-model';
import { SETTLE_WINDOWS } from './settle-policy';
import { observeEnd, observeStart } from './herdr-observations';
import { completeStagedDelivery, layout, notify, sendKeys, sendText, settledRequest } from './herdr-pane-io';
import {
  type HerdrRuntimeContext,
  listPanes,
  readPane,
  settleWait,
  snapshot,
  submitPrompt
} from './herdr-runtime-context';

export function createHerdrConnector(
  ...[
    execRoot,
    effects,
    operational,
    settleDebounceMs = SETTLE_DEBOUNCE_MS,
    herdrBinPath = resolveHerdrBinaryPath(process.env),
    startObservationTimeoutMs = SETTLE_WINDOWS['delivery-acknowledgement'].timeoutMs
  ]: [
    string,
    Pick<HostEffects, 'appendText' | 'execute' | 'log' | 'warn' | 'now' | 'sleep' | 'findTranscript'>,
    OperationalState,
    number?,
    string?,
    number?
  ]
): HerdrConnector {
  const context: HerdrRuntimeContext = {
    execRoot,
    effects,
    operational,
    settleDebounceMs,
    herdrBinPath,
    promptResidueClaims: new Map(),
    startObservationTimeoutMs
  };
  return {
    snapshot: (signal, narration) => snapshot(context, signal, narration),
    listPanes: () => listPanes(context),
    layout: (paneId) => layout(context, paneId),
    readPane: (paneId) => readPane(context, paneId),
    sendText: (paneId, text) => sendText(context, paneId, text),
    sendKeys: (paneId, keys) => sendKeys(context, paneId, keys),
    waitForSettled: (paneId, signal, narration) => settleWait(context, settledRequest(paneId, signal, narration)),
    submitPrompt: (pane, text, options) => submitPrompt(context, { pane, text, ...options }),
    completeStagedDelivery: (pane) => completeStagedDelivery(context, pane),
    observeStart: (pending, signal, narration) => observeStart(context, pending, { signal, narration }),
    observeEnd: (started, signal, narration) => observeEnd(context, started, { signal, narration }),
    notify: (title, body) => notify(context, title, body)
  };
}
