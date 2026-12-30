# Robinhood quarterly earnings model

Independent student project. Not affiliated with Robinhood, not investment advice.

![Overview page: revenue, expenses and net income by quarter](docs/desktop-browser-overview.png)

Open **app/index.html** in a modern browser. Keep the app folder together. It runs offline with no server, build, installation, web fonts or third-party scripts.

- **Overview** covers Q1 2020 through Q3 2026. Choose a quarter for the KPIs and commentary. The bridge compares any two quarters in either order. Hover, focus or tap a chart column for values. On a phone, swipe across wide tables.
- **Forecast** starts from the latest actuals. Select Low, Base or High, then move a slider to explore a custom case. Reselect a preset to reset. Backtests cover revenue, operating expenses and net income at horizons of one to four quarters.
- **Sources & method** shows the underlying US GAAP tags, amounts, filing dates and accessions for each quarter.

CSV export follows the open page. Overview exports all actuals. Forecast includes the active scenario and selected historical errors. Sources exports the selected filing detail. Monetary amounts are USD millions. Margins are percentages.

## Source and reconciliation

The sole input is the SEC Company Facts snapshot in data/hood-companyfacts.json, downloaded December 29, 2026. The extractor selects the latest filed USD fact for the exact start and end dates of each tag, including comparative periods and amendments. Accession breaks ties. It writes data.json and a matching data.js so opening the HTML directly requires no fetch request.

Q4 equals the latest full year less the latest nine months. Q1 2020 comes from six months less Q2. The snapshot does not support a complete 2019 quarterly series. In 2021 the standalone quarters sum to $1m above the annual amount for each of tax and other nonoperating income. The report retains those source differences.

Revenue less net interest gives remaining revenue. The snapshot lacks a consistent quarterly transaction breakdown. Contract revenue is a memo line where tagged. Remaining expenses equal operating expenses less brokerage, marketing, general and administrative, and other operating costs. Quarterly technology expense cannot be isolated. Expensed share-based compensation excludes capitalized awards and is already included in expenses.

Net margin is net income divided by revenue. The bridge adds changes in both revenue components and other nonoperating income, then subtracts changes in costs, tax and tagged noncontrolling interest. Unclassified differences remain visible. No cause is inferred for the 2021 gaps. Growth rates with nonpositive bases are marked NM. A dash means no comparable value.

## Forecast and evaluation

The base case uses the median of four sequential dollar changes for each revenue component and operating expenses. Apply the changes to the latest levels each quarter, with a zero floor. Add the median of the last four net adjustments, calculated as net income minus revenue plus operating expenses. Low and High swap the lower and upper quartiles for revenue changes and net adjustments, with the opposite choice for expense changes. Quartiles use linear interpolation.

Starting with the first Q1 2022 revenue filing, each test reconstructs five quarters as known on the origin filing date, refits the same base case and scores against the latest filed outcome. Error is estimate minus actual. Mean absolute error averages unsigned misses. The flat benchmark repeats the last known value. The small sample, overlapping horizons, simplified tax treatment and lack of market or seasonal inputs limit predictive use. Scenarios carry no assigned probabilities.

## Reproduce and test

The checked-in report is ready to open. Regeneration uses standard Python 3. The two JavaScript checks use modern Node.js with no package installs. Run from the project root.

```sh
python3 -B app/extract.py
python3 -B app/test_extract.py -v
node app/test_model.js
node app/test_report.js
```

Tests cover raw amounts, filing references, annual ties, dated training inputs, 729 bridges, forecast math, backtests and report interactions in a simulated DOM. The optional Pillow previews illustrate the layout. They do not verify browser rendering.

This project was built with AI coding tools.

Independent student project, not affiliated with Robinhood, not investment advice.
