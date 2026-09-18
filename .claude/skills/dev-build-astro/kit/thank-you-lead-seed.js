// Thank-you lead seed. Runs in <head> after the GTM snippet, before gtm.js executes.
// First load with ?form=<key>: mark session, push lead params. Repeat load: strip
// the params from the URL so the GTM Page View trigger cannot refire.
(function () {
  var params = new URLSearchParams(window.location.search);
  var formKey = params.get('form');
  if (!formKey) return;
  var flag = 'lead:' + formKey;
  if (sessionStorage.getItem(flag)) {
    params.delete('form');
    params.delete('form_name');
    params.delete('form_location');
    var qs = params.toString();
    history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    return;
  }
  sessionStorage.setItem(flag, '1');
  var lead = {
    form_name: params.get('form_name') || formKey,
    form_location: params.get('form_location') || ''
  };
  window.dataLayer = window.dataLayer || [];
  if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) {
    window.dataLayer.push(lead); // GTM: Page View trigger fires the generate_lead tag reading dlv vars
  } else {
    function gtag(){ window.dataLayer.push(arguments); }
    gtag('event', 'generate_lead', lead); // ga4-direct
  }
})();
