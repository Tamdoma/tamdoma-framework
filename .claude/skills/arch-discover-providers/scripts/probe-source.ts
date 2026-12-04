#!/usr/bin/env bun

declare const Bun: { argv: string[] };

import { PROBE_REQUEST_HEADERS } from '../../../workspaces/seo/satellite-network/lib/probe-request-headers';
import { assertHttpUrl } from './path-args';

interface ProbeResult {
  url: string;
  http_status: number;
  final_url: string;
  fetched_title: string;
  probed_at: string;
}

const USAGE = 'usage: probe-source.ts --url <https-url>\n';
const PROBE_TIMEOUT_MS = 20000;

export async function main(argv: string[], stdout: (chunk: string) => void, stderr: (chunk: string) => void): Promise<number> {
  const flag = argv[0];
  const url = argv[1];
  if (flag !== '--url' || url === undefined || argv.length !== 2) {
    stderr(USAGE);
    return 2;
  }
  try {
    assertHttpUrl(url);
  } catch (error) {
    stderr((error as Error).message + '\n');
    return 1;
  }
  let response: Response;
  try {
    response = await fetch(url, { headers: PROBE_REQUEST_HEADERS, signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) });
  } catch (error) {
    stderr(`HALT: PROBE_TRANSPORT_FAILED: ${(error as Error).message}\n`);
    return 1;
  }
  const html = await response.text();
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const result: ProbeResult = {
    url,
    http_status: response.status,
    final_url: response.url,
    fetched_title: titleMatch === null ? '' : titleMatch[1].trim(),
    probed_at: new Date().toISOString().slice(0, 10)
  };
  stdout(JSON.stringify(result) + '\n');
  return 0;
}

if (import.meta.main) {
  const code = await main(
    Bun.argv.slice(2),
    (chunk) => process.stdout.write(chunk),
    (chunk) => process.stderr.write(chunk)
  );
  process.exit(code);
}
