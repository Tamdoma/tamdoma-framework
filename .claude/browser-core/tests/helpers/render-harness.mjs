import http from 'node:http';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, extname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import jpeg from 'jpeg-js';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ISSUE_ROOT = resolve(HERE, '..', '..', '..', '..', 'ISSUES');
const ISSUE_SLUG = '06-unify-render-engine';

function resolveParityRoot() {
  const matches = readdirSync(ISSUE_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.endsWith(`-${ISSUE_SLUG}`))
    .map((entry) => resolve(ISSUE_ROOT, entry.name, 'implementation', 'parity-fixtures'))
    .filter((candidate) => existsSync(candidate))
    .sort();
  if (matches.length === 0) {
    throw new Error(`Unable to locate parity fixtures for issue ${ISSUE_SLUG} under ${ISSUE_ROOT}`);
  }
  return matches[0];
}

export const PARITY_ROOT = resolveParityRoot();

export function listParityFixtures() {
  return readdirSync(PARITY_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function contentTypeFor(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

export async function withParityServer(run) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const filePath = resolve(PARITY_ROOT, '.' + decodeURIComponent(url.pathname));
    if (!filePath.startsWith(PARITY_ROOT)) {
      res.writeHead(403).end('forbidden');
      return;
    }
    if (!existsSync(filePath)) {
      res.writeHead(404).end('missing');
      return;
    }
    const send = () => {
      const body = readFileSync(filePath);
      res.writeHead(200, {
        'content-type': contentTypeFor(filePath),
        'cache-control': 'no-store',
      });
      res.end(body);
    };
    const delay = Number(url.searchParams.get('delay') ?? '0');
    if (Number.isFinite(delay) && delay > 0) {
      setTimeout(send, delay);
      return;
    }
    send();
  });

  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    return await run(baseUrl);
  } finally {
    await new Promise((resolvePromise) => server.close(resolvePromise));
  }
}

export function loadParityFixture(fixtureId, baseUrl) {
  const fixtureDir = join(PARITY_ROOT, fixtureId);
  const options = JSON.parse(readFileSync(join(fixtureDir, 'options.json'), 'utf8'));
  const sourceHtml = join(fixtureDir, 'source.html');
  const sourceUrl = join(fixtureDir, 'source.url');
  if (existsSync(sourceHtml)) {
    return {
      fixtureDir,
      source: readFileSync(sourceHtml, 'utf8'),
      sourceKind: 'html',
      options,
    };
  }
  if (existsSync(sourceUrl)) {
    const raw = readFileSync(sourceUrl, 'utf8').trim();
    return {
      fixtureDir,
      source: raw.startsWith('/') ? `${baseUrl}${raw}` : raw,
      sourceKind: 'url',
      options,
    };
  }
  throw new Error(`Fixture ${fixtureId} is missing source.html/source.url`);
}

export function readPngSize(buffer) {
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

export function readJpegSize(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    offset += 2 + segmentLength;
  }
  throw new Error('Unable to parse JPEG dimensions');
}

export function readImageSize(buffer, format) {
  return format === 'jpeg' ? readJpegSize(buffer) : readPngSize(buffer);
}

function decodeImage(buffer, format) {
  if (format === 'jpeg') {
    return jpeg.decode(buffer, { useTArray: true });
  }
  const png = PNG.sync.read(buffer);
  return {
    width: png.width,
    height: png.height,
    data: png.data,
  };
}

export function compareImageBuffers(expectedBuffer, actualBuffer, format) {
  const expected = decodeImage(expectedBuffer, format);
  const actual = decodeImage(actualBuffer, format);
  if (expected.width !== actual.width || expected.height !== actual.height) {
    throw new Error(
      `Image dimension mismatch: expected ${expected.width}x${expected.height}, got ${actual.width}x${actual.height}`
    );
  }
  const diff = new PNG({ width: expected.width, height: expected.height });
  const diffPixels = pixelmatch(
    expected.data,
    actual.data,
    diff.data,
    expected.width,
    expected.height,
    { threshold: 0.12 }
  );
  const totalPixels = expected.width * expected.height;
  return {
    diffPixels,
    totalPixels,
    percent: totalPixels === 0 ? 0 : (diffPixels / totalPixels) * 100,
    diffBuffer: PNG.sync.write(diff),
  };
}
