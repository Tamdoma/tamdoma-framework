#!/usr/bin/env bun
// In-process blepsis adapter for the consent-ad-signals suite
// (cut-heavy-astro-deploy review F2). The production script-execution gate
// spawns `blepsis` by name; on PATH this adapter shadows the real install.
// open_tab starts a daemon holding one live node:vm page context in memory,
// so every later invocation evaluates the gate's production expressions
// verbatim against the same page state a browser would carry: real script
// execution, accumulated dataLayer, persistent localStorage across
// navigations, window/document listener separation. Nothing in the adapter
// reimplements a gate decision; it is a page runtime, not a model of the
// consent contract.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import vm from 'node:vm';

const PORT_PATH = process.env.VM_ADAPTER_PORT_PATH || join(tmpdir(), `vm-adapter-port-${process.env.USER}.json`);

// ---------------------------------------------------------------------------
// daemon mode: `node blepsis-vm-adapter.mjs --daemon`
// ---------------------------------------------------------------------------

function extractInlineScripts(html) {
  const scripts = [];
  const pattern = /<script>([\s\S]*?)<\/script>/g;
  for (;;) {
    const match = pattern.exec(html);
    if (match === null) break;
    scripts.push(match[1]);
  }
  return scripts;
}

function extractExternalScripts(html) {
  const srcs = [];
  const pattern = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
  for (;;) {
    const match = pattern.exec(html);
    if (match === null) break;
    srcs.push(match[1]);
  }
  return srcs;
}

async function fetchText(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

// One live page: the vm context plus the harness hooks the adapter needs.
class VmPage {
  constructor(storage) {
    // localStorage persists across navigations, exactly as a browser profile.
    this.storage = storage;
    this.context = null;
    this.documentListeners = {};
    this.windowListeners = {};
    this.banner = null;
    this.networkLog = [];
  }

  async navigate(url) {
    const response = await fetch(url);
    const html = await response.text();
    this.networkLog.push({ name: url, type: 'document', duration: 12, size: html.length });
    this.url = url;
    this.documentListeners = {};
    this.windowListeners = {};
    this.buildContext(html, url);
    // Inline scripts run in order during parse; external scripts execute as
    // they arrive. Both orders are preserved: inline first, externals after,
    // then DOMContentLoaded, matching a parser-inserted script order.
    for (const script of extractInlineScripts(html)) {
      vm.runInContext(script, this.context, { filename: 'page-inline.js' });
    }
    for (const src of extractExternalScripts(html)) {
      const absolute = new URL(src, url).href;
      const body = await fetchText(absolute);
      if (body !== null) {
        this.networkLog.push({ name: absolute, type: 'script', duration: 8, size: body.length });
        try {
          vm.runInContext(body, this.context, { filename: absolute });
        } catch {
          // a loader that fails to parse or run dies silently, as in a browser
        }
      } else {
        this.networkLog.push({ name: absolute, type: 'script', duration: 3, size: 0 });
      }
    }
    await this.drainPending();
    for (const fn of this.documentListeners.DOMContentLoaded ?? []) fn({});
  }

  // Scripts the page injects dynamically (the consent accept click injects
  // the gtag loader) execute as they are appended in a browser. The append
  // is synchronous and the fetch is not, so they drain after every eval.
  async drainPending() {
    const pending = this.pendingScripts.splice(0);
    for (const src of pending) {
      const absolute = new URL(src, this.url).href;
      const body = await fetchText(absolute);
      if (body !== null) {
        this.networkLog.push({ name: absolute, type: 'script', duration: 8, size: body.length });
        try {
          vm.runInContext(body, this.context, { filename: absolute });
        } catch {
          // same silent death for injected loaders
        }
      } else {
        this.networkLog.push({ name: absolute, type: 'script', duration: 3, size: 0 });
      }
    }
  }

  buildContext(html, url) {
    const self = this;
    this.pendingScripts = [];
    const dataLayer = [];
    const storageMap = this.storage;
    const hasMarker = (marker) => html.includes(marker);

    class ElementShim {
      constructor(selector) {
        this.selector = selector;
      }
      closest(selector) {
        return this.selector === selector ? this : null;
      }
    }

    const makeBannerControl = (selector) => ({
      click() {
        for (const fn of self.documentListeners.click ?? []) {
          fn({ target: new ElementShim(selector) });
        }
      },
      getClientRects() {
        return self.banner && self.banner.style.display !== 'none' && !self.banner.removed ? [1] : [];
      },
    });

    this.banner = hasMarker('id="consent-banner"')
      ? {
          style: { display: '' },
          removed: false,
          remove() {
            this.removed = true;
            this.style.display = 'none';
          },
        }
      : null;

    const acceptControl = hasMarker('data-consent-accept') ? makeBannerControl('[data-consent-accept]') : null;
    const rejectControl = hasMarker('data-consent-reject') ? makeBannerControl('[data-consent-reject]') : null;

    const documentShim = {
      addEventListener(type, fn) {
        (self.documentListeners[type] ??= []).push(fn);
      },
      getElementById(id) {
        return id === 'consent-banner' ? self.banner : null;
      },
      querySelector(selector) {
        if (selector === '[data-consent-accept]') return acceptControl;
        if (selector === '[data-consent-reject]') return rejectControl;
        return null;
      },
      createElement(tag) {
        const element = { tagName: tag, src: '', async: false };
        return element;
      },
      head: {
        appendChild(element) {
          if (element && typeof element.src === 'string' && element.src !== '') {
            self.pendingScripts.push(element.src);
          }
        },
      },
    };

    class CustomEventShim {
      constructor(type, init) {
        this.type = type;
        this.detail = init && init.detail;
      }
    }

    const sandbox = {
      document: documentShim,
      localStorage: {
        getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
        setItem: (key, value) => storageMap.set(key, String(value)),
        removeItem: (key) => storageMap.delete(key),
      },
      Element: ElementShim,
      CustomEvent: CustomEventShim,
      dataLayer,
      console,
      location: new URL(url),
    };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = (type, fn) => {
      (self.windowListeners[type] ??= []).push(fn);
    };
    sandbox.window.dispatchEvent = (event) => {
      // Browser semantics: dispatching on window reaches only window
      // listeners; a document-registered bridge never fires.
      for (const fn of self.windowListeners[event.type] ?? []) fn(event);
      return true;
    };
    sandbox.addEventListener = sandbox.window.addEventListener;
    sandbox.dispatchEvent = sandbox.window.dispatchEvent;
    this.context = vm.createContext(sandbox);
    // The page's dataLayer after scripts run is whatever object the scripts
    // use; the sandbox seed array is the same object unless reassigned.
    this.dataLayer = dataLayer;
  }

  evaluate(expression) {
    // JSON.stringify the result the way blepsis prints eval results: the
    // gate parses one line of stdout. Undefined prints as an empty line.
    const result = vm.runInContext(expression, this.context, { filename: 'gate-eval.js' });
    if (result === undefined) return '';
    if (typeof result === 'string') return result;
    return JSON.stringify(result);
  }
}

async function runDaemon() {
  const storage = new Map();
  const page = new VmPage(storage);
  let navigated = false;

  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      const { op, args } = JSON.parse(body);
      let output = '';
      let code = 0;
      try {
        if (op === 'navigate') {
          await page.navigate(args[0]);
          navigated = true;
          output = `Navigated to ${args[0]}`;
        } else if (op === 'eval') {
          if (!navigated) throw new Error('eval before navigate');
          output = page.evaluate(args[0]);
          await page.drainPending();
        } else if (op === 'network') {
          output = page.networkLog
            .map((entry) => `${String(entry.duration).padStart(5)}ms  ${String(entry.size || '?').padStart(8)}B  ${entry.type.padEnd(8)}  ${entry.name}`)
            .join('\n');
        } else if (op === 'stop') {
          res.writeHead(200, { 'content-type': 'application/json', connection: 'close' });
          res.end(JSON.stringify({ code: 0, stdout: '' }), () => process.exit(0));
          return;
        } else {
          code = 2;
          output = `unknown op: ${op}`;
        }
      } catch (error) {
        code = 1;
        output = String(error && error.message ? error.message : error);
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ code, stdout: output }));
    });
  });

  server.listen(0, '127.0.0.1', () => {
    writeFileSync(PORT_PATH, JSON.stringify({ port: server.address().port, pid: process.pid }));
  });
}

// ---------------------------------------------------------------------------
// CLI mode: the surface the gate spawns
// ---------------------------------------------------------------------------

async function post(op, args) {
  const { port } = JSON.parse(readFileSync(PORT_PATH, 'utf8'));
  const response = await fetch(`http://127.0.0.1:${port}/`, {
    method: 'POST',
    body: JSON.stringify({ op, args }),
  });
  return await response.json();
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === '--daemon') {
    await runDaemon();
    return;
  }

  if (command === 'open_tab') {
    if (existsSync(PORT_PATH)) unlinkSync(PORT_PATH);
    // The CLI runs under bun for cheap spawns; the daemon runs under node
    // because Bun's node:vm coverage is partial and the page runtime must
    // be exact.
    const child = spawn(process.env.VM_ADAPTER_NODE || 'node', [new URL(import.meta.url).pathname, '--daemon'], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if (existsSync(PORT_PATH)) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (!existsSync(PORT_PATH)) {
      console.error(JSON.stringify({ name: 'BrowserCoreError', code: 'browser_launch_failed', retryable: true, message: 'vm adapter daemon did not announce its port' }));
      process.exit(1);
    }
    console.log('Opened new tab: vmtab1  about:blank');
    return;
  }

  if (command === 'navigate') {
    const result = await post('navigate', [args[1]]);
    if (result.code !== 0) {
      console.error(result.stdout);
      process.exit(result.code);
    }
    console.log(result.stdout);
    return;
  }

  if (command === 'eval') {
    const result = await post('eval', [args.slice(1).join(' ')]);
    if (result.code !== 0) {
      console.error(result.stdout);
      process.exit(result.code);
    }
    if (result.stdout !== '') console.log(result.stdout);
    return;
  }

  if (command === 'network') {
    const result = await post('network', []);
    console.log(result.stdout);
    return;
  }

  if (command === 'stop') {
    try {
      await post('stop', []);
    } catch {
      // the daemon exits on stop; a connection reset is a clean stop
    }
    return;
  }

  console.error(`unknown vm adapter command: ${command}`);
  process.exit(2);
}

main().catch((error) => {
  console.error(String(error && error.message ? error.message : error));
  process.exit(1);
});
