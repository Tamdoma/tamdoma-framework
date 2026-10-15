// Bun server for the upload-field fixture: serves static files and
// upload-page.html assembled from the canonical
// _shared/libraries/formspark/upload-field.html snippet, plus the real
// dev-cf-workers-deploy/kit/upload-worker.mjs on /_uploads over fake R2 and
// rate-limit bindings. Run: bun upload-serve.mjs
//
// Env: UPLOAD_SNIPPET (snippet path), UPLOAD_SETTINGS (kit JSON path),
// UPLOAD_WORKER (worker module path), UPLOAD_CSP (header value), PORT.
// When the snippet or worker is absent the page serves without upload
// markup and /_uploads answers 503, so specs observe a real failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 0);
const SNIPPET = process.env.UPLOAD_SNIPPET ?? '';
const CSP = process.env.UPLOAD_CSP ?? '';

const DEFAULTS = {
  uploadPath: '/_uploads',
  downloadPrefix: '/_uploads/',
  r2Binding: 'UPLOADS',
  rateLimits: {
    uploadIp: { binding: 'UPLOAD_IP_LIMIT' },
    uploadSite: { binding: 'UPLOAD_SITE_LIMIT' },
    downloadIp: { binding: 'DOWNLOAD_IP_LIMIT' },
  },
  types: { pdf: 'application/pdf', dxf: 'application/dxf' },
  maxFileBytes: 15728640,
  maxFiles: 5,
  retentionDays: 30,
};

let settings = DEFAULTS;
try {
  settings = JSON.parse(fs.readFileSync(process.env.UPLOAD_SETTINGS, 'utf8'));
} catch {
  // Defaults stand; token substitution still works for tests that do not
  // exercise the worker.
}

function subst(text) {
  return text
    .replaceAll('%%UPLOAD_FIELD%%', 'crtezi')
    .replaceAll('%%UPLOAD_PATH%%', settings.uploadPath)
    .replaceAll('%%UPLOAD_ACCEPT%%', Object.keys(settings.types).map((t) => '.' + t).join(','))
    .replaceAll('%%UPLOAD_MAX_BYTES%%', String(settings.maxFileBytes))
    .replaceAll('%%UPLOAD_MAX_FILES%%', String(settings.maxFiles))
    .replaceAll('%%UPLOAD_RETENTION_DAYS%%', String(settings.retentionDays));
}

let workerFetch = null;
try {
  const mod = await import(process.env.UPLOAD_WORKER ?? '');
  workerFetch = mod.default.fetch.bind(mod.default);
} catch {
  workerFetch = null;
}

const objects = new Map();
const allowAll = { limit: async () => ({ success: true }) };
const fakeEnv = {
  ASSETS: { fetch: async () => new Response('asset not found', { status: 404 }) },
  [settings.r2Binding ?? DEFAULTS.r2Binding]: {
    put: async (key, bytes, opts) => {
      objects.set(key, { body: bytes, http: opts?.httpMetadata ?? {}, meta: opts?.customMetadata ?? {} });
    },
    get: async (key) => {
      const o = objects.get(key);
      if (!o) return null;
      return {
        writeHttpMetadata: (headers) => {
          if (o.http.contentType) headers.set('content-type', o.http.contentType);
        },
        customMetadata: o.meta,
        body: o.body,
      };
    },
  },
};
for (const limiter of Object.values(settings.rateLimits ?? DEFAULTS.rateLimits)) {
  fakeEnv[limiter.binding] = allowAll;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
};

const server = Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  fetch: async (req) => {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === settings.uploadPath || pathname.startsWith(settings.downloadPrefix)) {
      if (workerFetch === null) {
        return new Response('{"error":"kit worker unavailable"}', { status: 503, headers: { 'content-type': 'application/json' } });
      }
      return workerFetch(req, fakeEnv);
    }
    if (pathname === '/' || pathname === '/upload-page.html') {
      let skeleton = fs.readFileSync(path.join(dir, 'upload-page.html'), 'utf8');
      let block = '';
      try {
        block = subst(fs.readFileSync(SNIPPET, 'utf8'));
      } catch {
        block = '<!-- upload snippet missing -->';
      }
      const headers = { 'content-type': 'text/html; charset=utf-8' };
      if (CSP !== '') headers['content-security-policy'] = CSP;
      return new Response(skeleton.replace('<!--UPLOAD-BLOCK-->', block), { status: 200, headers });
    }
    const filePath = path.join(dir, pathname);
    if (!filePath.startsWith(dir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      return new Response('not found', { status: 404 });
    }
    return new Response(fs.readFileSync(filePath), {
      status: 200,
      headers: { 'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' },
    });
  },
});

console.log('upload fixture server listening on ' + server.url);

// Match serve.mjs: exit when the spawning process closes our stdin.
process.stdin.on('end', () => process.exit(0));
try {
  const stdinStat = fs.fstatSync(0);
  if (stdinStat.isFIFO() || stdinStat.isSocket()) process.stdin.resume();
} catch {
  // fd 0 closed entirely.
}
