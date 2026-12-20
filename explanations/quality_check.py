import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
YEARS = range(2010, 2027)
RANGES = {"cloze": range(1, 21), "reading": range(21, 41), "new": range(41, 46), "subjective": range(46, 53)}
groups = {name: json.loads((ROOT / f"{name}.json").read_text(encoding="utf-8")) for name in RANGES}
keys = json.loads((ROOT / "keys.json").read_text(encoding="utf-8"))
passages = json.loads((ROOT / "passages.json").read_text(encoding="utf-8"))
merged = {}
for name, items in groups.items():
    expected = {f"{year}-{qid}" for year in YEARS for qid in RANGES[name]}
    assert set(items) == expected, f"{name}: keys missing or extra"
    merged.update(items)
    for key, note in items.items():
        assert isinstance(note, dict) and all(isinstance(v, str) and v.strip() for v in note.values()), f"{key}: empty field"
        assert "�" not in json.dumps(note, ensure_ascii=False), f"{key}: replacement character"
        assert not re.search(r"lazynote\.cn|懒笔记刷题站|题目与逐题解析", json.dumps(note, ensure_ascii=False), re.I), f"{key}: source footer leaked"
        year, qid = map(int, key.split("-"))
        if qid <= 45:
            match = re.search(r"【答案】\s*\[?\s*([A-H])|正确段([A-H])", note["explain"])
            answer = next((part for part in match.groups() if part), None) if match else None
            assert answer == keys[str(year)][str(qid)], f"{key}: explanation answer disagrees with answer key"
        if 21 <= qid <= 40:
            translation = note["translation"]
            assert "【答案】" not in translation and "懒笔记" not in translation, f"{key}: translation contains explanation or footer"
            for option in "ABCD":
                assert len(re.findall(rf"(?m)^{option}[)）]\s*", translation)) == 1, f"{key}: Chinese question option {option} missing or duplicated"
            stem = re.sub(r"(?m)^[A-D][)）]\s*.*$", "", translation).strip()
            assert len(stem) >= 4, f"{key}: Chinese question stem missing"
        if 46 <= qid <= 52:
            assert note.get("reference"), f"{key}: reference answer missing"
        if 46 <= qid <= 50:
            assert note.get("explain", "").startswith("【意群】"), f"{key}: translation analysis missing"
        if qid in range(51, 53):
            assert note.get("explain", "").startswith("【参考译文】"), f"{key}: essay translation missing"

expected_passages = {f"{year}-{qid}" for year in YEARS for qid in (1, 21, 26, 31, 36, 41, 46)}
assert set(passages) == expected_passages, "passage key coverage"
for key,value in passages.items():
    merged[key]["passage"]=value
errata=json.loads((ROOT.parent/"papers/errata.json").read_text())
output = json.loads((ROOT.parent / "web/notes.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
assert set(output) == set(merged), "web/notes.js keys differ from extracted data"
for key, fields in merged.items():
    for field, value in fields.items():
        if field=="explain":
            for old,new in errata.get(key,{}).items():
                value=value.replace(old,new)
        if key == "2023-33" and field == "explain":
            assert output[key][field].endswith(value) and "本题存在答案分歧。" in output[key][field], "2023 disputed answer note missing"
        else:
            assert output[key].get(field) == value, f"{key}.{field}: merge altered source content"
for key, note in passages.items():
    assert len(note) >= 180 and "\ufffd" not in note, f"{key}: passage translation suspiciously short or corrupted"
    assert not re.search(r"lazynote\.cn|懒笔记刷题站", note, re.I), f"{key}: source footer leaked"

print(f"通过：{len(groups['cloze'])} 道完形、{len(groups['reading'])} 道阅读、{len(groups['new'])} 道新题型答案与 keys.json 一致")
print(f"通过：340 道阅读题中文题干和 A–D 选项完整；{len(groups['subjective'])} 道主观题参考答案及分析字段完整")
print(f"通过：{len(passages)} 篇/段译文结构完整；884 条解析合并字段与源 JSON 一致")
