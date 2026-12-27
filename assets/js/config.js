/* Studio configuration — set LinkedIn URL here once created. */
(function () {
  'use strict';

  window.LOCWEB_CONFIG = {
    linkedin: '',
  };

  function applySocialConfig() {
    var linkedinUrl = (window.LOCWEB_CONFIG.linkedin || '').trim();
    var anchor = document.querySelector('[data-social="linkedin"]');
    if (!anchor) return;
    if (linkedinUrl && /^https:\/\/(www\.)?linkedin\.com\//i.test(linkedinUrl)) {
      anchor.setAttribute('href', linkedinUrl);
      anchor.removeAttribute('hidden');
    } else {
      anchor.removeAttribute('href');
      anchor.setAttribute('hidden', '');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applySocialConfig);
  } else {
    applySocialConfig();
  }
})();
