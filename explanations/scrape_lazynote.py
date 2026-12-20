#!/usr/bin/env python3
"""Build personal-use offline notes from public Lazynote pages."""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urljoin

import requests
from lxml import html

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://english-exam.lazynote.cn"
HEADERS = {"User-Agent": "English201 personal study app resource importer"}
TIMEOUT = 25


def fetch(url):
    response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    return response.text


def text(element):
    if element is None:
        return ""
    return re.sub(r"\s+", " ", " ".join(t.strip() for t in element.itertext() if t.strip())).strip()


def nodes(element, xpath):
    return element.xpath(xpath) if element is not None else []


def passage_translation(paper):
    paras = nodes(paper, './/*[contains(concat(" ",normalize-space(@class)," ")," lt-zh ")]')
    return "\n".join(text(p) for p in paras if text(p))


def row_explanation(unit):
    chunks = []
    for row in nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," rp-row ")]'):
        # Keep each analysis row once. The source rows are direct children of the analysis block.
        if row.getparent() is None or "rp-ana" not in (row.getparent().get("class") or ""):
            continue
        label = text(nodes(row, './*[contains(concat(" ",normalize-space(@class)," ")," rp-tag ")]')[0]) if nodes(row, './*[contains(concat(" ",normalize-space(@class)," ")," rp-tag ")]') else ""
        value = " ".join(text(c) for c in row if isinstance(c.tag, str) and "rp-tag" not in (c.get("class") or ""))
        value = re.sub(r"\s+", " ", value).strip()
        if value:
            chunks.append((label + value).strip())
    return "\n".join(chunks)


def translation_text(unit):
    stem = text(nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," lqp-stem ")]')[0]) if nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," lqp-stem ")]') else ""
    choices = text(nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," lqp-trans-choices ")]')[0]) if nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," lqp-trans-choices ")]') else ""
    return "\n".join(part for part in (stem, choices) if part)


def page_notes(year, url):
    root = html.fromstring(fetch(url))
    main = (nodes(root, "//main") or [root])[0]
    page_paper = (nodes(main, './/*[contains(concat(" ",normalize-space(@class)," ")," exam-paper-surface ")]') or [main])[0]
    passage = passage_translation(page_paper)
    found = {}
    for unit in nodes(main, './/*[contains(concat(" ",normalize-space(@class)," ")," lqp-unit ") or contains(concat(" ",normalize-space(@class)," ")," rp-unit ")]'):
        ident = unit.get("id") or ""
        match = re.search(r"(?:q-)(\d+)$", ident)
        if not match:
            continue
        qid = int(match.group(1))
        if not 1 <= qid <= 50:
            continue
        answer = text((nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," rp-ans ")]') or [None])[0])
        expl = row_explanation(unit)
        trans = translation_text(unit)
        key = f"{year}-{qid}"
        entry = {"source": url}
        if expl:
            entry["explain"] = expl
        if trans:
            entry["translation"] = trans
        if passage and qid in (1, 21, 26, 31, 36, 41, 46):
            entry["passage"] = passage
        if answer:
            entry["answer"] = answer
        found[key] = entry

    for unit in nodes(main, './/*[contains(concat(" ",normalize-space(@class)," ")," tqp-unit ")]'):
        ident = unit.get("id") or ""
        match = re.search(r"s-(\d+)$", ident)
        if not match:
            continue
        qid = int(match.group(1))
        key = f"{year}-{qid}"
        rows = []
        final = ""
        for row in nodes(unit, './*[contains(concat(" ",normalize-space(@class)," ")," rp-row ")]'):
            label = text((nodes(row, './*[contains(concat(" ",normalize-space(@class)," ")," rp-tag ")]') or [None])[0])
            value = " ".join(text(c) for c in row if isinstance(c.tag, str) and "rp-tag" not in (c.get("class") or ""))
            if "tqp-final" in (row.get("class") or ""):
                final = value
            elif value:
                rows.append((label + value).strip())
        # The final translation is inside the row's descendant paragraph.
        if not final:
            final = text((nodes(unit, './/*[contains(concat(" ",normalize-space(@class)," ")," tqp-final ")]') or [None])[0])
        entry = {"source": url}
        if final:
            entry["reference"] = final
        if rows:
            entry["explain"] = "\n".join(rows)
        if passage:
            entry["passage"] = passage if qid == 46 else ""
        found[key] = {k: v for k, v in entry.items() if v}

    # Cloze and paragraph-ordering explanations use rp-unit IDs.
    if passage:
        for key, entry in found.items():
            if key.endswith("-1") or key.endswith("-41"):
                entry.setdefault("passage", passage)

    if url.endswith("section3-part-a/") or url.endswith("section3-part-b/"):
        qid = 51 if url.endswith("section3-part-a/") else 52
        key = f"{year}-{qid}"
        essay = nodes(main, '//*[@id="essay"]')
        paragraphs = [text(p) for p in nodes(essay[0], './p') if text(p)] if essay else []
        zh = nodes(main, '//*[@id="essay-zh"]')
        zh_paras = [text(p) for p in nodes(zh[0], './/*[contains(concat(" ",normalize-space(@class)," ")," wp-trans__para ")]') if text(p)] if zh else []
        analysis = []
        for ident in ("analysis", "structure", "review", "pitfalls"):
            section = nodes(main, f'//*[@id="{ident}"]')
            if section:
                for child in section[0]:
                    if isinstance(child.tag, str):
                        t = text(child)
                        if t and len(t) < 1500:
                            analysis.append(t)
        entry = {"source": url}
        if paragraphs:
            entry["reference"] = "\n".join(paragraphs)
        if zh_paras:
            entry["translation"] = "\n".join(zh_paras)
        if analysis:
            entry["explain"] = "\n".join(analysis)
        found[key] = entry
    return found


def main():
    all_notes = {}
    urls = []
    for year in range(2010, 2027):
        landing_url = f"{BASE}/kaoyan/paper/{year}-english-one/"
        landing = html.fromstring(fetch(landing_url))
        found = list(dict.fromkeys(
            urljoin(BASE, href)
            for href in nodes(landing, '//a[contains(@href,"/kaoyan/sections/")]/@href')
            if f"/{year}-english-one/" in href
        ))
        if len(found) != 9:
            raise RuntimeError(f"{year}: expected 9 section pages, found {len(found)}")
        urls.extend((year, url) for url in found)

    errors = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(page_notes, year, url): (year, url) for year, url in urls}
        for future in as_completed(futures):
            year, url = futures[future]
            try:
                notes = future.result()
                all_notes.update(notes)
                if not notes and not (url.endswith("section3-part-a/") or url.endswith("section3-part-b/")):
                    errors.append(f"{year} empty: {url}")
            except Exception as exc:
                errors.append(f"{year} {url}: {exc}")

    if errors:
        raise RuntimeError("\n".join(errors))
    counts = {}
    for year in range(2010, 2027):
        ids = sorted(int(k.split("-")[1]) for k in all_notes if k.startswith(f"{year}-"))
        counts[year] = {"entries": len(ids), "questions": ids}
        if not all(q in ids for q in range(1, 53)):
            missing = sorted(set(range(1, 53)) - set(ids))
            print(f"WARNING {year} missing {missing}", file=sys.stderr)

    out = ROOT / "web" / "notes.js"
    payload = {
        "source": "https://english-exam.lazynote.cn/kaoyan/english-one/",
        "source_name": "懒笔记",
        "rights": "第三方解析与译文仅供个人离线学习。页面未声明可再分发许可，请勿随APK对外分发。",
        "years": counts,
        "notes": all_notes,
    }
    out.write_text(
        "window.NOTES_META=" + json.dumps({k: v for k, v in payload.items() if k != "notes"}, ensure_ascii=False, separators=(",", ":")) + ";\n"
        + "window.NOTES=" + json.dumps(all_notes, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {len(all_notes)} notes ({out.stat().st_size} bytes)")
    for year, data in counts.items():
        print(year, data["entries"], len(data["questions"]), "questions")

if __name__ == "__main__":
    main()
