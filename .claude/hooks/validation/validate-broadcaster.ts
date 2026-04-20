#!/usr/bin/env bun
/**
 * BROADCASTER VALIDATION
 *
 * Validates that Discord webhook is configured before allowing
 * cast-broadcast-framework-update to spawn. This is a BLOCKING validation -
 * if webhook is not configured, the spawn is prevented.
 *
 * Called from pretool-task.js when broadcaster spawn is detected.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';

const ENV_PATH: string = resolveInRepo('.claude', '.env');
const SETUP_GUIDE: string = '.claude/skills/cast-broadcast-framework-update/libraries/setup-guide.md';

interface BroadcasterValidationResult {
  allowed: boolean;
  configured?: boolean;
  message: string | null;
}

/**
 * Check if task content indicates a broadcaster spawn
 */
export function isBroadcasterSpawn(taskContent: string, subagentType: string | null | undefined): boolean {
  // Check subagent_type parameter (new naming convention)
  if (subagentType === 'cast-broadcast-framework-update') {
    return true;
  }

  // Check task content for broadcaster mentions
  const content = taskContent.toLowerCase();
  return (
    content.includes('cast-broadcast') ||
    content.includes('broadcast-framework-update') ||
    (content.includes('broadcast') && content.includes('discord'))
  );
}

/**
 * Validate webhook configuration
 */
export function validateWebhookConfig(): BroadcasterValidationResult {
  // Check if .env exists
  if (!fs.existsSync(ENV_PATH)) {
    emit('BLOCK', 'broadcaster', 'Discord webhook not configured; .env file missing', { guide: SETUP_GUIDE });
    return {
      allowed: false,
      configured: false,
      message: '[tamdoma][BLOCK][broadcaster] .env file missing; copy .env.example and add DISCORD_WEBHOOK_URL'
    };
  }

  // Read .env and look for DISCORD_WEBHOOK_URL
  let envContent: string;
  try {
    envContent = fs.readFileSync(ENV_PATH, 'utf8');
  } catch (e) {
    return {
      allowed: false,
      configured: false,
      message: `[validate-broadcaster] BLOCKED: Cannot read .env file: ${(e as Error).message}`
    };
  }

  // Parse DISCORD_WEBHOOK_URL
  const match = envContent.match(/^DISCORD_WEBHOOK_URL=(.+)$/m);

  if (!match || !match[1] || match[1].trim() === '') {
    emit('BLOCK', 'broadcaster', 'DISCORD_WEBHOOK_URL not set in .env', { guide: SETUP_GUIDE });
    return {
      allowed: false,
      configured: false,
      message: '[tamdoma][BLOCK][broadcaster] DISCORD_WEBHOOK_URL empty in .env'
    };
  }

  const webhookUrl: string = match[1].trim();

  // Validate URL format
  const urlPattern = /^https:\/\/discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;
  if (!urlPattern.test(webhookUrl)) {
    emit('BLOCK', 'broadcaster', 'Invalid webhook URL format', { url_prefix: webhookUrl.substring(0, 40) });
    return {
      allowed: false,
      configured: true,
      message: '[tamdoma][BLOCK][broadcaster] Invalid webhook URL format; expected https://discord.com/api/webhooks/...'
    };
  }

  // All checks passed
  return {
    allowed: true,
    configured: true,
    message: null
  };
}

/**
 * Main validation function called from pretool-task.js
 */
export function validateBroadcaster(taskContent: string, subagentType: string | null | undefined): BroadcasterValidationResult {
  // Check if this is a broadcaster spawn
  if (!isBroadcasterSpawn(taskContent, subagentType)) {
    return { allowed: true, message: null };
  }

  // Validate webhook configuration
  return validateWebhookConfig();
}

// CLI entry point for testing
if (require.main === module) {
  const result = validateWebhookConfig();
  if (result.allowed) {
    console.log('[validate-broadcaster] Webhook configured correctly');
    process.exit(0);
  } else {
    console.error(result.message);
    process.exit(1);
  }
}
