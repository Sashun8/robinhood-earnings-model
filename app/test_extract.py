"""Independently select raw facts and check the shipped downloads, in dollars."""
import json
import unittest
from calendar import monthrange
from pathlib import Path

APP = Path(__file__).resolve().parent
DATA = json.loads((APP / "data.json").read_text())
RAW = json.loads((APP.parent / "data/hood-companyfacts.json").read_text())["facts"]["us-gaap"]
ROWS = DATA["rows"]


def latest(field, year, start_month, end_month, cutoff="9999"):
    begin = f"{year}-{start_month:02d}-01"
    end = f"{year}-{end_month:02d}-{monthrange(year, end_month)[1]}"
    candidates = RAW[DATA["tags"][field]]["units"]["USD"]
    return max((r for r in candidates if r["start"] == begin and r["end"] == end
                and r["filed"] <= cutoff), key=lambda r: (r["filed"], r["accn"]), default=None)


def dollars(amount):
    return round(amount * 1_000_000)


class Extraction(unittest.TestCase):
    def test_package(self):
        self.assertEqual(len(ROWS), 27)
        self.assertEqual(ROWS[-1]["period"], "Q3 2026")
        self.assertEqual((APP / "data.js").read_text(),
                         "window.HOOD = " + (APP / "data.json").read_text().strip() + ";\n")
        self.assertEqual([ROWS[-1][k] for k in ("revenue", "interest", "opex", "net", "sbc")],
                         [1424, 415, 739, 468, 80])

    def test_every_quarter_and_reference(self):
        for i, row in enumerate(ROWS):
            year, q = 2020 + i//4, i%4 + 1
            self.assertEqual(row["period"], f"Q{q} {year}")
            for field in DATA["tags"]:
                with self.subTest(period=row["period"], field=field):
                    if i == 0:
                        parts = [latest(field, year, 1, 6), latest(field, year, 4, 6)]
                    elif q == 4:
                        parts = [latest(field, year, 1, 12), latest(field, year, 1, 9)]
                    else:
                        parts = [latest(field, year, 3*q-2, 3*q)]
                    if None in parts:
                        self.assertIn(field, ("nci", "contracts"))
                        self.assertNotIn(field, row)
                        continue
                    self.assertEqual(dollars(row[field]), parts[0]["val"] - sum(x["val"] for x in parts[1:]))
                    self.assertEqual(row["refs"][field], [[r["accn"], r["val"]/1e6] for r in parts])
                    for r in parts:
                        self.assertEqual(DATA["sources"][r["accn"]]["filed"], r["filed"])

    def test_full_years(self):
        for year in range(2020, 2026):
            block = ROWS[(year-2020)*4: (year-2019)*4]
            for k in DATA["tags"]:
                annual = latest(k, year, 1, 12)
                nine = latest(k, year, 1, 9)
                if not annual or not nine:
                    self.assertIn(k, ("contracts", "nci"))
                    continue
                self.assertEqual(nine["val"] + dollars(block[3][k]), annual["val"])
                # Standalone 2021 figures differ from the filed nine months.
                difference = 1_000_000 if year == 2021 and k in ("tax", "other") else 0
                self.assertEqual(sum(dollars(r[k]) for r in block) - annual["val"],
                                 difference, (year, k))

    def test_as_filed_windows(self):
        self.assertEqual([w["index"] for w in DATA["windows"]], list(range(8, len(ROWS))))
        for w in DATA["windows"]:
            self.assertEqual(len(w["sample"]), 5)
            for i, obs in enumerate(w["sample"], w["index"]-4):
                y, m = 2020+i//4, (i%4+1)*3
                for k, amount in obs.items():
                    fact = latest(k, y, 1 if m == 12 else m-2, m, w["filed"])
                    expected = fact["val"]
                    if m == 12:
                        expected -= latest(k, y, 1, 9, w["filed"])["val"]
                    self.assertEqual(dollars(amount), expected)
            if w["index"]+1 < len(ROWS):
                self.assertLess(w["filed"], DATA["windows"][w["index"]-7]["filed"])


if __name__ == "__main__":
    unittest.main()
