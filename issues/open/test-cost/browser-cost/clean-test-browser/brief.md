# Brief: clean-test-browser

## What
Test browsers load no desktop extensions or desktop profile: page-measure and Playwright lanes use the Playwright-managed Chromium resolved from the installed @playwright/test (package.json:242), never a user-specific cache path (B); playback-probe stays the one real-Chrome lane for codecs (playback-probe.test.ts:70/:108) (B).

## Why
page-measure launches desktop /usr/lib/chromium, which loads 3 desktop extensions (copy-url, yt-dlp, whatsapp-slim) into every test profile (forks/browser-cost.md Findings, C).

## Done-criteria
1. A browser started by any test lane loads no extension.
2. No test code names a user-specific browser cache path; a machine without desktop Chromium still runs those lanes, or fails once naming the missing Playwright browser.
3. playback-probe still exercises real Chrome for the codec cases that need it.
4. The `test_changed` and `cheap` checks pass.
