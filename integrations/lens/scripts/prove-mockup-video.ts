#!/usr/bin/env bun
/**
 * Lens live transport proof (mockup-video-delivery U8, plan D9).
 *
 * Seeds a temp spec root like the U1 video fixture (one real ffmpeg lavfi
 * MP4, one sharp .webp poster, one .vtt companion, matching video-uses.json
 * + video-map.json so the map reads fresh), runs the real stageMockupBundle,
 * then performs one live run on the retained Lens Upload Verification
 * project under readiness.yaml grants[0]:
 *   1. preflight GET /v1/projects/<id>/mockups must list 0 files
 *   2. upload the staged bundle via bun integrations/_runner.ts lens upload
 *   3. GET the served .mp4 (200, video/mp4, body sha256 = local bytes) plus
 *      a bytes=0-1023 Range GET (206, content-range); GET the .vtt
 *      (200, text/vtt)
 *   4. DELETE ?path=<p> for every recorded written path; re-list = 0 files;
 *      each served URL answers 404
 * Cleanup (DELETE every recorded path) runs in finally on any failure and
 * the report names whatever was left. Direct list/DELETE calls authenticate
 * under the LENS_PROJECT_API_KEY_PROD identity: the key exchanges for a
 * short-lived agent token at POST /v1/auth/token (the same exchange the
 * upload command runs internally) and calls carry Bearer <token>. Env
 * values and the token are never printed.
 *
 * Run: bun --env-file=<framework-root>/.env integrations/lens/scripts/prove-mockup-video.ts
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  resolveReviewedBundle,
  stageMockupBundle
} from '../../../.claude/skills/_shared/scripts/mockup-bundle';
import {
  MANAGED_VIDEOS_REL,
  RECIPE_VERSION as VIDEO_RECIPE_VERSION,
  SOURCE_VIDEOS_REL,
  VIDEO_MAP_REL,
  VIDEO_USES_REL,
  type VideoMap
} from '../../../.claude/skills/_shared/scripts/video-intake-optimizer';
import { exchangeAgentSession } from '../../_internal/auth';
import { buildLensExchangePayload, lensProjectRoute } from '../shared';
import lensConfig from '../config.yaml';

const API_BASE = 'https://tamdoma-lens-api-production.withered-silence-050f.workers.dev';
const API_BASE_PATH = '/v1';
const SERVED_BASE = 'https://mockups.tamdoma.ai/lens-upload-verification/';
const RUNNER = path.resolve(import.meta.dir, '../../_runner.ts');
const API_KEY_ENV = 'LENS_PROJECT_API_KEY_PROD';
const PROJECT_ID_ENV = 'LENS_PROJECT_ID_PROD';

const apiKey = process.env[API_KEY_ENV];
const projectId = process.env[PROJECT_ID_ENV];
if (!apiKey?.trim() || !projectId?.trim()) {
  console.error(`proof: missing required env vars ${API_KEY_ENV}/${PROJECT_ID_ENV}; run under bun --env-file`);
  process.exit(1);
}

interface ProofAuth {
  bearer: string;
}

let auth: ProofAuth | null = null;

const exchangeToken = async (): Promise<ProofAuth> => {
  const exchange = await exchangeAgentSession({
    baseUrl: API_BASE,
    basePath: API_BASE_PATH,
    apiKey,
    scopes: lensConfig.auth.required_scopes,
    settings: lensConfig.settings,
    profile: 'prod',
    envValues: process.env as Record<string, string>,
    config: lensConfig as Parameters<typeof exchangeAgentSession>[0]['config'],
    buildExchangePayload: buildLensExchangePayload
  });
  auth = { bearer: exchange.agentToken };
  return auth;
};

const sha256Hex = (bytes: Buffer | Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex');

const assertProof = (condition: boolean, detail: string): void => {
  if (!condition) throw new Error(detail);
};

/** Direct Lens API call on the project key (grant-bound: this project only). */
const apiFetch = async (method: string, route: string): Promise<{ status: number; body: string }> => {
  const response = await fetch(`${API_BASE}${API_BASE_PATH}${route}`, {
    method,
    headers: { authorization: `Bearer ${(auth ?? (await exchangeToken())).bearer}` }
  });
  return { status: response.status, body: await response.text() };
};

const listMockupPaths = async (): Promise<string[]> => {
  const route = lensProjectRoute(projectId, '/mockups');
  const { status, body } = await apiFetch('GET', route);
  assertProof(status === 200, `GET ${route} -> ${status}: ${body.slice(0, 200)}`);
  const payload = JSON.parse(body) as { files: { path: string }[] };
  return payload.files.map((file) => file.path).sort();
};

const deleteMockupPath = async (mockupPath: string): Promise<number> => {
  const route = `${lensProjectRoute(projectId, '/mockups')}?path=${encodeURIComponent(mockupPath)}`;
  const { status, body } = await apiFetch('DELETE', route);
  assertProof(status === 200, `DELETE ${mockupPath} -> ${status}: ${body.slice(0, 200)}`);
  return status;
};

const servedUrl = (mockupPath: string): string =>
  `${SERVED_BASE}${mockupPath.split('/').map(encodeURIComponent).join('/')}`;

const writeRepoFile = (root: string, rel: string, bytes: Buffer | string): void => {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
};

const ffmpegPath = (): string => {
  const loaded: unknown = createRequire(import.meta.url)('ffmpeg-static');
  const resolved = typeof loaded === 'string' ? loaded : (loaded as { default?: unknown }).default;
  if (typeof resolved !== 'string' || !fs.existsSync(resolved)) {
    throw new Error('ffmpeg-static resolved no usable binary; run bun install');
  }
  return resolved;
};

interface SeededSpec {
  root: string;
  mp4Bytes: Buffer;
  deliveredMp4: string;
  deliveredVtt: string;
}

/** Same tree shape as the U1 test fixture seedVideoSpec with one content
 * use and real bytes: ffmpeg lavfi MP4, sharp webp poster, a WebVTT
 * companion. Source and managed output share the mp4 bytes; the map records
 * the real hashes so staging never reruns the optimizer. */
const seedVideoSpec = async (): Promise<SeededSpec> => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'prove-mockup-video-'));
  const sourceRel = `${SOURCE_VIDEOS_REL}/clips/lens-proof.mp4`;
  const sourceAbs = path.join(root, sourceRel);
  fs.mkdirSync(path.dirname(sourceAbs), { recursive: true });
  const ffmpeg = spawnSync(ffmpegPath(), [
    '-v', 'error',
    '-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=30:duration=1',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-y', sourceAbs
  ], { encoding: 'utf8' });
  assertProof(ffmpeg.status === 0,
    `ffmpeg lavfi encode failed (exit ${String(ffmpeg.status)}): ${ffmpeg.stderr.trim().slice(0, 400)}`);
  const mp4Bytes = fs.readFileSync(sourceAbs);

  const poster = await sharp({
    create: { width: 320, height: 240, channels: 3, background: { r: 24, g: 80, b: 160 } }
  }).webp().toBuffer();
  const vtt = Buffer.from('WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nLens transport proof.\n');

  const sourceVttRel = `${SOURCE_VIDEOS_REL}/clips/lens-proof-en.vtt`;
  const outRel = `${MANAGED_VIDEOS_REL}/clips/lens-proof.mp4`;
  const posterRel = `${MANAGED_VIDEOS_REL}/clips/lens-proof.webp`;
  const vttRel = `${MANAGED_VIDEOS_REL}/clips/lens-proof-en.vtt`;
  writeRepoFile(root, sourceVttRel, vtt);
  writeRepoFile(root, outRel, mp4Bytes);
  writeRepoFile(root, posterRel, poster);
  writeRepoFile(root, vttRel, vtt);
  writeRepoFile(root, VIDEO_USES_REL, JSON.stringify({
    uses: [{
      use_id: 'lens-proof',
      source_path: sourceRel,
      role: 'content',
      captions: [{ path: sourceVttRel, language: 'en', label: 'English' }],
      text_alternative: 'A one-second synthetic test clip proving Lens transport.'
    }]
  }));
  const map: VideoMap = {
    revision: `proof-${sha256Hex(mp4Bytes).slice(0, 8)}`,
    recipe_version: VIDEO_RECIPE_VERSION,
    uses: [{
      use_id: 'lens-proof',
      role: 'content',
      source_path: sourceRel,
      source_hash: sha256Hex(mp4Bytes),
      audio_tracks: 0,
      output_path: outRel,
      output_hash: sha256Hex(mp4Bytes),
      bytes: mp4Bytes.length,
      poster: posterRel,
      captions: [{ path: vttRel, hash: sha256Hex(vtt), language: 'en', label: 'English' }],
      text_alternative: 'A one-second synthetic test clip proving Lens transport.',
      quality_judgment: { verdict: 'acceptable', reasons: ['proof fixture: synthetic clip'] }
    }],
    holds: []
  };
  writeRepoFile(root, VIDEO_MAP_REL, `${JSON.stringify(map, null, 2)}\n`);
  return {
    root,
    mp4Bytes,
    deliveredMp4: 'assets/videos/clips/lens-proof.mp4',
    deliveredVtt: 'assets/videos/clips/lens-proof-en.vtt'
  };
};

const runUpload = (bundleDir: string): void => {
  const run = Bun.spawnSync(
    [process.execPath, RUNNER, 'lens', 'upload', '--dir', bundleDir, '--agent-acknowledged-write', 'true'],
    { cwd: process.cwd() }
  );
  const stdout = run.stdout.toString().trim();
  const stderr = run.stderr.toString().trim();
  console.log(`upload runner: exit ${run.exitCode}`);
  if (run.exitCode !== 0) {
    throw new Error(`lens upload failed (exit ${run.exitCode}): ${stderr || stdout.slice(0, 400)}`);
  }
  const result = JSON.parse(stdout) as { ok?: unknown; written?: { path: string }[] };
  assertProof(result.ok === true, `lens upload result not ok: ${stdout.slice(0, 400)}`);
  for (const written of result.written ?? []) {
    console.log(`upload runner wrote: ${written.path}`);
  }
};

const getServed = async (mockupPath: string, headers?: Record<string, string>): Promise<Response> =>
  fetch(servedUrl(mockupPath), { headers });

const main = async (): Promise<number> => {
  let failed = false;
  let uploaded = false;
  const seeded = await seedVideoSpec();
  const bundleDir = path.join(seeded.root, 'bundle');
  const staged = await stageMockupBundle(seeded.root, bundleDir);
  const resolved = resolveReviewedBundle(bundleDir);
  console.log(`staged: ${staged.staged} files, provenance ${staged.provenance_path}`);
  console.log(`video_groups: ${resolved.video_groups.map((group) => group.use_id).join(', ')}`);
  console.log(`local mp4: ${seeded.deliveredMp4} ${seeded.mp4Bytes.length} bytes sha256 ${sha256Hex(seeded.mp4Bytes)}`);

  // Preflight (grant bound): the project must start empty; otherwise stop
  // and name the leftovers without uploading or deleting anything.
  const remoteBefore = await listMockupPaths();
  console.log(`preflight: remote files = ${remoteBefore.length}`);
  if (remoteBefore.length > 0) {
    console.log('preflight: STOP, project not empty, leftover paths:');
    for (const leftover of remoteBefore) console.log(`  ${leftover}`);
    return 1;
  }

  try {
    // Set before the spawn: a failed upload can still have written remote
    // paths, and the grant requires deleting whatever this run wrote.
    uploaded = true;
    runUpload(bundleDir);
    const remoteAfter = await listMockupPaths();
    console.log(`remote files after upload = ${remoteAfter.length}`);
    for (const remotePath of remoteAfter) console.log(`  ${remotePath}`);
    assertProof(remoteAfter.includes(seeded.deliveredMp4), `remote list missing ${seeded.deliveredMp4}`);
    assertProof(remoteAfter.includes(seeded.deliveredVtt), `remote list missing ${seeded.deliveredVtt}`);

    const mp4 = await getServed(seeded.deliveredMp4);
    const mp4Body = Buffer.from(await mp4.arrayBuffer());
    console.log(`GET ${seeded.deliveredMp4} -> ${mp4.status} content-type=${mp4.headers.get('content-type')} bytes=${mp4Body.length} sha256=${sha256Hex(mp4Body)}`);
    assertProof(mp4.status === 200, `served mp4 status ${mp4.status}`);
    assertProof(mp4.headers.get('content-type')?.startsWith('video/mp4') === true,
      `served mp4 content-type ${mp4.headers.get('content-type')}`);
    assertProof(sha256Hex(mp4Body) === sha256Hex(seeded.mp4Bytes), 'served mp4 body differs from local bytes');

    const range = await getServed(seeded.deliveredMp4, { range: 'bytes=0-1023' });
    const rangeBody = Buffer.from(await range.arrayBuffer());
    console.log(`GET ${seeded.deliveredMp4} Range bytes=0-1023 -> ${range.status} content-range=${range.headers.get('content-range')} bytes=${rangeBody.length}`);
    assertProof(range.status === 206, `range status ${range.status}`);
    assertProof((range.headers.get('content-range') ?? '').startsWith('bytes 0-1023/'),
      `range content-range ${range.headers.get('content-range')}`);
    assertProof(rangeBody.length === 1024, `range body ${rangeBody.length} bytes`);

    const vtt = await getServed(seeded.deliveredVtt);
    console.log(`GET ${seeded.deliveredVtt} -> ${vtt.status} content-type=${vtt.headers.get('content-type')}`);
    await vtt.arrayBuffer();
    assertProof(vtt.status === 200, `served vtt status ${vtt.status}`);
    assertProof(vtt.headers.get('content-type')?.startsWith('text/vtt') === true,
      `served vtt content-type ${vtt.headers.get('content-type')}`);
  } catch (error) {
    console.error(`proof step failed: ${error instanceof Error ? error.message : String(error)}`);
    failed = true;
  } finally {
    // Grant cleanup: every remote path present now was written by this run
    // (preflight proved the project empty); delete each before reporting.
    if (uploaded) {
      try {
        const targets = await listMockupPaths();
        for (const target of targets) {
          const status = await deleteMockupPath(target);
          console.log(`DELETE ${target} -> ${status}`);
        }
        const remoteEnd = await listMockupPaths();
        console.log(`remote files after delete = ${remoteEnd.length}`);
        for (const target of targets) {
          const gone = await getServed(target);
          await gone.arrayBuffer();
          console.log(`GET ${target} after delete -> ${gone.status}`);
          assertProof(gone.status === 404, `${target} still served with ${gone.status}`);
        }
        if (remoteEnd.length > 0) {
          failed = true;
          console.log('leftover paths after cleanup:');
          for (const leftover of remoteEnd) console.log(`  ${leftover}`);
        }
      } catch (error) {
        failed = true;
        console.error(`cleanup failed: ${error instanceof Error ? error.message : String(error)}`);
        console.error('leftover paths could not be confirmed; re-run the list on this project');
      }
    }
  }

  console.log(failed ? 'PROOF FAILED' : 'PROOF PASSED');
  return failed ? 1 : 0;
};

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`proof aborted: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
);
