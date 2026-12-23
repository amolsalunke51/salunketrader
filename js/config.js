// Site settings. Edit only the values inside quotes.
window.SITE = {
  whatsapp: "919146915505",

  // Daily rates from Google Sheet:
  // 1. In Google Sheets choose File > Share > Publish to web.
  // 2. Pick the rates sheet and the format "Comma-separated values (.csv)", then Publish.
  // 3. Paste the link below. Leave it empty to use the built-in list in data/items.js.
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR6mjQ7y32lRH0e207YGPKY0Zj2psiJSIV7Qy_wuIpX1nWrhw-1iH7b3avFixWIxKVVJNHE700kxt3U/pub?gid=0&single=true&output=csv",

  // Shown on the page when the built-in list is used.
  ratesAsOn: "20 December 2026",

  // Optional fallback previous rates for the moving ticker bar (used only when the Google Sheet has no "Prev Rate" for an item).
  // Kept empty now because the live Google Sheet supplies the "Prev Rate" column automatically.
  tickerPrevRates: {}
};
