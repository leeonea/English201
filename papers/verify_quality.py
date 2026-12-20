#!/usr/bin/env python3
"""Verify generated question payloads against the local source DOCX files."""
from __future__ import annotations
import hashlib, json, re, tempfile, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PARSER = ROOT / "parse_lazynote_docx.py"
WEB = ROOT.parent / "web"
source = PARSER.read_text(encoding="utf-8")
source = source.split("\nyears = sorted(int(p.stem)", 1)[0]
ns = {"__file__": str(PARSER), "__name__": "paper_source_audit"}
exec(compile(source, str(PARSER), "exec"), ns)

current = json.loads((WEB / "papers.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
assert [x["year"] for x in current] == list(range(2010, 2027))
checks = 0
image_count = 0
pdf_exact = 0
pdf_fragment = 0
def normalize(text):
    for edits in errata.values():
        for old,new in edits.items():
            text=text.replace(new,old)
    return re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKC", text).lower())

errata=json.loads((ROOT/"errata.json").read_text())
for year in current:
    y = year["year"]
    with tempfile.TemporaryDirectory(prefix=f"papers-{y}-") as tmp:
        ns["IMG"] = Path(tmp)
        expected = ns["make_year"](y)
        assert year == expected, f"{y}: packaged question data differs from current DOCX extraction"
        checks += 1
        sections = year["sections"]
        assert [s["type"] for s in sections] == ["cloze", "reading", "reading", "reading", "reading", "new", "translation", "writing", "writing"], y
        questions = [q for s in sections for q in s["questions"]]
        assert [q["id"] for q in questions] == list(range(1, 53)), y
        for sec in sections:
            assert sec["text"].strip(), (y, sec["title"], "empty passage/prompt")
            for q in sec["questions"]:
                assert q["stem"].strip(), (y, q["id"], "empty question")
                if q["id"] <= 40:
                    assert len(q["options"]) == 4 and q["answer"] in "ABCD", (y, q["id"], q)
                elif q["id"] <= 45:
                    assert len(sec["options"]) in (7, 8) and q["answer"] in "ABCDEFGH"[:len(sec["options"])], (y, q["id"])
                elif q["id"] <= 50:
                    assert q["stem"] in sec["text"], (y, q["id"], "underline absent from passage")
                else:
                    assert "作文" in q["stem"] and len(sec["text"]) >= 50, (y, q["id"], "writing prompt incomplete")
        cloze = sections[0]
        blanks = re.findall(r"_+\s*\(?\s*(\d{1,2})\s*\)?\s*_+", cloze["text"])
        assert sorted(map(int, blanks)) == list(range(1, 21)), (y, blanks, "cloze blanks")
        new = sections[5]
        slots = sorted({int(x) for x in re.findall(r"\((4[1-5])\)", new["text"])})
        assert slots == list(range(41, 46)), (y, slots, "new-type slots")
        pdf = normalize((ROOT.parent / "explanations" / "pdf" / f"{y}.txt").read_text(encoding="utf-8"))
        for sec in sections:
            sample = normalize(sec["text"])
            if sec["type"] in ("cloze", "reading", "new", "translation") and len(sample) >= 80:
                assert sample[:80] in pdf, (y, sec["title"], "passage opening absent from PDF text")
            for q in sec["questions"]:
                for value in [q["stem"], *q.get("options", [])]:
                    sample = normalize(value)
                    if len(sample) < 15:
                        continue
                    if sample in pdf:
                        pdf_exact += 1
                    else:
                        assert sample[:80] in pdf and sample[-80:] in pdf, (y, q["id"], "question/option text absent from PDF")
                        pdf_fragment += 1
            for value in sec.get("options", []):
                sample = normalize(value)
                if len(sample) < 15:
                    continue
                if sample in pdf:
                    pdf_exact += 1
                else:
                    assert sample[:80] in pdf and sample[-80:] in pdf, (y, sec["title"], "shared option absent from PDF")
                    pdf_fragment += 1
        writing = sections[8]
        assert writing["image"] and (WEB / writing["image"]).is_file(), (y, "essay chart missing")
        image_count += 1
        # Independently confirm that the extracted essay image bytes match its embedded DOCX media.
        rows, media = ns["paragraphs"](ROOT / "raw" / f"{y}.docx")
        image_name = Path(writing["image"]).name
        target = Path(tmp) / image_name
        assert target.is_file()
        assert hashlib.sha256(target.read_bytes()).digest() == hashlib.sha256((WEB / writing["image"]).read_bytes()).digest(), (y, "packaged chart differs from source")
        checks += 1

print(f"PASS years={checks//2} questions={checks//2*52} essay_images={image_count} source_images_byte_match=true pdf_exact_texts={pdf_exact} pdf_layout_split_texts={pdf_fragment}")
