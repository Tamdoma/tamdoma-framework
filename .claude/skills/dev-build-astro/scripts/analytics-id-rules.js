const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;
const GA4_ID_PATTERN = /^G-[A-Z0-9]+$/;
const DENYLIST = new Set(['GTM-XXXXXXX', 'G-XXXXXXXXXX', '', 'undefined']);

module.exports = {
  GTM_ID_PATTERN,
  GA4_ID_PATTERN,
  DENYLIST
};
