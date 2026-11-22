// Thank-you lead seed. Inlined in <head> after the GTM snippet; the lead trigger fires on
// DOM Ready, after Tag Manager has read this push.
// Call initStatusLead({transport, forms}) where transport is 'gtm', 'ga4-direct', or 'none'.
// Transport is the stamped argument only; never sniff the DOM for gtm.js (consent-deferred
// injection still receives the lead because dataLayer.push queues before the container loads).
(function () {
  function initStatusLead(opts) {
    var transport = opts.transport;
    var forms = opts.forms || [];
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
    var formName = params.get('form_name');
    if (!formName) {
      var entry = forms.find(function (f) { return f.key === formKey; });
      formName = entry ? entry.name : formKey;
    }
    var lead = { form_name: formName };
    var loc = params.get('form_location');
    if (loc) lead.form_location = loc;
    if (transport === 'gtm') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(lead); // GTM: DOM Ready trigger fires the generate_lead tag reading dlv vars
    } else if (transport === 'ga4-direct') {
      window.dataLayer = window.dataLayer || [];
      function gtag() { window.dataLayer.push(arguments); }
      gtag('event', 'generate_lead', lead);
    }
    // 'none' or absent transport: flag + strip only, no push of any kind.
  }
  window.initStatusLead = initStatusLead;
})();
