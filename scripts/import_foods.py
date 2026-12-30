"""Extract the MEXT standard food composition table using only Python's standard library."""
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from zipfile import ZipFile

URL = "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx"
SHA256 = "0d5a77077dd6cd91cbc2e6e317b8b218a38728c409eed452f1c10635a0d3099c"
OUTPUT = Path(__file__).resolve().parents[1] / "src/data/foods.json"


def cells(blob):
    with ZipFile(io.BytesIO(blob)) as archive:
        strings = []
        for item in ET.fromstring(archive.read("xl/sharedStrings.xml")):
            # Exclude phonetic annotations (rPh) from the visible name.
            strings.append("".join(part.text or "" for part in
                                   item.findall("{*}t") + item.findall("{*}r/{*}t")))
        with archive.open("xl/worksheets/sheet1.xml") as sheet:
            for _, row in ET.iterparse(sheet):
                if not row.tag.endswith("}row"):
                    continue
                values = {}
                for cell in row.findall("{*}c"):
                    column = re.sub("[0-9]", "", cell.get("r"))
                    if column not in {"B", "D", "G", "J"}:
                        continue
                    value = cell.findtext("{*}v")
                    if value:
                        values[column] = strings[int(value)] if cell.get("t") == "s" else value
                row.clear()
                yield values


def nutrient(value):
    if value in (None, "-", "Tr", "(Tr)"):
        return value
    if not re.fullmatch(r"(?:[0-9]+(?:\.[0-9]+)?|\([0-9]+(?:\.[0-9]+)?\))", value):
        raise ValueError(value)
    # Remove binary spreadsheet noise, preserving the published decimal precision.
    number = float(value.strip("()"))
    if abs(number - round(number, 1)) > 1e-10:
        raise ValueError(value)
    if value.startswith("("):
        return value
    return int(number) if number.is_integer() else round(number, 1)


def main():
    if len(sys.argv) > 1:
        blob = Path(sys.argv[1]).read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=90) as response:
            blob = response.read()
    if hashlib.sha256(blob).hexdigest() != SHA256:
        raise ValueError("Unexpected workbook. Review edition, columns and units before updating.")
    foods = []
    header = False
    for row in cells(blob):
        if row.get("G") == "ENERC_KCAL" and row.get("J") == "PROT-":
            header = True
        if not header or not row.get("B"):
            continue
        code = row["B"]
        if not re.fullmatch("[0-9]{5}", code):
            raise ValueError(code)
        foods.append(dict(id=code, name=" ".join(row["D"].split()),
                          kcal=nutrient(row.get("G")), protein=nutrient(row.get("J"))))
    if len(foods) != 2538 or len({food["id"] for food in foods}) != len(foods):
        raise ValueError("Unexpected row count or duplicate food ID")
    lines = [json.dumps(food, ensure_ascii=False, separators=(",", ":")) for food in foods]
    OUTPUT.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")


if __name__ == "__main__":
    main()
