// Holds iPhone 16 emulation (as in Chrome DevTools device mode) on one Chrome tab over CDP until the tab closes.
// Emulation lives only while a CDP session stays attached, so this process stays running; emulate-mobile.ts starts it detached.
//
// Usage: bun mobile-hold.ts --marker <url-text>
// Prints `ready <targetId>` once emulation is on, or `error <CODE>: <detail>` and exits 1.
import { existsSync, readFileSync } from 'fs';
import { homedir } from 'os';
import * as path from 'path';

export const IPHONE_16 = {
  width: 393,
  height: 852,
  deviceScaleFactor: 3,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
} as const;

// A hold outlives any real run (2 reads per office plus 4-minute office pauses) and still ends if the tab is never closed.
const MAX_HOLD_MS: number = 4 * 60 * 60 * 1000;

type HoldCode = 'CDP_UNAVAILABLE' | 'TAB_NOT_FOUND' | 'CDP_FAILED';
class HoldError extends Error {
  constructor(
    readonly code: HoldCode,
    readonly detail: string
  ) {
    super(`${code}: ${detail}`);
  }
}

type CdpMessage = { id?: number; method?: string; sessionId?: string; params?: { sessionId?: string; targetId?: string }; result?: { targetInfos?: TargetInfo[]; sessionId?: string }; error?: { message: string } };
type TargetInfo = { targetId: string; type: string; url: string };

const portFileCandidates = (): string[] => {
  const home: string = homedir();
  const local: string = process.env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local');
  return [
    path.join(home, '.config', 'google-chrome', 'DevToolsActivePort'),
    path.join(home, 'Library', 'Application Support', 'Google', 'Chrome', 'DevToolsActivePort'),
    path.join(local, 'Google', 'Chrome', 'User Data', 'DevToolsActivePort')
  ];
};

const browserWsUrl = (): string => {
  const file: string | undefined = portFileCandidates().find((candidate: string) => existsSync(candidate));
  if (file === undefined) throw new HoldError('CDP_UNAVAILABLE', `no DevToolsActivePort in ${portFileCandidates().join(', ')}; turn on remote debugging at chrome://inspect/#remote-debugging`);
  const [port, wsPath] = readFileSync(file, 'utf8').trim().split('\n');
  if (port === undefined || wsPath === undefined) throw new HoldError('CDP_UNAVAILABLE', `${file} holds no port and path`);
  return `ws://127.0.0.1:${port}${wsPath}`;
};

const hold = async (marker: string): Promise<void> => {
  const ws: WebSocket = new WebSocket(browserWsUrl());
  const pending: Map<number, (message: CdpMessage) => void> = new Map();
  let nextId = 0;
  let sessionId: string | null = null;
  const send = (method: string, params: object, session?: string): Promise<CdpMessage> =>
    new Promise((resolve: (message: CdpMessage) => void, reject: (error: HoldError) => void) => {
      const id: number = ++nextId;
      pending.set(id, (message: CdpMessage) => (message.error === undefined ? resolve(message) : reject(new HoldError('CDP_FAILED', `${method}: ${message.error.message}`))));
      ws.send(JSON.stringify({ id, method, params, ...(session === undefined ? {} : { sessionId: session }) }));
    });
  ws.addEventListener('message', (event: MessageEvent) => {
    const message: CdpMessage = JSON.parse(String(event.data));
    if (message.id !== undefined) pending.get(message.id)?.(message);
    if (message.method === 'Target.detachedFromTarget' && message.params?.sessionId === sessionId) process.exit(0);
  });
  ws.addEventListener('close', () => process.exit(0));
  await new Promise<void>((resolve: () => void, reject: (error: HoldError) => void) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', () => reject(new HoldError('CDP_UNAVAILABLE', 'Chrome refused the DevTools connection; allow it in Chrome or turn on remote debugging')), { once: true });
  });
  const targets: TargetInfo[] = (await send('Target.getTargets', {})).result?.targetInfos ?? [];
  const matches: TargetInfo[] = targets.filter((target: TargetInfo) => target.type === 'page' && target.url.includes(marker));
  if (matches.length !== 1) throw new HoldError('TAB_NOT_FOUND', `${matches.length} tabs have "${marker}" in their url; expected exactly 1`);
  const target: TargetInfo = matches[0]!;
  sessionId = (await send('Target.attachToTarget', { targetId: target.targetId, flatten: true })).result?.sessionId ?? null;
  if (sessionId === null) throw new HoldError('CDP_FAILED', `Target.attachToTarget returned no session for ${target.targetId}`);
  await send('Emulation.setDeviceMetricsOverride', { width: IPHONE_16.width, height: IPHONE_16.height, deviceScaleFactor: IPHONE_16.deviceScaleFactor, mobile: true, screenWidth: IPHONE_16.width, screenHeight: IPHONE_16.height }, sessionId);
  await send('Emulation.setUserAgentOverride', { userAgent: IPHONE_16.userAgent, platform: 'iPhone' }, sessionId);
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sessionId);
  console.log(`ready ${target.targetId}`);
  setTimeout(() => process.exit(0), MAX_HOLD_MS);
};

if (import.meta.main) {
  const index: number = process.argv.indexOf('--marker');
  const marker: string | undefined = index === -1 ? undefined : process.argv[index + 1];
  if (marker === undefined || marker === '') {
    console.log('error USAGE: bun mobile-hold.ts --marker <url-text>');
    process.exit(1);
  }
  hold(marker).catch((error: Error) => {
    if (!(error instanceof HoldError)) throw error;
    console.log(`error ${error.message}`);
    process.exit(1);
  });
}
