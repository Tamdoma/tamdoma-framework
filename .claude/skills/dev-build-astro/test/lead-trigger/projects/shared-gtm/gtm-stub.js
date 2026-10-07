// GTM stub emulating a Page View trigger + generate_lead tag reading dlv vars.
window.__leads = window.__leads || [];
(function () {
  var pathname = window.location.pathname;
  if (pathname !== '/thank-you/' && pathname !== '/thank-you') return;
  var params = new URLSearchParams(window.location.search || '');
  if (!params.has('form')) return;
  var formName = '';
  var formLocation = '';
  var dl = window.dataLayer || [];
  for (var i = dl.length - 1; i >= 0; i--) {
    var e = dl[i];
    if (e && typeof e === 'object' && ('form_name' in e || 'form_location' in e)) {
      if (typeof e.form_name === 'string') formName = e.form_name;
      if (typeof e.form_location === 'string') formLocation = e.form_location;
      break;
    }
  }
  window.__leads.push({ event: 'generate_lead', form_name: formName, form_location: formLocation });
})();
