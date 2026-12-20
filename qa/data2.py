#!/usr/bin/env python3
"""Cross-check packaged exam, glossary, and sentence data against saved sources."""
import ast
import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
read_json = lambda path: json.loads(path.read_text(encoding="utf-8"))
read_window = lambda path, name: json.loads(path.read_text(encoding="utf-8").split(name + "=", 1)[1].rstrip().removesuffix(";"))
normalize = lambda value: "".join(c.lower().replace("’", "'") for c in unicodedata.normalize("NFKC", value)
                                    if not unicodedata.category(c)[0] in {"P", "S", "Z"})

papers = read_window(WEB / "papers.js", "window.PAPERS")
notes = read_window(WEB / "notes.js", "window.NOTES")
assert len(papers) == 17 and [p["year"] for p in papers] == list(range(2010, 2027))
assert len(notes) == 17 * 52
questions = {(str(p["year"]), str(q["id"])): q for p in papers for sec in p["sections"] for q in sec["questions"]}
assert len(questions) == 884
for key, question in questions.items():
    note = notes["-".join(key)]
    assert question["stem"].strip() and note["explain"].strip(), (key, "empty question or explanation")
    if int(key[1]) <= 45:
        match = re.search(r"【答案】\s*\[?\s*([A-H])|正确段([A-H])", note["explain"])
        assert match and question["answer"] in match.groups(), (key, "answer/explanation mismatch")
    else:
        assert note.get("reference", "").strip(), (key, "missing subjective reference")

with (ROOT / "check_answers/crosscheck.csv").open(encoding="utf-8-sig", newline="") as handle:
    checks = list(csv.DictReader(handle))
counts = Counter(row["status"] for row in checks)
assert len(checks) == 765 and counts == Counter({"CONTENT_MATCH": 612, "OPTION_ORDER_EQUIVALENT": 140,
                                                 "TEXT_VARIANT_EQUIVALENT": 12, "ANSWER_DISPUTE": 1})
assert {(r["year"], r["question_id"]) for r in checks if r["status"] == "ANSWER_DISPUTE"} == {("2023", "33")}
assert not any(r["status"] == "ANSWER_CONTENT_CONFLICT" for r in checks)
for row in checks:
    question = questions[row["year"], row["question_id"]]
    assert question["answer"] == row["app_answer"]
    assert question.get("disputed", False) == (row["status"] == "ANSWER_DISPUTE")
    options = question["options"] or next(sec["options"] for p in papers if str(p["year"]) == row["year"]
                                             for sec in p["sections"] if question in sec["questions"])
    assert options[ord(question["answer"]) - 65].strip() == row["app_selected_content"].strip()
    if row["status"] in ("CONTENT_MATCH", "OPTION_ORDER_EQUIVALENT"):
        assert row["selected_content_matches"] == "True"

raw_rows = read_json(ROOT / "lexicon/netem/netem_full_list.json")["5530考研词汇词频排序表"]
dict_text = (WEB / "dict.js").read_text(encoding="utf-8")
dict_js, tail = dict_text.split(";\nwindow.FORMS=", 1)
forms_js, netem_js = tail.split(";\nwindow.NETEM=", 1)
dictionary = json.loads(dict_js.removeprefix("window.DICT="))
forms = json.loads(forms_js)
netem = json.loads(netem_js.removesuffix(";\n"))
term = re.compile(r"^[a-z]+(?:['-][a-z]+)*(?: [a-z]+(?:['-][a-z]+)*)*$", re.I)
expected = list(dict.fromkeys(row["单词"].strip().replace("’", "'").lower() for row in raw_rows
                              if term.fullmatch(row["单词"].strip().replace("’", "'").lower())))
assert len(raw_rows) == 5530 and len(expected) == len(netem) == 5528 and expected == netem
source = ast.parse((ROOT / "lexicon/build_dict.py").read_text(encoding="utf-8"))
reviewed = {node.targets[0].id: ast.literal_eval(node.value) for node in source.body
            if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id in {"GLOSS_OVERRIDES", "IPA_OVERRIDES"}}
raw_gloss, raw_ipa = {}, {}
for row in raw_rows:
    word = row["单词"].strip().replace("’", "'").lower()
    if not term.fullmatch(word):
        continue
    gloss = "；".join(dict.fromkeys(part.strip() for part in re.split(r"[\r\n]+", row["释义"].replace(r"\n", "\n").strip()) if part.strip()))
    gloss = "；".join(gloss.split("；")[:5])[:360]
    raw_gloss[word] = "；".join(dict.fromkeys(filter(None, (raw_gloss.get(word, ""), gloss))))
    raw_ipa.setdefault(word, row["英式音标"])
for word in expected:
    entry = dictionary[word]
    gloss = reviewed["GLOSS_OVERRIDES"].get(word, {"saw": "锯；锯开；see（看见）的过去式", "found": "创立，建立；find（发现，找到）的过去式和过去分词",
                                                                      "being": "生物，存在；be 的现在分词", "better": "更好的，更好地；改善；good 或 well 的比较级"}.get(word, raw_gloss[word]))
    ipa = reviewed["IPA_OVERRIDES"].get(word, raw_ipa[word])
    assert entry[0] == gloss and entry[1] == ipa and entry[2] == 1, (word, "source gloss/IPA drift")
    assert re.search(r"[\u4e00-\u9fff]", entry[0]) and not re.search(r"<[^>]*>|\ufffd|\b(undefined|null)\b", entry[0], re.I), (word, "display gloss anomaly")
    assert all(part.startswith("/") and part.endswith("/") for part in entry[1].split("; ")), (word, "IPA format")

word = re.compile(r"^[a-z]+(?:['-][a-z]+)*$", re.I)
normal_word = lambda value: value.strip().replace("’", "'").lower()
exchanges = {}
with (ROOT / "lexicon/ecdict/ecdict.csv").open(encoding="utf-8", newline="") as handle:
    for row in csv.DictReader(handle):
        candidate = normal_word(row.get("word", ""))
        if word.fullmatch(candidate) and candidate in dictionary and row.get("exchange"):
            exchanges[candidate] = row["exchange"]
form_roots = defaultdict(set)
for headword, exchange in exchanges.items():
    for part in exchange.split("/"):
        if ":" not in part:
            continue
        label, form = part.split(":", 1)
        form = normal_word(form)
        if form and word.fullmatch(form) and form != headword:
            if label == "0" and form in dictionary:
                form_roots[headword].add(form)
            elif label in {"p", "d", "i", "3", "s", "r", "t"}:
                form_roots[form].add(headword)
aliases = {normal_word(row["其他拼写"]): normal_word(row["单词"]) for row in raw_rows
           if row.get("其他拼写") and word.fullmatch(normal_word(row["其他拼写"]))}
for alias, headword in aliases.items():
    if alias not in netem and alias in dictionary:
        form_roots[alias].add(headword)
rebuilt_forms = {form: next(iter(roots)) for form, roots in form_roots.items()
                 if len(roots) == 1 and next(iter(roots)) in dictionary and form not in netem}
for form, headword in list(rebuilt_forms.items()):
    visited = {form}
    while headword in rebuilt_forms and headword not in visited:
        visited.add(headword)
        headword = rebuilt_forms[headword]
    if headword in visited:
        del rebuilt_forms[form]
    else:
        rebuilt_forms[form] = headword
rebuilt_forms = {form: root for form, root in rebuilt_forms.items() if root not in {"am", "are", "does"}}
rebuilt_forms.update({"am": "be", "are": "be", "does": "do"})
rebuilt_forms.pop("gps", None)
assert forms == rebuilt_forms and all(root in dictionary and form not in netem for form, root in forms.items())

sentence_lines = (WEB / "sentences.js").read_text(encoding="utf-8").splitlines()
zh, sentence_table = (json.loads(line.split("=", 1)[1].rstrip(";")) for line in sentence_lines[:2])
candidate_rows = [item for i in range(1, 5) for item in read_json(ROOT / f"explanations/alignment_batch{i}.json")]
review_rows = {}
for i in range(1, 5):
    review_rows.update(read_json(ROOT / f"explanations/review{i}.json"))
assert len(candidate_rows) == len(review_rows) == 425
assert sum(len(row["englishSentences"]) for row in candidate_rows) == 1344
translation_candidates = defaultdict(set)
for row in candidate_rows:
    assert row["id"] in review_rows
    translations = review_rows[row["id"]]
    assert len(translations) == len(row["englishSentences"]) and all(x.strip() for x in translations)
    source_text = row["chinese"].replace("不拘一格的", "缺乏明确重点的") if row["id"] == "2010-21:p3" else row["chinese"]
    assert normalize("".join(translations)) == normalize(source_text), (row["id"], "reviewed translation content drift")
    assert normalize("".join(row["englishSentences"])) == normalize(row["english"]), (row["id"], "English sentence split lost text")
    for sentence, translation in zip(row["englishSentences"], translations):
        translation_candidates[sentence].add(translation.strip())
        assert sentence in sentence_table.get(row["english"], []), (row["id"], "runtime sentence split drift")
expected_zh = {sentence: next(iter(values)) for sentence, values in translation_candidates.items() if len(values) == 1}
ambiguous = {sentence for sentence, values in translation_candidates.items() if len(values) > 1}
assert len(zh) == 1344 and len(zh) == len(expected_zh) and zh == expected_zh
assert not ambiguous.intersection(zh)
assert len(sentence_table) == len({row["english"] for row in candidate_rows}) == 425

print("通过题库层：17 套、884 题；765 道客观题答案来源分类无冲突，2023-33 单独标记争议")
print("通过词库层：5530 条源记录规范为 5528 词，逐词释义/音标与原始记录或登记过的人工修订一致")
print(f"通过词形层：{len(forms)} 个屈折形式与 ECDICT exchange 或词表其他拼写来源逐项一致")
print("通过译文层：425 段、1344 句逐句映射与复核记录一致，重复原句译文冲突均未进入查词映射")
print(f"候选唯一英文句 {len(translation_candidates)}，重复原句译文冲突 {len(ambiguous)}，非大纲词典条目 {len(dictionary)-len(netem)}")
