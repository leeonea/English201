#!/usr/bin/env python3
import csv
import json
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
NETEM = ROOT / "lexicon/netem/netem_full_list.json"
ECDICT = ROOT / "lexicon/ecdict/ecdict.csv"
PAPERS = ROOT / "papers/raw"
OUT = ROOT / "web/dict.js"
LOG = ROOT / "log/dict.log"
TOKEN = re.compile(r"[a-z]+(?:['’][a-z]+)*(?:-[a-z]+(?:['’][a-z]+)*)*", re.I)
WORD = re.compile(r"^[a-z]+(?:['-][a-z]+)*$", re.I)
TERM = re.compile(r"^[a-z]+(?:['-][a-z]+)*(?: [a-z]+(?:['-][a-z]+)*)*$", re.I)
COMMON_TAGS = {"zk", "gk", "cet4", "cet6", "ky", "toefl", "ielts", "gre"}
FREQUENCY_LIMIT = 30000
POS_LABELS = {
    "n.": "n.", "v.": "v.", "vt.": "v.", "vi.": "v.",
    "vt.vi.": "v.", "vi.vt.": "v.",
    "a.": "adj.", "adj.": "adj.", "ad.": "adv.", "adv.": "adv.",
    "prep.": "prep.", "pron.": "pron.", "conj.": "conj.",
    "art.": "art.", "aux.": "aux.", "num.": "num.",
    "int.": "interj.", "interj.": "interj.", "exclam.": "interj.",
}
POS_ORDER = ("n.", "v.", "adj.", "adv.", "prep.", "pron.", "conj.",
             "art.", "aux.", "num.", "interj.", "inf.", "det.", "modal.", "prop.n.", "phr.", "contr.", "suf.")
POS_OVERRIDES = {
    "analog": {"n.", "adj."}, "cyberspace": {"n."}, "fertiliser": {"n."},
    "trousers": {"n."},
}
PHRASE_POS = {
    "according to": "prep.", "air conditioning": "n.", "ice cream": "n.",
    "living room": "n.", "ought to": "aux.", "owing to": "prep.",
}
GLOSS_OVERRIDES = {
    "the": "定冠词，表示特指；这（个）、那（个）；这些、那些",
    "a": "一个；某一；（用于名词前表示一类）",
    "be": "是；成为；处于（某种状态）；存在",
    "to": "到、向、往；给；不定式标记（to do）",
    "of": "……的；属于……的；含有、由……组成；关于",
    "and": "和、与；并且；然后",
    "in": "在……内；在……期间；处于某种状态；从事、参加",
    "have": "有、拥有；进行、经历；使、让；（助动词）已经",
    "that": "那个；那件事；（引导从句）……的",
    "it": "它；（作形式主语或宾语）；（指时间、天气、距离等）",
    "for": "为了；给；代替；持续；因为",
    "on": "在……上；关于；继续；处于开启或运转状态",
    "they": "他们；她们；它们；（单数用法）某人",
    "you": "你；你们；（泛指）任何人",
    "with": "和……一起；带有；用、以；由于",
    "as": "作为；像、如同；当……时；因为；随着",
    "their": "他们的；她们的；它们的；（单数用法）某人的",
    "by": "由、被；通过；在……旁边；不迟于",
    "from": "从；来自；由于；根据",
    "at": "在（地点、时间）；以（速度、价格）；处于（状态）",
    "will": "将、会；愿意；意愿；遗嘱",
    "do": "做；进行；完成；（助动词）构成疑问、否定或强调",
    "this": "这个；这件事、这种情况；这（指刚提到的事）",
    "or": "或、或者；否则",
    "can": "能够；可以；罐头（名词）",
    "one": "一；一个；某人、某物；（代词）一个",
    "but": "但是、可是；除……之外；仅仅",
    "people": "人；人们；人民；民族",
    "what": "什么；什么事、什么东西；……的事物（what 从句）",
    "there": "那里；在那边；（there be）有、存在",
    "well": "好；健康；井；涌出；嗯（语气词）",
    "about": "关于；大约；在周围；四处",
    "make": "做、制造；使……成为；导致；安排",
    "which": "哪一个、哪些；（引导定语从句）……的那个、那些",
    "when": "什么时候；当……时；那时",
    "should": "应该；理应；（表示推测）可能、会",
    "your": "你的；你们的；（泛指）自己的",
    "use": "使用；用途；用法；习惯",
    "all": "全部；所有；每一个；完全（地）",
    "each": "每个；各自；每一个",
    "some": "一些；若干；某个；大约",
    "other": "其他的；另一个；其余的人或物",
    "if": "如果；是否；即使",
    "word": "词、单词；话语；诺言",
    "may": "可以；可能；愿（表示祝愿）；五月（May）",
    "take": "拿、取；带去；接受；花费（时间）；乘坐",
    "most": "大多数（的）；最多；非常",
    "up": "向上；在上方；起床；完成；增强",
    "her": "她；她的",
    "would": "将会、会；愿意；过去常常；（假设）会",
    "like": "喜欢；像、如同；例如；相似的人或物",
    "through": "通过；穿过；从头到尾；凭借",
    "man": "男人；成年男子；人类（泛指，旧用法）",
    "work": "工作；作品；起作用；运转",
    "good": "好的；善；好处；有益之处",
    "over": "在……上方；越过；超过；结束；遍及",
    "live": "居住；生活；活的；现场直播的",
    "long": "长的；长时间的；渴望（动词）",
    "line": "线；路线；队列；排队；台词",
    "even": "甚至；即使；平坦的；偶数的",
    "mean": "意思是；意味着；打算；刻薄的；平均的",
    "letter": "信；字母；字面、字面意义",
    "state": "州；国家；状态；陈述、说明",
    "book": "书；预订；记账",
    "second": "第二；秒；支持（某项提议）；次要的",
    "right": "正确的；右边的；权利；恰当的",
    "call": "称呼；打电话；叫、喊；召集；呼吁",
    "cause": "原因；事业；导致；造成",
    "few": "少数；很少的；几个（a few 表示一些）",
    "while": "当……时；而、然而；尽管；一会儿",
    "point": "点；要点；观点；指出；指向",
    "last": "最后的；上一个；最近的；持续",
    "place": "地方；放置；名次",
    "still": "仍然；静止的；然而",
    "change": "改变；变化；零钱；更换",
    "lead": "带领、引导；导致；领先；铅（名词）",
    "off": "离开；关闭；停止；不在原处",
    "spend": "花费（金钱或时间）；度过",
    "back": "背部；后面；回去；支持",
    "early": "早期；早的；提早（地）",
    "little": "小的；少的；很少；一点",
}
IPA_OVERRIDES = {"it": "/ɪt/", "the": "/ðiː/; /ðə/"}


def normalize(word):
    return word.strip().replace("’", "'").lower()


def paper_words():
    counts = Counter()
    files = sorted(PAPERS.glob("*.docx"))
    for path in files:
        with zipfile.ZipFile(path) as docx:
            parts = [name for name in docx.namelist()
                     if name.startswith("word/") and name.endswith(".xml")
                     and any(key in name for key in ("document", "header", "footer", "footnote", "endnote"))]
            text = []
            for name in parts:
                root = ElementTree.fromstring(docx.read(name))
                text.extend((node.text or "") for node in root.iter()
                            if node.tag.rsplit("}", 1)[-1] == "t")
            counts.update(normalize(token) for token in TOKEN.findall(" ".join(text)))
    return counts, files


def short_meaning(value):
    lines = []
    for line in re.split(r"[\r\n]+", value.replace(r"\n", "\n").strip()):
        line = re.sub(r"\s+", " ", line).strip()
        if line and line not in lines:
            lines.append(line)
        if len(lines) == 5:
            break
    return "；".join(lines)[:360]


def parse_pos(value):
    labels = set()
    for line in value.replace(r"\n", "\n").replace(r"\r", "\r").splitlines():
        match = re.match(r"\s*(vt\.vi\.|vi\.vt\.|[a-z]+\.)\s", line, re.I)
        if match and match.group(1).lower() in POS_LABELS:
            labels.add(POS_LABELS[match.group(1).lower()])
    return labels


def parse_definition_pos(value):
    labels = set()
    for line in value.replace(r"\n", "\n").splitlines():
        match = re.match(r"\s*([nvsr])\.\s+", line)
        if match:
            labels.add({"n": "n.", "v": "v.", "s": "adj.", "r": "adv."}[match.group(1)])
        elif re.match(r"\s*a\.\s+", line):
            labels.add("adj.")
    return labels


def rank(row):
    values = []
    for key in ("bnc", "frq"):
        try:
            value = int(row.get(key) or 0)
            if value > 0:
                values.append(value)
        except ValueError:
            pass
    return min(values, default=0)


def main():
    paper_count, papers = paper_words()
    if len(papers) != 17:
        raise SystemExit(f"Expected 17 year files, found {len(papers)}")

    netem_doc = json.loads(NETEM.read_text(encoding="utf-8"))
    netem_words = netem_doc["5530考研词汇词频排序表"]
    netem_terms = list(dict.fromkeys(normalize(item["单词"]) for item in netem_words
                                    if TERM.fullmatch(normalize(item["单词"]))))
    netem_set = set(netem_terms)
    entries = {}
    netem_aliases = {}
    for item in netem_words:
        word = normalize(item["单词"])
        if not TERM.fullmatch(word):
            continue
        meaning = short_meaning(item.get("释义", ""))
        if word in entries:
            entries[word][0] = "；".join(dict.fromkeys(filter(None, (entries[word][0], meaning))))
        else:
            entries[word] = [meaning, item.get("英式音标", ""), 1, 0, ""]
        alias = normalize(item.get("其他拼写") or "")
        if alias and WORD.fullmatch(alias):
            netem_aliases[alias] = word

    selected = {}
    exchanges = {}
    parts_of_speech = defaultdict(set)
    selected_roots = set(entries)
    for row in csv.DictReader(ECDICT.open(encoding="utf-8", newline="")):
        word = normalize(row.get("word", ""))
        if not WORD.fullmatch(word):
            continue
        tags = set((row.get("tag") or "").lower().split())
        freq_rank = rank(row)
        from_paper = paper_count[word] > 0
        if not (word in entries or from_paper or freq_rank and freq_rank <= FREQUENCY_LIMIT
                or tags & COMMON_TAGS):
            continue
        meaning = short_meaning(row.get("translation", ""))
        if not meaning:
            continue
        translated_pos = parse_pos(row.get("translation", ""))
        parts_of_speech[word].update(translated_pos or parse_definition_pos(row.get("definition", "")))
        candidate = [
            meaning,
            row.get("phonetic", "").strip(),
            int(word in entries),
            0,
            "",
        ]
        if word in entries and row.get("exchange"):
            exchanges[word] = row["exchange"]
        if word not in entries:
            previous = selected.get(word)
            score = (int(bool(candidate[1])), int(candidate[2]), min(freq_rank or 999999, 999999))
            if previous is None or score < previous[0]:
                selected[word] = (score, candidate, row.get("exchange", ""))
            selected_roots.add(word)

    for word, (_, candidate, _) in selected.items():
        entries[word] = candidate
    exchanges.update({word: value[2] for word, value in selected.items() if value[2]})
    if set(GLOSS_OVERRIDES) - entries.keys():
        raise SystemExit(f"Missing reviewed glossary entries: {sorted(set(GLOSS_OVERRIDES) - entries.keys())}")
    for word, meaning in GLOSS_OVERRIDES.items():
        entries[word][0] = meaning
    for word, phonetic in IPA_OVERRIDES.items():
        entries[word][1] = phonetic
    for word, labels in POS_OVERRIDES.items():
        parts_of_speech[word].update(labels)
    for word, label in PHRASE_POS.items():
        parts_of_speech[word] = {label}
    for word, data in entries.items():
        data[4] = " ".join(tag for tag in POS_ORDER if tag in parts_of_speech[word])

    reviewed = set()
    with (ROOT / "lexicon/paper_usage.tsv").open(encoding="utf-8") as file:
        for word, tags, *gloss in csv.reader(file, delimiter="\t"):
            if word not in entries or word in reviewed or not tags or set(tags.split()) - set(POS_ORDER):
                raise ValueError(f"请检查真题词性记录 {word} {tags}")
            if gloss:
                if word in netem_set or len(gloss) != 1 or not gloss[0].strip():
                    raise ValueError(f"请检查真题释义记录 {word}")
                entries[word][0] = gloss[0]
            entries[word][4] = tags
            reviewed.add(word)
    entries["saw"][0]="锯；锯开；see（看见）的过去式"
    forms_to_roots = defaultdict(set)
    for word, exchange in exchanges.items():
        for part in exchange.split("/"):
            if ":" not in part:
                continue
            tag, form = part.split(":", 1)
            form = normalize(form)
            if form and WORD.fullmatch(form) and form != word:
                if tag == "0" and form in entries:
                    forms_to_roots[word].add(form)
                elif tag in {"p","d","i","3","s","r","t"}:
                    forms_to_roots[form].add(word)

    for alias, root in netem_aliases.items():
        # NETEM contains some likely typos. Accept a spelling only if it appears in the
        # actual papers or ECDICT records it with a corpus frequency.
        if alias not in netem_set and (paper_count[alias] > 0 or alias in selected_roots):
            forms_to_roots[alias].add(root)

    forms = {
        form: next(iter(roots))
        for form, roots in forms_to_roots.items()
        if len(roots) == 1 and next(iter(roots)) in entries and form not in netem_set
    }

    for form, root in list(forms.items()):
        seen = {form}
        while root in forms and root not in seen:
            seen.add(root)
            root=forms[root]
        if root in seen:
            del forms[form]
        else:
            forms[form]=root

    forms = {w:r for w,r in forms.items() if r not in {"am","are","does"}}
    forms.update({"am":"be", "are":"be", "does":"do"})
    forms.pop("gps", None)  # 真题中的 GPS 是全球定位系统。
    for word, root in forms.items():
        if word in entries and not entries[word][4] and entries[root][4]:
            entries[word][4] = entries[root][4]
    entries["found"][0]="创立，建立；find（发现，找到）的过去式和过去分词"
    entries["being"][0]="生物，存在；be 的现在分词"
    entries["better"][0]="更好的，更好地；改善；good 或 well 的比较级"
    canonical_counts = Counter()
    for form, count in paper_count.items():
        root = forms.get(form, form)
        if root in entries:
            canonical_counts[root] += count
    for word, data in entries.items():
        data[3] = canonical_counts[word]

    OUT.write_text(
        "window.DICT=" + json.dumps(entries, ensure_ascii=False, separators=(",", ":")) +
        ";\nwindow.FORMS=" + json.dumps(forms, ensure_ascii=False, separators=(",", ":")) +
        ";\nwindow.NETEM=" + json.dumps(netem_terms, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    known = sum(count for word, count in paper_count.items()
                if word in entries or forms.get(word) in entries)
    total = sum(paper_count.values())
    missing = sorted({word for word in paper_count if word not in entries and word not in forms})
    LOG.write_text(
        f"source=NETEMVocabulary {len(netem_words)} rows, {len(netem_terms)} normalized terms (CC BY-NC-SA 4.0)\n"
        f"source=ECDICT ecdict.csv (MIT repository; filtered by frequency<= {FREQUENCY_LIMIT}, exam tags, or actual paper tokens)\n"
        f"papers={len(papers)} DOCX files, years 2010-2026\n"
        f"paper_token_count={total}\n"
        f"paper_token_coverage={known}/{total} ({known / total:.2%})\n"
        f"dictionary_entries={len(entries)}\n"
        f"graduate_exam_entries={sum(bool(row[2]) for row in entries.values())}\n"
        f"entries_with_pos={sum(bool(row[4]) for row in entries.values())}\n"
        f"graduate_exam_entries_with_pos={sum(bool(row[2] and row[4]) for row in entries.values())}\n"
        f"pos_labels={', '.join(POS_ORDER)}\n"
        f"form_mappings={len(forms)}\n"
        f"unmatched_paper_forms={len(missing)}\n"
        f"unmatched_sample={', '.join(missing[:80])}\n"
        f"output={OUT} bytes={OUT.stat().st_size}\n",
        encoding="utf-8",
    )
    print(LOG.read_text(encoding="utf-8"), end="")


if __name__ == "__main__":
    main()
