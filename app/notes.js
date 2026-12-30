// Read by hand from two filings, because the SEC facts file does not split these lines.
// USD millions. test_model.js checks every split against the extracted totals.
const NOTES = {
  from:'Q2 2026', to:'Q3 2026',
  headline:'Robinhood’s business earned $111m more in Q3 2026, but net income fell $93m as a venture fund gain turned into a loss.',
  other:[
    ['Gain on giving up control of Ventures Fund I', 106, 0],
    ['Gains and losses on securities, mostly the funds’', 23, -67]
  ],
  transactions:[776, 867],
  adjustedEbitda:[741, 808],
  filings:[
    ['Q2 10-Q', '0001783879-26-000114', 'https://www.sec.gov/Archives/edgar/data/1783879/000178387926000114/hood-20260630.htm'],
    ['Q3 10-Q', '0001783879-26-000167', 'https://www.sec.gov/Archives/edgar/data/1783879/000178387926000167/hood-20260930.htm']
  ]
};
if (typeof module !== 'undefined') module.exports = NOTES;
