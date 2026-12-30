# Robinhood quarterly earnings model

**[Open the live app](https://sashun8.github.io/robinhood-earnings-model/)**

Independent student project. Not affiliated with Robinhood, not investment advice.

**In Q3 2026 Robinhood's business earned $111m more than in Q2, but net income fell $93m, because a gain on its venture funds turned into a loss.**

![Overview page: the finding, the four headline numbers and the start of the net income bridge](docs/desktop-browser-overview.png)

This web app turns Robinhood's SEC filings into 27 quarters of comparable results, shows what moved net income between any two of them, and forecasts the next four.

## What it found

| USD millions | Q2 2026 | Q3 2026 | Change |
| --- | ---: | ---: | ---: |
| Revenue less operating expenses | 574 | 685 | +111 |
| Gain on giving up control of Robinhood Ventures Fund I | 106 | 0 | −106 |
| Gains and losses on securities, mostly the funds' | 23 | −67 | −90 |
| Everything else in other income, by subtraction | 6 | 7 | +1 |
| **Income before tax** | **709** | **625** | **−84** |
| Tax and noncontrolling interest | −148 | −157 | −9 |
| **Net income** | **561** | **468** | **−93** |

Leave out the two fund lines and income before tax would have risen from $580m to $692m. That is my arithmetic. Robinhood's own adjusted EBITDA, which leaves them out along with other items, rose from $741m to $808m. The fund lines come from the adjusted EBITDA tables in the [Q2](https://www.sec.gov/Archives/edgar/data/1783879/000178387926000114/hood-20260630.htm) and [Q3](https://www.sec.gov/Archives/edgar/data/1783879/000178387926000167/hood-20260930.htm) 10-Qs.

**The forecast is only partly useful, and the backtest says so.** Compared with assuming nothing changes, the base case had lower average error for net income at all four horizons and for revenue at three and four quarters. It was worse for revenue at one and two quarters, and for operating expenses throughout. Each test covers only 15 to 18 forecasts.

## Run it

Download this repo (**Code**, then **Download ZIP**), unzip it and open `app/index.html` in a modern browser. Keep the app folder together. It runs offline with no server, build, installation, web fonts or third-party scripts.

- **Overview** covers Q1 2020 through Q3 2026. Choose a quarter for the headline and KPIs. The bridge compares any two quarters in either order. Hover or tap a chart column for values, or tab to a chart and use the arrow keys.
- **Forecast** starts from the latest actuals. Select Low, Base or High, then move a slider to explore a custom case. Reselect a preset to reset. Backtests cover revenue, operating expenses and net income at horizons of one to four quarters.
- **Sources & method** shows the underlying US GAAP tags, amounts, filing dates and accessions for each quarter.

CSV export follows the open page. Overview exports all actuals. Forecast includes the active scenario and selected historical errors. Sources exports the selected filing detail. Monetary amounts are USD millions. Margins are percentages.

## Source and reconciliation

Every figure in the tables, charts and forecast comes from the SEC Company Facts snapshot in data/hood-companyfacts.json, downloaded December 29, 2026. The one exception is the Q2 to Q3 2026 explanation in app/notes.js, read by hand from the two 10-Qs and tested against the extracted totals.

Three quarters checked against the live SEC API on December 29, 2026. All matched:

| USD millions | Q3 2025 | Q2 2026 | Q3 2026 |
| --- | ---: | ---: | ---: |
| Revenue | 1,274 | 1,308 | 1,424 |
| Net interest revenue | 456 | 389 | 415 |
| Operating expenses | 639 | 734 | 739 |
| Other nonoperating income | −1 | 135 | −60 |
| Income tax | 78 | 136 | 149 |
| Net income | 556 | 561 | 468 |

The extractor selects the latest filed USD fact for the exact start and end dates of each tag, including comparative periods and amendments. Accession breaks ties. It writes data.json and a matching data.js so opening the HTML directly requires no fetch request.

Q4 equals the latest full year less the latest nine months. Q1 2020 comes from six months less Q2. The snapshot does not support a complete 2019 quarterly series. In 2021 the standalone quarters sum to $1m above the annual amount for each of tax and other nonoperating income. The report retains those source differences.

Revenue less net interest gives remaining revenue. The snapshot lacks a consistent quarterly transaction breakdown. Contract revenue is a memo line where tagged. Remaining expenses equal operating expenses less brokerage, marketing, general and administrative, and other operating costs. Quarterly technology expense cannot be isolated. Expensed share-based compensation excludes capitalized awards and is already included in expenses.

Net margin is net income divided by revenue. The bridge adds changes in both revenue components and other nonoperating income, then subtracts changes in costs, tax and tagged noncontrolling interest. Unclassified differences remain visible. No cause is inferred for the 2021 gaps. Growth rates with nonpositive bases are marked NM. A dash means no comparable value.

## Forecast and evaluation

The base case uses the median of four sequential dollar changes for each revenue component and operating expenses. Apply the changes to the latest levels each quarter, with a zero floor. Add the median of the last four net adjustments, calculated as net income minus revenue plus operating expenses. Low and High swap the lower and upper quartiles for revenue changes and net adjustments, with the opposite choice for expense changes. Quartiles use linear interpolation.

Starting with the first Q1 2022 revenue filing, each test reconstructs five quarters as known on the origin filing date, refits the same base case and scores against the latest filed outcome. Error is estimate minus actual. Mean absolute error averages unsigned misses. The flat benchmark repeats the last known value. The small sample, overlapping horizons, simplified tax treatment and lack of market or seasonal inputs limit predictive use. Scenarios carry no assigned probabilities.

## Limits

- The forecast loses to "no change" on revenue at one and two quarters, and on operating expenses at every horizon.
- Only the Q2 to Q3 2026 move has a written reason. Other quarters show amounts, not causes.
- One company only, and no quarterly split of transaction revenue by product.
- Checked in Chrome, not in Safari or on a real iPhone.

## Reproduce and test

The checked-in report is ready to open. Regeneration uses standard Python 3. The two JavaScript checks use modern Node.js with no package installs. Run from the project root.

```sh
python3 -B app/extract.py
python3 -B app/test_extract.py -v
node app/test_model.js
node app/test_report.js
```

Tests cover the hand-read filing note, raw amounts, filing references, annual ties, dated training inputs, 729 bridges, forecast math, backtests and report interactions in a simulated DOM. They do not check how a browser draws the page.

Built with AI coding tools. MIT licence.
