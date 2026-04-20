#!/usr/bin/env bun

function parseArgs(argv) {
  const args = {
    urls: [],
    timeoutMs: 25000,
    maxBytes: 2_500_000,
    userAgent:
      'Mozilla/5.0 (compatible; TamdomaContentCalibration/1.0; +https://example.invalid/bot)'
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--urls') {
      i++;
      while (i < argv.length && !argv[i].startsWith('--')) {
        args.urls.push(argv[i]);
        i++;
      }
      i--;
      continue;
    }
    if (token === '--timeout-ms') {
      args.timeoutMs = Number(argv[++i]);
      continue;
    }
    if (token === '--max-bytes') {
      args.maxBytes = Number(argv[++i]);
      continue;
    }
    if (token === '--user-agent') {
      args.userAgent = argv[++i];
      continue;
    }
    if (token === '--help' || token === '-h') {
      printHelpAndExit(0);
    }
  }

  if (!args.urls.length) {
    printHelpAndExit(1);
  }

  return args;
}

function printHelpAndExit(code) {
  console.error(
    [
      'Usage:',
      '  bun competitor-content-metrics.js --urls <url1> <url2> ...',
      '',
      'Output:',
      '  JSON with per-URL wordCount and summary.avgWordCount.'
    ].join('\n')
  );
  process.exit(code);
}

function decodeHtmlEntities(text) {
  return text
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function stripBoilerplate(html) {
  return html
    .replace(/<!--([\s\S]*?)-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
}

function htmlToText(html) {
  const cleaned = stripBoilerplate(html);
  const withoutTags = cleaned.replace(/<[^>]+>/g, ' ');
  const decoded = decodeHtmlEntities(withoutTags);
  return decoded.replace(/\s+/g, ' ').trim();
}

function countWords(text) {
  const matches = text.match(/\b[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*\b/gu);
  return matches ? matches.length : 0;
}

async function fetchHtml(url, { timeoutMs, maxBytes, userAgent }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'user-agent': userAgent,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    const arrayBuffer = await res.arrayBuffer();
    const sliced = arrayBuffer.byteLength > maxBytes ? arrayBuffer.slice(0, maxBytes) : arrayBuffer;
    const html = Buffer.from(sliced).toString('utf8');

    return { ok: res.ok, status: res.status, html };
  } finally {
    clearTimeout(timer);
  }
}

function summarize(results) {
  const ok = results.filter(r => r.ok && typeof r.wordCount === 'number' && r.wordCount > 0);
  const wordCounts = ok.map(r => r.wordCount);
  const avg =
    wordCounts.length ? Math.round(wordCounts.reduce((s, n) => s + n, 0) / wordCounts.length) : null;

  return { okCount: ok.length, totalCount: results.length, avgWordCount: avg };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const results = [];

  for (const url of args.urls) {
    try {
      const { ok, status, html } = await fetchHtml(url, args);
      const text = htmlToText(html);
      results.push({ url, ok, status, wordCount: countWords(text) });
    } catch (err) {
      results.push({
        url,
        ok: false,
        status: null,
        wordCount: 0,
        error: err && err.name ? err.name : 'FetchError'
      });
    }
  }

  const output = {
    generatedAt: new Date().toISOString(),
    inputs: { urlCount: args.urls.length },
    results,
    summary: summarize(results)
  };

  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
