import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const script: string = resolve('.claude/skills/dev-render-satellite/scripts/photo-generate.ts');
const { runPhotoGenerate, PhotoGenHalt } = await import(pathToFileURL(script).href);
const root: string = mkdtempSync(join(tmpdir(), 'photo-generate-review-B-'));
const network: string = 'review-B';
const networkRoot: string = join(root, 'seo/satellite-network', network);
const control: string = join(networkRoot, '00-network');
const plan: string = JSON.stringify({ network_id: network, sites: [{ site_id: 'site-01', direction: 'Soft daylight', jobs: [{ slug: 'lip-filler', subject: 'Lip filler equipment', treatment_visible: true }], skipped: [] }] });
mkdirSync(control, { recursive: true });
mkdirSync(join(networkRoot, 'site-01/06-images/pages/lip-filler'), { recursive: true });
writeFileSync(join(control, 'photo-generation-plan.json'), plan);
const hash: string = createHash('sha256').update(plan).digest('hex');
const mode: string = process.argv[2];
try {
  if (mode === 'socket') {
    let received: number = 0;
    const bodies: string[] = [];
    const server = createServer((request, _response) => {
      let body: string = '';
      request.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      request.on('end', () => {
        received += 1;
        bodies.push(body);
        request.socket.destroy();
      });
    });
    await new Promise<void>((resolveListen, rejectListen) => {
      server.once('error', rejectListen);
      server.listen(0, '127.0.0.1', resolveListen);
    });
    const address = server.address();
    assert(address !== null && typeof address !== 'string');
    const warnings: string[] = [];
    let failureMessage: string = '';
    try {
      await runPhotoGenerate({ network_id: network, networkRoot, approve: hash, getKey: () => 'synthetic-review-key', warn: (line: string) => warnings.push(line), fetchImpl: async (_url: string, init: RequestInit) => fetch(`http://127.0.0.1:${address.port}/v1/images/generations`, init) });
    } catch (error) {
      if (!(error instanceof PhotoGenHalt)) throw error;
      failureMessage = error.message;
    } finally {
      await new Promise<void>((resolveClose, rejectClose) => server.close((error?: Error) => error ? rejectClose(error) : resolveClose()));
    }
    const doc = JSON.parse(readFileSync(join(control, 'photo-generation.json'), 'utf8')) as { attempts: { outcome: string }[] };
    console.log(JSON.stringify({ scenario: 'server receives complete POST then disconnects before response headers', received, complete_request_bodies: bodies.map((body: string) => JSON.parse(body).model), outcomes: doc.attempts.map((attempt: { outcome: string }) => attempt.outcome), warnings, possibly_charged_reported: failureMessage.includes('possibly charged'), failureMessage }));
  } else if (mode === 'mismatch') {
    const child = spawnSync('bun', [script, '--network', network, '--approve', 'wrong-hash'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
    console.log(JSON.stringify({ scenario: 'actual CLI with mismatched approval', exit: child.status, stdout: child.stdout, stderr: child.stderr, expected_hash: hash }));
  } else if (mode === 'error') {
    const preload: string = join(root, 'preload.ts');
    writeFileSync(preload, "globalThis.fetch = async () => new Response(JSON.stringify({error:{message:'invalid-request-' + 'x'.repeat(2400),detail:'REQUIRED-ERROR-TAIL'}}), {status:400,headers:{'x-request-id':'req-review'}});\n");
    const child = spawnSync('bun', ['--preload', preload, script, '--network', network, '--approve', hash], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root, OPENAI_API_KEY: 'synthetic-review-key' } });
    const doc: string = readFileSync(join(control, 'photo-generation.json'), 'utf8');
    console.log(JSON.stringify({ scenario: 'actual CLI receives non-retryable error body with diagnostic tail', exit: child.status, stderr: child.stderr, prints_model: child.stderr.includes('gpt-image-2.5-flare-2026-09-08'), prints_prompt: child.stderr.includes('Lip filler equipment'), prints_full_body: child.stderr.includes('REQUIRED-ERROR-TAIL'), provenance_keeps_full_body: doc.includes('REQUIRED-ERROR-TAIL') }));
  } else {
    throw new Error(`Unrecognized mode: ${mode}`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
