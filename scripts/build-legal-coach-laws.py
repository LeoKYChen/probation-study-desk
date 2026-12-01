"""Build a current-law snapshot for the study coach; never run on a user's device.
Independent implementation based on the MOJ open-data format documented by
https://github.com/johnkklin/tw-legal-syllogism-workbench .
"""
import argparse
import datetime
import io
import json
import pathlib
import re
import urllib.request
import zipfile

URL = "https://law.moj.gov.tw/api/Ch/Law/JSON"
NAMES = {"中華民國刑法", "刑事訴訟法", "少年事件處理法", "保安處分執行法"}

def build(payload):
    date = payload.get("UpdateDate")
    if not isinstance(date, str) or not date.strip():
        raise ValueError("Missing official update date")
    laws = []
    for law in payload["Laws"]:
        name = law.get("LawName")
        if name not in NAMES or law.get("LawAbandonNote"):
            continue
        url = law.get("LawURL", "")
        if not re.fullmatch(r"https://law\.moj\.gov\.tw/LawClass/LawAll\.aspx\?pcode=[A-Za-z0-9]+", url, re.I):
            raise ValueError("Missing or unexpected official law URL: " + name)
        articles = []
        for a in law["LawArticles"]:
            no = a.get("ArticleNo", "").strip()
            body = a.get("ArticleContent", "")
            if a.get("ArticleType") == "C" or not no or not body.strip():
                continue
            articles.append({"number": no, "text": body})
        if not articles or len({a["number"] for a in articles}) != len(articles):
            raise ValueError("Empty or duplicate articles: " + name)
        laws.append({"name": name, "url": url, "modifiedDate": law.get("LawModifiedDate"),
                     "effectiveDate": law.get("LawEffectiveDate"),
                     "effectiveNote": law.get("LawEffectiveNote"),
                     "articles": articles})
    if len(laws) != len(NAMES) or {law["name"] for law in laws} != NAMES:
        raise ValueError("Incomplete core law dataset")
    return {"schemaVersion": "legal-coach-laws/v1", "source": URL,
            "officialUpdateDate": date, "retrievedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "scope": "current-consolidated-only", "laws": laws}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", default="professional/legal-coach-laws.json")
    args = p.parse_args()
    with urllib.request.urlopen(URL, timeout=90) as response:
        raw = response.read(100 * 1024 * 1024 + 1)
    if len(raw) > 100 * 1024 * 1024:
        raise ValueError("Archive too large")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        entries = [x for x in archive.infolist() if x.filename.lower().endswith(".json")]
        if len(entries) != 1 or entries[0].file_size > 500 * 1024 * 1024:
            raise ValueError("Unexpected archive layout")
        payload = json.loads(archive.read(entries[0]).decode("utf-8-sig"))
    result = build(payload)
    output = pathlib.Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix(".tmp")
    temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(output)

if __name__ == "__main__":
    main()
