# Consent Patterns Reference

## Regulatory Overview

| Regulation | Region | Consent Requirement | Default State |
|------------|--------|---------------------|---------------|
| GDPR | EU/EEA | Opt-in required | Denied |
| CCPA/CPRA | California | Opt-out allowed | Can be granted |
| LGPD | Brazil | Opt-in required | Denied |
| UK GDPR | UK | Opt-in required | Denied |

**Rule of thumb:** When in doubt, default to `denied` when an opt-in region
applies, Clarity is enabled, or ad tags are configured. A confirmed US-only
GA4-only config (`regions: [us]`) resolves `default: granted` without a warning.

`regions: []` means the consent rule applies to all regions and must be treated
as consent-required (fail-closed). Use `[us]` for a confirmed US-only audience.

## Consent Mode Options

### Mode: `none`

No consent management. Analytics runs immediately.

**Use when:**
- Internal tools with no external users
- B2B products with contractual agreement
- Regions with no privacy regulations

**Implementation:**
- GTM loads immediately
- All tags fire without consent check
- No cookie banner shown

### Mode: `external_cmp`

Use a third-party Consent Management Platform.

**Popular CMPs:**
- OneTrust
- Cookiebot
- TrustArc
- Usercentrics

**Use when:**
- Enterprise compliance requirements
- Multiple consent categories (analytics, marketing, personalization)
- Need audit trail for consent records

**Implementation:**
- CMP script loads first
- CMP manages consent UI
- GTM reads consent state from CMP
- Tags fire based on consent categories

**GTM Integration Pattern:**
```javascript
// CMP sets consent in dataLayer before GTM loads
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({
  'event': 'consent_update',
  'analytics_storage': 'granted',  // or 'denied'
  'ad_storage': 'denied'
});
```

### Mode: `simple_banner`

Built-in cookie consent banner for basic compliance.

**Use when:**
- Small to medium sites
- Single consent category (all-or-nothing)
- Limited compliance budget

**Implementation:**
- Banner shows on first visit
- User accepts or rejects
- Consent stored in cookie/localStorage
- GTM checks consent before firing

**Banner Requirements:**
- Clear description of what's being tracked
- Accept and Reject buttons (both visible)
- Link to privacy policy
- No pre-checked boxes
- No "dark patterns" (making reject harder)

## Google Consent Mode v2

Google's consent framework for GA4 and Google Ads.

**Consent signals:**
- `analytics_storage`: Controls GA4 cookies
- `ad_storage`: Controls Google Ads cookies
- `ad_user_data`: Controls sending user data for ads
- `ad_personalization`: Controls personalized ads

**Default denied state:**
```javascript
gtag('consent', 'default', {
  'analytics_storage': 'denied',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'wait_for_update': 500  // Wait for consent UI
});
```

**Update after user consent:**
```javascript
gtag('consent', 'update', {
  'analytics_storage': 'granted'
});
```

## Implementation Patterns

### Pattern 1: Consent-First Loading

```html
<!-- 1. Set default consent (before any tracking scripts) -->
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    'analytics_storage': 'denied'
  });
</script>

<!-- 2. Load GTM -->
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-XXXXX"></script>

<!-- 3. Consent UI updates consent state -->
```

### Pattern 2: Delayed Loading Until Consent

```javascript
// Only load GTM after consent is granted
if (hasAnalyticsConsent()) {
  loadGTM();
}

function loadGTM() {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
}
```

### Pattern 3: Cookie-Based Consent Storage

```javascript
// Check consent on page load
const consent = getCookie('analytics_consent');

if (consent === 'granted') {
  gtag('consent', 'update', { 'analytics_storage': 'granted' });
}

// Save consent when user accepts
function acceptAnalytics() {
  setCookie('analytics_consent', 'granted', 365);
  gtag('consent', 'update', { 'analytics_storage': 'granted' });
  closeBanner();
}
```

## Testing Consent Implementation

### Checklist

- [ ] Banner appears on first visit
- [ ] Rejecting consent blocks tracking
- [ ] Accepting consent enables tracking
- [ ] Consent persists across sessions
- [ ] Consent can be withdrawn
- [ ] No tracking occurs before consent decision
- [ ] Privacy policy is accessible

### Browser DevTools Testing

1. **Clear cookies** and visit site
2. **Check Network tab** - no analytics requests before consent
3. **Accept consent** - analytics requests should appear
4. **Reject consent** - no analytics requests
5. **Revisit site** - consent state persists

### GA4 DebugView

1. Enable Debug View in GA4
2. Test with consent denied - events should not appear
3. Grant consent - events should appear
4. Verify consent state in event parameters

## Regional Considerations

### EU (GDPR)

- Opt-in required before any tracking
- Clear explanation of data use
- Easy withdrawal mechanism
- Document legal basis for processing

### California (CCPA/CPRA)

- Opt-out allowed (tracking can start, user can stop it)
- "Do Not Sell My Personal Information" link
- 12-month opt-out persistence

### Brazil (LGPD)

- Similar to GDPR
- Opt-in required
- Data Protection Officer required for some orgs

## Config Examples

### GDPR-Compliant Config

```yaml
privacy:
  consent:
    mode: simple_banner
    default: denied
    regions: [eu, uk]
```

### US-Only Site

```yaml
privacy:
  consent:
    mode: none
    default: granted
    regions: [us]
```

### Global Site with CMP

```yaml
privacy:
  consent:
    mode: external_cmp
    default: denied
    regions: [eu, uk, us_ca, br]
```
