#!/usr/bin/env bun
/**
 * DISCORD WEBHOOK SENDER
 *
 * Sends formatted framework update messages to Discord.
 * Uses dotenv for configuration and native https for requests.
 * Supports multiple webhooks for broadcasting to multiple channels.
 *
 * Usage:
 *   echo '{"summary":"...","whats_new":["...","...","..."]}' | bun discord-send.js
 *
 * Or with command line argument:
 *   bun discord-send.js '{"summary":"...","whats_new":["...","...","..."]}'
 *
 * Flags:
 *   --dry-run  Preview message without sending
 *
 * Environment:
 *   DISCORD_WEBHOOK_URL   - Primary webhook URL (required)
 *   DISCORD_WEBHOOK_URL_2 - Secondary webhook URL (optional)
 *   DISCORD_WEBHOOK_URL_3 - Tertiary webhook URL (optional)
 *   ... supports unlimited webhooks with pattern DISCORD_WEBHOOK_URL_N
 *
 * Exit codes:
 *   0 - Success (all webhooks delivered)
 *   1 - Error (configuration, validation, or any delivery failure)
 */

const https = require('https');
const path = require('path');
const fs = require('fs');
const { claudeDir, repoRoot } = require('../../../hooks/infrastructure/paths');

// Load .env from .claude folder (primary) or project root (fallback)
const ENV_PATH_CLAUDE = path.join(claudeDir(), '.env');
const ENV_PATH_ROOT = path.join(repoRoot(), '.env');

// Retry configuration
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000;

/**
 * Sleep for specified milliseconds
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Parse .env file manually (minimal dependency approach)
 * Falls back to dotenv if available
 * Checks .claude/.env first, then project root
 */
function loadEnv() {
  // Determine which .env path exists (prefer .claude/.env)
  const envPath = fs.existsSync(ENV_PATH_CLAUDE) ? ENV_PATH_CLAUDE :
                  fs.existsSync(ENV_PATH_ROOT) ? ENV_PATH_ROOT : null;

  if (!envPath) {
    return;
  }

  // Try dotenv first if installed
  try {
    require('dotenv').config({ path: envPath });
    return;
  } catch (e) {
    // dotenv not installed, parse manually
  }

  // Manual .env parsing - envPath already validated above
  if (!fs.existsSync(envPath)) {
    return;
  }
  const ENV_PATH = envPath;

  try {
    const content = fs.readFileSync(ENV_PATH, 'utf8');
    const lines = content.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();

      // Skip comments and empty lines
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }

      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();

      // Remove quotes if present
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      process.env[key] = value;
    }
  } catch (e) {
    console.error(`[discord-send] Warning: Could not parse .env: ${e.message}`);
  }
}

/**
 * Validate webhook URL format
 */
function validateWebhookUrl(url, name = 'DISCORD_WEBHOOK_URL') {
  if (!url) {
    return { valid: false, error: `${name} is not set` };
  }

  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'discord.com' && parsed.hostname !== 'discordapp.com') {
      return { valid: false, error: `${name}: URL must be a Discord webhook URL` };
    }
    if (!parsed.pathname.startsWith('/api/webhooks/')) {
      return { valid: false, error: `${name}: URL must be a Discord webhook path` };
    }
    return { valid: true };
  } catch (e) {
    return { valid: false, error: `${name}: Invalid URL: ${e.message}` };
  }
}

/**
 * Collect all webhook URLs from environment variables
 * Looks for DISCORD_WEBHOOK_URL, DISCORD_WEBHOOK_URL_2, DISCORD_WEBHOOK_URL_3, etc.
 */
function collectWebhookUrls() {
  const webhooks = [];

  // Primary webhook (required)
  if (process.env.DISCORD_WEBHOOK_URL) {
    webhooks.push({
      name: 'DISCORD_WEBHOOK_URL',
      url: process.env.DISCORD_WEBHOOK_URL
    });
  }

  // Additional webhooks (DISCORD_WEBHOOK_URL_2, _3, etc.)
  for (const key of Object.keys(process.env)) {
    if (key.match(/^DISCORD_WEBHOOK_URL_\d+$/)) {
      webhooks.push({
        name: key,
        url: process.env[key]
      });
    }
  }

  // Sort by name for consistent ordering
  webhooks.sort((a, b) => a.name.localeCompare(b.name));

  return webhooks;
}

/**
 * Validate input message structure
 */
function validateInput(data) {
  const errors = [];

  if (!data.summary || typeof data.summary !== 'string') {
    errors.push('summary is required and must be a string');
  } else if (data.summary.length > 200) {
    errors.push('summary must be under 200 characters');
  }

  if (Object.prototype.hasOwnProperty.call(data, 'whats_new_nontechie')) {
    errors.push("'whats_new_nontechie' is no longer accepted. Use 'whats_new' instead.");
  }

  if (Object.prototype.hasOwnProperty.call(data, 'whats_new_techie')) {
    errors.push("'whats_new_techie' is no longer accepted. Use 'whats_new' instead.");
  }

  if (!Array.isArray(data.whats_new)) {
    errors.push("'whats_new' is required and must be an array");
  } else if (data.whats_new.length < 3) {
    errors.push("'whats_new' must have at least 3 items");
  }

  return errors;
}

/**
 * Format message content for Discord
 */
function formatMessage(data) {
  const lines = [];

  // Test tube emoji + summary
  lines.push(`🧪 ${data.summary}`);
  lines.push('');
  for (const item of data.whats_new) {
    lines.push(`- ${item}`);
  }

  return lines.join('\n');
}

/**
 * Send message to Discord webhook
 */
function sendToDiscord(webhookUrl, content) {
  return new Promise((resolve, reject) => {
    const url = new URL(webhookUrl);

    const payload = JSON.stringify({
      content: content,
      // Prevent @everyone and @here mentions for safety
      allowed_mentions: { parse: [] }
    });

    const options = {
      hostname: url.hostname,
      port: 443,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', chunk => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true, statusCode: res.statusCode });
        } else {
          const error = new Error(`Discord API error: ${res.statusCode} - ${data}`);
          error.statusCode = res.statusCode;
          reject(error);
        }
      });
    });

    req.on('error', (e) => {
      reject(new Error(`Request failed: ${e.message}`));
    });

    // Set timeout to prevent hanging
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.write(payload);
    req.end();
  });
}

/**
 * Send with retry logic and exponential backoff
 */
async function sendWithRetry(webhookUrl, content) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await sendToDiscord(webhookUrl, content);
    } catch (e) {
      lastError = e;

      // Don't retry on validation errors (4xx except 429)
      if (e.statusCode && e.statusCode >= 400 && e.statusCode < 500 && e.statusCode !== 429) {
        throw e;
      }

      // Rate limited (429) - use longer exponential backoff
      if (e.statusCode === 429 || e.message.includes('429')) {
        const retryAfter = Math.pow(2, attempt) * INITIAL_RETRY_DELAY_MS;
        console.error(`[discord-send] Rate limited. Waiting ${retryAfter / 1000}s before retry ${attempt}/${MAX_RETRIES}`);
        await sleep(retryAfter);
        continue;
      }

      // Network/timeout errors - brief retry
      if (attempt < MAX_RETRIES) {
        const delay = attempt * INITIAL_RETRY_DELAY_MS;
        console.error(`[discord-send] Attempt ${attempt} failed: ${e.message}. Retrying in ${delay / 1000}s...`);
        await sleep(delay);
        continue;
      }
    }
  }

  throw lastError;
}

/**
 * Read input from stdin or command line
 */
async function getInput() {
  // Filter out flags from arguments
  const args = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
  
  // Check for command line argument (non-flag)
  if (args.length > 0) {
    return args[0];
  }

  // Read from stdin
  return new Promise((resolve) => {
    let data = '';

    process.stdin.setEncoding('utf8');

    // Handle piped input
    if (!process.stdin.isTTY) {
      process.stdin.on('data', chunk => {
        data += chunk;
      });

      process.stdin.on('end', () => {
        resolve(data.trim());
      });
    } else {
      // No piped input and no argument
      resolve('');
    }
  });
}

/**
 * Check for --dry-run flag
 */
function isDryRun() {
  return process.argv.includes('--dry-run');
}

/**
 * Main execution
 */
async function main() {
  const dryRun = isDryRun();

  // Load environment variables
  loadEnv();

  // Collect all webhook URLs
  const webhooks = collectWebhookUrls();

  if (!dryRun) {
    // Validate that at least one webhook is configured
    if (webhooks.length === 0) {
      console.error('[discord-send] No webhooks configured');
      console.error('[discord-send] Set DISCORD_WEBHOOK_URL in .env file');
      console.error('[discord-send] See libraries/setup-guide.md for instructions');
      process.exit(1);
    }

    // Validate all webhook URLs
    const invalidWebhooks = [];
    for (const webhook of webhooks) {
      const validation = validateWebhookUrl(webhook.url, webhook.name);
      if (!validation.valid) {
        invalidWebhooks.push(validation.error);
      }
    }

    if (invalidWebhooks.length > 0) {
      console.error('[discord-send] Invalid webhook URL(s):');
      invalidWebhooks.forEach(err => console.error(`  - ${err}`));
      process.exit(1);
    }

    console.log(`[discord-send] Broadcasting to ${webhooks.length} webhook(s)`);
  }

  // Get input
  const input = await getInput();

  if (!input) {
    console.error('[discord-send] No input provided');
    console.error('[discord-send] Usage: echo \'{"summary":"...","whats_new":["...","...","..."]}\' | bun discord-send.js');
    console.error('[discord-send] Flags: --dry-run (preview without sending)');
    process.exit(1);
  }

  // Parse input
  let data;
  try {
    data = JSON.parse(input);
  } catch (e) {
    console.error(`[discord-send] Invalid JSON input: ${e.message}`);
    process.exit(1);
  }

  // Validate input structure
  const validationErrors = validateInput(data);
  if (validationErrors.length > 0) {
    console.error('[discord-send] Validation errors:');
    validationErrors.forEach(err => console.error(`  - ${err}`));
    process.exit(1);
  }

  // Format message
  const message = formatMessage(data);

  // Check Discord's 2000 character limit
  if (message.length > 2000) {
    console.error(`[discord-send] Message too long: ${message.length} characters (max 2000)`);
    process.exit(1);
  }

  // Dry-run mode: preview and exit
  if (dryRun) {
    const webhookCount = webhooks.length || '(none configured)';
    console.log('');
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║  DRY RUN - Message preview (not sent)                        ║');
    console.log('╠══════════════════════════════════════════════════════════════╣');
    console.log('');
    console.log(message);
    console.log('');
    console.log('╠══════════════════════════════════════════════════════════════╣');
    console.log(`║  Characters: ${message.length}/2000`.padEnd(64) + '║');
    console.log(`║  Webhooks: ${webhookCount}`.padEnd(64) + '║');
    if (webhooks.length > 0) {
      for (const webhook of webhooks) {
        console.log(`║    - ${webhook.name}`.padEnd(64) + '║');
      }
    }
    console.log(`║  Status: ${message.length <= 2000 ? 'OK - within limit' : 'ERROR - too long'}`.padEnd(64) + '║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log('');
    process.exit(0);
  }

  // Send to all webhooks in parallel
  const results = await Promise.allSettled(
    webhooks.map(async (webhook) => {
      try {
        const result = await sendWithRetry(webhook.url, message);
        return { webhook: webhook.name, success: true, statusCode: result.statusCode };
      } catch (e) {
        return { webhook: webhook.name, success: false, error: e.message };
      }
    })
  );

  // Report results
  let hasFailure = false;
  for (const result of results) {
    if (result.status === 'fulfilled' && result.value.success) {
      console.log(`[discord-send] ${result.value.webhook}: Success (status ${result.value.statusCode})`);
    } else {
      hasFailure = true;
      const error = result.status === 'fulfilled' ? result.value.error : result.reason;
      console.error(`[discord-send] ${result.value?.webhook || 'unknown'}: Failed - ${error}`);
    }
  }

  process.exit(hasFailure ? 1 : 0);
}

main();
