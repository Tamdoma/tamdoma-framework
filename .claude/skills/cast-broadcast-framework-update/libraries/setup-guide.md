# Discord Webhook Setup Guide

This guide explains how to create a Discord webhook and configure it for framework update broadcasts.

## Step 1: Create a Discord Webhook

1. Open Discord and navigate to your server
2. Right-click the channel where you want updates posted
3. Select **Edit Channel**
4. Go to **Integrations** tab
5. Click **Webhooks**
6. Click **New Webhook**
7. Give it a name (e.g., "Framework Updates")
8. Optionally set a custom avatar
9. Click **Copy Webhook URL**

## Step 2: Configure Environment

1. Copy the example environment file:
   ```bash
   cp .claude/.env.example .claude/.env
   ```

2. Open `.claude/.env` and paste your webhook URL:
   ```
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234567890/abcdefg...
   ```

3. Save the file

## Step 3: Test the Connection

Run a test broadcast:

```bash
echo '{"summary":"Test broadcast","whats_new":["Test item"],"features":["Test feature"]}' | bun .claude/cast-broadcast-framework-update/scripts/discord-send.js
```

You should see:
```
[discord-send] Success: Message sent (status 204)
```

And a message should appear in your Discord channel.

## Troubleshooting

### "DISCORD_WEBHOOK_URL is not set"

The `.claude/.env` file is missing or doesn't contain the webhook URL.

**Solution:** Create `.claude/.env` file with `DISCORD_WEBHOOK_URL=your-url`

### "URL must be a Discord webhook URL"

The URL format is incorrect.

**Solution:** Ensure the URL starts with `https://discord.com/api/webhooks/` or `https://discordapp.com/api/webhooks/`

### "Discord API error: 404"

The webhook was deleted or the URL is incorrect.

**Solution:** Create a new webhook in Discord and update `.claude/.env`

### "Discord API error: 429"

Rate limited by Discord.

**Solution:** Wait a few minutes before sending more messages. Discord allows ~30 messages per minute per webhook.

### "Request timeout"

Network issue or Discord is down.

**Solution:** Check your internet connection. Try again later.

## Security Notes

- **Never commit `.claude/.env` to version control** - It's in `.gitignore` by default
- **Don't share webhook URLs** - Anyone with the URL can post to your channel
- **Regenerate if compromised** - Delete the webhook in Discord and create a new one

## Webhook Permissions

Discord webhooks can only:
- Post messages to the specific channel
- Include embeds and attachments

They cannot:
- Read messages
- Delete messages
- Access other channels
- Mention @everyone (disabled in our script)

## Multiple Webhooks

The script supports broadcasting to multiple Discord channels simultaneously. Add numbered webhook URLs to `.claude/.env`:

```
# Primary webhook (required)
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...

# Additional webhooks (optional)
DISCORD_WEBHOOK_URL_2=https://discord.com/api/webhooks/...
DISCORD_WEBHOOK_URL_3=https://discord.com/api/webhooks/...
```

All configured webhooks will receive the broadcast in parallel. The script will:
- Validate all webhook URLs before sending
- Send to all webhooks simultaneously
- Report success/failure for each webhook individually
- Exit with error code 1 if any webhook fails

### Dry-run with Multiple Webhooks

Use `--dry-run` to preview which webhooks will receive the message:

```bash
echo '{"summary":"Test","whats_new":["Item"],"features":["Feature"]}' | bun discord-send.js --dry-run
```

Output shows all configured webhooks that would receive the message.
