/*
 * Via Italia – site settings.
 *
 * API_URL  Your Apps Script web-app URL (ends in /exec). Leave it empty to run the
 *          PREVIEW: the real backend code runs inside your browser with demo data.
 * RATE_API Live EUR → EGP rate source (free, no key). Falls back to the manual rate
 *          from Admin → Settings when it cannot be reached.
 */
window.VI_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxrXNFVwcJ1xuKYXX9taQB9HFYcY-fJaBq8KXXIH-F6Z11HsqPR45VP7pXycaxVgUzqXA/exec',
  RATE_API: 'https://open.er-api.com/v6/latest/EUR'
};
