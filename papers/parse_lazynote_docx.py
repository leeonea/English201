#!/usr/bin/env python3
"""Convert Lazynote full-paper DOCX files into the app's offline paper data."""
from __future__ import annotations
import base64
import hashlib
import json
import re
import zipfile
from pathlib import Path
from urllib.parse import quote
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
OUT = ROOT.parent / "web" / "papers.js"
IMG = ROOT.parent / "web" / "img"
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
REL = "{http://schemas.openxmlformats.org/package/2006/relationships}"
NUM_RE = re.compile(r"^\s*(\d{1,2})\s*\.\s*(.*)$")
OPT_RE = re.compile(r"^\s*\[\s*([A-H])\s*\]\s*(.*)$")
PACKS = ROOT / "packs"
ANSWERS = ROOT.parent / "explanations" / "keys.json"

def paragraphs(docx: Path):
    with zipfile.ZipFile(docx) as z:
        root = ET.fromstring(z.read("word/document.xml"))
        relroot = ET.fromstring(z.read("word/_rels/document.xml.rels"))
        rels = {x.attrib["Id"]: x.attrib["Target"] for x in relroot.findall(f"{REL}Relationship")}
        body = root.find(f".//{W}body")
        result = []
        for p in body.findall(f"{W}p"):
            pieces, underlined = [], []
            for run in p.findall(f"{W}r"):
                text = "".join(x.text or "" for x in run.findall(f"{W}t"))
                if not text:
                    if run.find(f"{W}tab") is not None:
                        text = "    "
                    else:
                        continue
                marked = run.find(f"{W}rPr/{W}u") is not None
                pieces.append(f"⟦{text}⟧" if marked else text)
                if marked:
                    underlined.append(text)
            raw = "".join("".join(x.text or "" for x in run.findall(f"{W}t")) for run in p.findall(f"{W}r"))
            # Include text from hyperlinks as well as ordinary runs.
            if not raw:
                raw = "".join(x.text or "" for x in p.findall(f".//{W}t"))
                pieces = [raw]
            drawings = [rels[b.attrib[R + "embed"]] for b in p.findall(f".//{{http://schemas.openxmlformats.org/drawingml/2006/main}}blip") if R + "embed" in b.attrib and b.attrib[R + "embed"] in rels]
            result.append({"text": "".join(pieces).strip(), "raw": raw.strip(), "underlined": underlined, "images": drawings})
        # Keep embedded chart images for the essay prompt.
        media = {}
        for name in z.namelist():
            if name.startswith("word/media/"):
                media[name.removeprefix("word/")] = (name, z.read(name))
        return result, media

def clean_lines(rows):
    return [x["text"] for x in rows if x["text"].strip()]

def parse_question_block(lines, lo, hi):
    qs, cur = [], None
    for line in lines:
        m = NUM_RE.match(line)
        if m and lo <= int(m.group(1)) <= hi:
            if cur:
                qs.append(cur)
            n, stem = int(m.group(1)), m.group(2).strip()
            cur = {"id": n, "stem": stem, "options": [], "answer": None}
            continue
        o = OPT_RE.match(line)
        if o and cur:
            cur["options"].append(o.group(2).strip())
        elif cur and line.strip():
            if cur["options"]:
                cur["options"][-1] += " " + line.strip()
            else:
                cur["stem"] = (cur["stem"] + " " + line.strip()).strip()
    if cur:
        qs.append(cur)
    return qs

def next_index(lines, start, predicate):
    for i in range(start, len(lines)):
        if predicate(lines[i]):
            return i
    return len(lines)

def make_year(year):
    docx = RAW / f"{year}.docx"
    if not docx.exists():
        raise FileNotFoundError(docx)
    rows, media = paragraphs(docx)
    lines = [r["text"] for r in rows]
    sections = []

    i1 = next_index(lines, 0, lambda s: s.startswith("Section I") and "Use of English" in s)
    i2 = next_index(lines, i1 + 1, lambda s: s.startswith("Section II"))
    block = lines[i1 + 1:i2]
    first_q = next((i for i, s in enumerate(block) if NUM_RE.match(s) and 1 <= int(NUM_RE.match(s).group(1)) <= 20), len(block))
    cloze_text = "\n".join(s for s in block[:first_q] if s and s != "Directions:")
    cq = parse_question_block(block[first_q:], 1, 20)
    for qn in range(1, 21):
        if not any(q["id"] == qn for q in cq):
            cq.append({"id": qn, "stem": f"选择第 {qn} 空", "options": [], "answer": None})
    cq.sort(key=lambda q:q["id"])
    for q in cq:
        q["stem"] = q["stem"] or f"选择第 {q['id']} 空"
    sections.append({"title":"完形填空", "type":"cloze", "text":cloze_text, "questions":cq})

    part_b = next_index(lines, i2, lambda s:s.strip()=="Part B")
    part_c = next_index(lines, part_b+1, lambda s:s.strip()=="Part C")
    part_a = next_index(lines, i2+1, lambda s:s.strip()=="Part A")
    for text_no in range(1,5):
        ti = next_index(lines, i2, lambda s, n=text_no:s.strip()==f"Text {n}")
        if ti >= part_b:
            raise ValueError(f"{year}: missing reading Text {text_no}")
        end = min(next_index(lines,ti+1,lambda s:s.strip()==f"Text {text_no+1}") if text_no<4 else part_b, part_b)
        sub = lines[ti+1:end]
        qpos = next((i for i,s in enumerate(sub) if NUM_RE.match(s) and 21<=int(NUM_RE.match(s).group(1))<=40),len(sub))
        passage = "\n".join(s for s in sub[:qpos] if s)
        qs = parse_question_block(sub[qpos:],21,40)
        expected = list(range(21+(text_no-1)*5,26+(text_no-1)*5))
        if [q["id"] for q in qs] != expected:
            raise ValueError(f"{year} Text {text_no}: expected question IDs {expected}, found {[q['id'] for q in qs]}")
        sections.append({"title":f"阅读理解 · Text {text_no}", "type":"reading", "text":passage, "questions":qs})

    nb_lines = [r for r in rows[part_b+1:part_c] if r["text"].strip()]
    options, body, fixed = [], [], []
    for r in nb_lines:
        m = OPT_RE.match(r["text"])
        if m:
            options.append(m.group(2).strip())
        else:
            body.append(r["text"])
    # Keep all blank slots and fixed paragraphs in their original order.
    qnums = sorted({int(x) for x in re.findall(r"\((4[1-5])\)", "\n".join(body))})
    qnums = [n for n in qnums if 41 <= n <= 45]
    if qnums != [41,42,43,44,45]:
        # Some editions spell blanks without parentheses. All five questions remain searchable in raw direction text.
        qnums = list(range(41,46))
    nq = [{"id":n, "stem":f"将共享选项中的段落填入第 {n} 题空格", "options":[], "answer":None} for n in qnums]
    sections.append({"title":"新题型", "type":"new", "text":"\n".join(body), "options":options, "questions":nq})

    under = []
    for row in rows[part_c+1:]:
        for t in row["underlined"]:
            m = re.match(r"\s*\((4[6-9]|50)\)\s*(.*)", t, re.S)
            if m:
                under.append((int(m.group(1)),m.group(2).strip()))
    trans_end = next_index(lines,part_c+1,lambda s:s.startswith("Section III"))
    trans_text = "\n".join(r["text"] for r in rows[part_c+1:trans_end] if r["text"].strip())
    if [x[0] for x in under] != [46,47,48,49,50]:
        raise ValueError(f"{year}: translation underlines { [x[0] for x in under] }")
    tq = [{"id":n,"stem":t,"options":[],"answer":None} for n,t in under]
    sections.append({"title":"英译汉", "type":"translation", "text":trans_text, "questions":tq})

    sec3 = next_index(lines,trans_end,lambda s:s.startswith("Section III"))
    w_a = next_index(lines,sec3+1,lambda s:s.strip()=="Part A")
    w_b = next_index(lines,w_a+1,lambda s:s.strip()=="Part B")
    w_end = len(lines)
    for part, qid, start, end, title in [
        ("A",51,w_a,w_b,"小作文"),
        ("B",52,w_b,w_end,"大作文"),
    ]:
        rows_part = rows[start+1:end] if start < end else []
        prompt = "\n".join(r["text"] for r in rows_part if r["text"].strip())
        image = None
        for r in rows_part:
            if r["images"]:
                source = r["images"][0]
                # The relationship target is found through document.xml.rels.
                info = media.get(source)
                if info:
                    name, data = info
                    ext = Path(name).suffix.lower() or ".jpg"
                    target = IMG / f"{year}_{part.lower()}{ext}"
                    target.parent.mkdir(parents=True,exist_ok=True)
                    target.write_bytes(data)
                    image = f"img/{target.name}"
        qstem = "按题目要求完成小作文。" if qid==51 else "按题目要求完成大作文。"
        sections.append({"title":title,"type":"writing","text":prompt,"image":image,"questions":[{"id":qid,"stem":qstem,"options":[],"answer":None}]})

    edits = json.loads((ROOT/"errata.json").read_text())
    answer_map = json.loads(ANSWERS.read_text(encoding="utf-8")).get(str(year), {})
    for section in sections:
        for q in section["questions"]:
            value = answer_map.get(str(q["id"]))
            if q["id"] <= 45:
                options = q["options"] or section["options"]
                assert value in "ABCDEFGH"[:len(options)]
                q["answer"] = value
                for old, new in edits.get(f"{year}-{q['id']}", {}).items():
                    index = ord(value)-65
                    options[index] = options[index].replace(old, new)
            if year == 2023 and q["id"] == 33:
                q["disputed"] = True

    expected_ids = list(range(1,53))
    ids = [q["id"] for s in sections for q in s["questions"]]
    if ids != expected_ids:
        raise ValueError(f"{year}: question IDs mismatch, got {ids}")
    for s in sections:
        if s["type"] in ("cloze","reading") and any(len(q["options"]) != 4 for q in s["questions"]):
            bad=[q["id"] for q in s["questions"] if len(q["options"])!=4]
            raise ValueError(f"{year} {s['title']}: expected 4 options for {bad}")
        if s["type"] == "new" and len(s["options"]) not in (7,8):
            raise ValueError(f"{year}: expected 7-8 shared new-type options, got {len(s['options'])}")
    return {"year":year,"sections":sections}

years = sorted(int(p.stem) for p in RAW.glob("*.docx") if p.stem.isdigit())
if not years:
    raise SystemExit(f"No DOCX files in {RAW}")
papers = [make_year(y) for y in years]
IMG.mkdir(parents=True,exist_ok=True)
OUT.write_text("window.PAPERS=" + json.dumps(papers,ensure_ascii=False,separators=(",",":")) + ";\n",encoding="utf-8")
manifest=[]
for year in years:
    source=RAW/f"{year}.docx"
    manifest.append({
        "year":year,
        "url":f"https://downloads.lazynote.cn/kaoyan/{year}-english-one/"+quote(f"考研英语一{year}年真题（整卷）.docx"),
        "file":str(source.relative_to(ROOT)),
        "bytes":source.stat().st_size,
        "sha256":hashlib.sha256(source.read_bytes()).hexdigest(),
    })
(ROOT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
PACKS.mkdir(parents=True,exist_ok=True)
for paper in papers:
    pack = json.loads(json.dumps(paper,ensure_ascii=False))
    for section in pack["sections"]:
        path = section.get("image")
        if path:
            image_path = ROOT.parent / "web" / path
            mime = "image/png" if image_path.suffix.lower()==".png" else "image/jpeg"
            section["image"] = f"data:{mime};base64," + base64.b64encode(image_path.read_bytes()).decode("ascii")
    target = PACKS / f"{paper['year']}.json"
    target.write_text(json.dumps(pack,ensure_ascii=False,separators=(",",":")) + "\n",encoding="utf-8")
print(f"Wrote {OUT} ({OUT.stat().st_size} bytes)")
for p in papers:
    print(p["year"], len(p["sections"]), sum(len(s["questions"]) for s in p["sections"]), sum(bool(s.get("image")) for s in p["sections"]))
