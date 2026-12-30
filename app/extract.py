"""Create the report data and a matching file:// compatible script, using only stdlib."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "data" / "hood-companyfacts.json"
TAGS = {
    "revenue": "Revenues",
    "interest": "InterestIncomeExpenseNet",
    "contracts": "RevenueFromContractWithCustomerExcludingAssessedTax",
    "opex": "OperatingExpenses",
    "brokerage": "FloorBrokerageExchangeAndClearanceFees",
    "marketing": "MarketingExpense",
    "admin": "GeneralAndAdministrativeExpense",
    "otherCost": "OtherCostAndExpenseOperating",
    "sbc": "AllocatedShareBasedCompensationExpense",
    "other": "OtherNonoperatingIncomeExpense",
    "tax": "IncomeTaxExpenseBenefit",
    "nci": "NetIncomeLossAttributableToRedeemableNoncontrollingInterest",
    "net": "NetIncomeLoss",
}
DRIVERS = ("revenue", "interest", "opex", "net")
ENDS = ("03-31", "06-30", "09-30", "12-31")


def spans(year, q):
    end = f"{year}-{ENDS[q-1]}"
    jan = f"{year}-01-01"
    if q == 4:
        return [(jan, end), (jan, f"{year}-09-30")]
    if (year, q) == (2020, 1):  # Earliest comparative only appears as H1 and Q2.
        return [(jan, "2020-06-30"), ("2020-04-01", "2020-06-30")]
    return [(f"{year}-{3*q-2:02d}-01", end)]


def build(raw):
    history = {}
    for field, tag in TAGS.items():
        records = raw["facts"]["us-gaap"][tag]["units"]["USD"]
        for r in sorted(records, key=lambda r: (r["filed"], r["accn"])):
            history.setdefault((field, r["start"], r["end"]), []).append(r)

    def lookup(field, period, cutoff="9999-12-31"):
        parts = []
        for start, end in spans(*period):
            candidates = history.get((field, start, end), [])
            fact = next((r for r in reversed(candidates) if r["filed"] <= cutoff), None)
            if not fact:
                return None, []
            parts.append(fact)
        value = parts[0]["val"] - (parts[1]["val"] if len(parts) == 2 else 0)
        return value / 1_000_000, parts

    last = max(end for field, _, end in history if field == "revenue")
    periods = [(y, q) for y in range(2020, int(last[:4])+1) for q in range(1, 5)
               if f"{y}-{ENDS[q-1]}" <= last]
    rows, sources, windows = [], {}, []
    for i, period in enumerate(periods):
        y, q = period
        row = {"period": f"Q{q} {y}", "refs": {}}
        for field in TAGS:
            value, parts = lookup(field, period)
            if value is None:
                if field in ("contracts", "nci"):
                    continue
                raise ValueError(f"Missing {field} for {period}")
            row[field] = value
            row["refs"][field] = []
            for r in parts:
                sources[r["accn"]] = {k: r[k] for k in ("form", "filed")}
                row["refs"][field].append([r["accn"], r["val"]/1_000_000])
        rows.append(row)

        # Rebuild each training window from facts available on the first filing date.
        if i >= 4 and y >= 2022:
            cutoff = min(r["filed"] for r in history["revenue", *spans(y, q)[0]])
            sample = [{k: lookup(k, p, cutoff)[0] for k in DRIVERS}
                      for p in periods[i-4:i+1]]
            if any(None in r.values() for r in sample):
                raise ValueError(f"Incomplete training window at {period}")
            windows.append({"index": i, "filed": cutoff, "sample": sample})
    return {"company": raw["entityName"], "cik": raw["cik"], "tags": TAGS,
            "sources": sources, "rows": rows, "windows": windows}


if __name__ == "__main__":
    result = build(json.loads(SOURCE.read_text()))
    payload = json.dumps(result, separators=(",", ":"))
    (HERE / "data.json").write_text(payload + "\n")
    (HERE / "data.js").write_text("window.HOOD = " + payload + ";\n")
    print(len(result["rows"]), "quarters through", result["rows"][-1]["period"])
