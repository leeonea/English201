#!/usr/bin/env python3
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
rows = json.loads((ROOT / "lexicon/netem/netem_full_list.json").read_text(encoding="utf-8"))["5530考研词汇词频排序表"]
source = (ROOT / "web/dict.js").read_text(encoding="utf-8")
dict_js, forms_js = source.split(";\nwindow.FORMS=", 1)
forms_js, netem_js = forms_js.split(";\nwindow.NETEM=", 1)
dictionary = json.loads(dict_js.removeprefix("window.DICT="))
forms = json.loads(forms_js)
netem = json.loads(netem_js.removesuffix(";\n"))
normalize = lambda word: word.strip().replace("’", "'").lower()
term = re.compile(r"^[a-z]+(?:['-][a-z]+)*(?: [a-z]+(?:['-][a-z]+)*)*$", re.I)
expected = list(dict.fromkeys(normalize(row["单词"]) for row in rows if term.fullmatch(normalize(row["单词"]))))

assert len(rows) == 5530
assert len(expected) == len(netem) == 5528
assert expected == netem
assert all(row["释义"] and row["英式音标"] for row in rows)
assert all(all(part.startswith("/") and part.endswith("/") for part in re.split(r";\s*", row["英式音标"])) for row in rows)
assert all(word in dictionary and dictionary[word][2] == 1 for word in netem)
assert {word for word, entry in dictionary.items() if entry[2]} == set(netem)
assert not set(forms) & set(netem)
assert all(root in dictionary for root in forms.values())
assert all(len(entry) == 5 for entry in dictionary.values())
core_pos = {
    "be": "v. aux.", "have": "v. aux.", "do": "v. aux.",
    "to": "prep. inf.", "the": "art.", "a": "art.", "of": "prep.",
    "can": "modal. n.", "will": "modal. n.",
    "that": "det. pron. conj.", "like": "n. v. adj. adv. prep.",
    "in": "prep. adv.", "good": "n. adj.",
    "study": "n. v.", "record": "n. v. adj.",
    "with": "prep.", "it": "pron.", "at": "prep.",
    "he": "pron.", "who": "pron.", "if": "conj.", "my": "det.", "should": "modal.",
}
assert {word: dictionary[word][4] for word in core_pos} == core_pos
exam_pos = {
    "bacteria": "n.", "agenda": "n.", "laptop": "n.", "cyberspace": "n.",
    "industrialise": "v.", "fertiliser": "n.", "generalise": "v.",
    "analog": "n. adj.", "data": "n.", "internet": "n.", "mobilise": "v.",
    "according to": "prep.", "air conditioning": "n.", "ice cream": "n.",
    "living room": "n.", "ought to": "aux.", "owing to": "prep.",
    "scissors": "n.", "trousers": "n.",
}
assert {word: dictionary[word][4] for word in exam_pos} == exam_pos
labels = {tag for entry in dictionary.values() for tag in entry[4].split()}
assert labels == {"n.", "v.", "adj.", "adv.", "prep.", "pron.", "conj.",
                  "art.", "aux.", "num.", "interj.", "inf.", "det.", "modal.", "prop.n.", "phr.", "contr.", "suf."}
assert all(dictionary[word][4] for word in netem)
assert dictionary["gdp"][4] == "n." and "国内生产总值" in dictionary["gdp"][0]
assert dictionary["dnt"][4] == "n." and "请勿跟踪" in dictionary["dnt"][0]
assert dictionary["alice"][4] == "prop.n." and "人名" in dictionary["alice"][0]
assert "gps" not in forms and "全球定位系统" in dictionary["gps"][0]
assert dictionary["wasn't"][4] == "contr." and "was not" in dictionary["wasn't"][0]
assert dictionary["it"][1] == "/ɪt/"
assert dictionary["the"][1] == "/ðiː/; /ðə/"
assert dictionary["may"][0] == "可以；可能；愿（表示祝愿）；五月（May）"
assert dictionary["march"][0] == "行进；三月"

print(f"PASS raw={len(rows)} unique={len(netem)} dictionary={len(dictionary)} forms={len(forms)}")
print(f"POS labels={len(labels)} exam_coverage={sum(bool(dictionary[word][4]) for word in netem)}/{len(netem)}")
for w,root in {'am':'be','are':'be','does':'do','went':'go','worked':'work','studies':'study','abilities':'ability','children':'child','books':'book','accepted':'accept','declined':'decline'}.items():
    assert forms.get(w)==root,(w,forms.get(w))
assert not set(forms).intersection(forms.values())
print("通过：常用屈折词形、原形方向和独立大纲词")
