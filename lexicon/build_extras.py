#!/usr/bin/env python3
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
LEX = ROOT / "lexicon"
WORDROOT = LEX / "ecdict/wordroot.txt"
RESEMBLE = LEX / "ecdict/resemble.txt"
PHRASES = LEX / "phrases.json"
OUT = WEB / "extras.js"
REPORT = LEX / "extras_report.md"
LOG = ROOT / "log/extras.log"


def assigned_json(path, assignment):
    text = path.read_text(encoding="utf-8")
    start = text.index(assignment) + len(assignment)
    return json.JSONDecoder().raw_decode(text[start:])[0]


def norm(value):
    return re.sub(r"\s+", " ", str(value).replace("’", "'").strip().lower())


def main():
    dictionary = assigned_json(WEB / "dict.js", "window.DICT=")
    papers = assigned_json(WEB / "papers.js", "window.PAPERS=")
    roots_source = json.loads(WORDROOT.read_text(encoding="utf-8"))
    terms = set(dictionary)
    roots, root_of = [], defaultdict(list)
    for symbol, item in roots_source.items():
        examples = list(dict.fromkeys(norm(word) for word in item.get("example", [])
                                      if norm(word) in terms and norm(word) != norm(symbol)))
        if not examples:
            continue
        index = len(roots)
        roots.append({"word": item.get("root", symbol), "meaning": item.get("meaning", ""),
                      "origin": item.get("origin", ""), "class": item.get("class", ""),
                      "examples": examples})
        for word in examples:
            root_of[word].append(index)

    groups, synonym_of = [], defaultdict(list)
    sections = re.split(r"(?m)^%\s*", RESEMBLE.read_text(encoding="utf-8"))
    for section in sections:
        lines = section.strip().splitlines()
        if len(lines) < 2:
            continue
        words = list(dict.fromkeys(norm(word) for word in lines[0].split(",") if norm(word) in terms))
        note = "\n".join(lines[1:]).strip()
        if len(words) < 2 or not note:
            continue
        index = len(groups)
        groups.append({"words": words, "note": note})
        for word in words:
            synonym_of[word].append(index)

    phrases = {}
    if PHRASES.exists():
        phrases = {norm(k): str(v).strip() for k, v in json.loads(PHRASES.read_text(encoding="utf-8")).items()
                   if norm(k) and str(v).strip()}
    netem_terms = set(assigned_json(WEB / "dict.js", "window.NETEM=") if "window.NETEM=" in (WEB / "dict.js").read_text(encoding="utf-8") else [])
    for phrase in netem_terms:
        if " " in phrase and phrase in dictionary:
            phrases.setdefault(phrase, dictionary[phrase][0])

    collocations, phrase_words = {}, defaultdict(list)
    function_words = {"a", "an", "the", "of", "to", "in", "as", "on", "at", "for", "by", "with", "and", "or"}
    no_hits = []
    for phrase, meaning in phrases.items():
        pattern = re.compile(r"(?<![A-Za-z])" + r"(?:\s+|-)".join(map(re.escape, phrase.split())) + r"(?![A-Za-z])", re.I)
        examples, years, match_count = [], set(), 0
        for paper in papers:
            for section in paper.get("sections", []):
                if section.get("type") != "reading":
                    continue
                text = section.get("text", "")
                for match in pattern.finditer(text):
                    match_count += 1
                    left = max(text.rfind(mark, 0, match.start()) for mark in (".", "?", "!", "\n"))
                    ends = [x for mark in (".", "?", "!", "\n") if (x := text.find(mark, match.end())) >= 0]
                    end = min(ends) + 1 if ends else len(text)
                    sentence = text[left + 1:end].strip()
                    if len(sentence) > 420:
                        sentence = sentence[:417].rstrip() + "..."
                    year = int(paper["year"])
                    years.add(year)
                    record = {"year": year, "section": section.get("title", "阅读理解"), "sentence": sentence}
                    if record not in examples:
                        examples.append(record)
        if not examples:
            no_hits.append(phrase)
            continue
        collocations[phrase] = {"meaning": meaning, "years": sorted(years), "count": match_count,
                                "examples": examples[:4]}
        for word in phrase.split():
            if word in terms and word not in function_words:
                phrase_words[word].append(phrase)

    forms_by_root = defaultdict(list)
    forms = assigned_json(WEB / "dict.js", "window.FORMS=")
    for form, root in forms.items():
        if root in terms and form in terms and form != root:
            forms_by_root[root].append(form)

    assert all(word in terms and all(0 <= i < len(roots) for i in ids) for word, ids in root_of.items())
    assert all(word in terms and all(0 <= i < len(groups) for i in ids) for word, ids in synonym_of.items())
    for phrase, item in collocations.items():
        pattern = re.compile(r"(?<![A-Za-z])" + r"(?:\s+|-)".join(map(re.escape, phrase.split())) + r"(?![A-Za-z])", re.I)
        assert item["count"] >= len(item["examples"]) and all(pattern.search(x["sentence"]) for x in item["examples"])

    data = {"roots": roots, "rootOf": dict(root_of), "synonyms": groups,
            "synonymOf": dict(synonym_of), "collocations": collocations,
            "phraseWords": dict(phrase_words), "forms": dict(forms_by_root)}
    OUT.write_text("window.WORD_EXTRA_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n" + RUNTIME,
                   encoding="utf-8")

    graduate = set(assigned_json(WEB / "dict.js", "window.NETEM="))
    root_terms = sum(bool(root_of.get(word)) for word in graduate)
    synonym_terms = sum(bool(synonym_of.get(word)) for word in graduate)
    report = f"""# 词汇拓展数据核查

构建时间：以本次项目构建日志为准。数据来源为随项目保存的 ECDICT MIT 仓库快照。

## 数据范围

| 内容 | 记录 | 考研词覆盖 |
|---|---:|---:|
| 词根、前缀及后缀条目 | {len(roots)} | {root_terms}/5528 |
| 近义词辨析组 | {len(groups)} | {synonym_terms}/5528 |
| 真题阅读中出现的搭配 | {len(collocations)} | 按搭配实际词项显示 |
| ECDICT 词形映射 | {len(forms)} | 运行时按当前词条查询 |

词根线索仅按上游词根表的显式例词建立。近义词辨析显示 ECDICT 的原始词组及说明。词形变化从 ECDICT 的 exchange 映射生成。短语释义来自 `lexicon/phrases.json` 与 NETEM 唯一短语词条，例句只从应用内 2010—2026 年阅读原文逐字检出，显示真实年份和篇目。

## 搭配抽取

搭配词条逐项匹配真题阅读正文，共命中 {sum(x['count'] for x in collocations.values())} 次。每条最多保留 4 个例句供抽查；应用每次展示最多 2 个。短语清单中有释义但没有出现在 2010—2026 年阅读正文的项目不显示真题搭配，见构建日志 `no_exam_hits`。短语界定由编辑者提供，脚本只验证真题原句中是否实际出现。

## 限制

ECDICT 的同根例词和近义词说明沿用上游编辑内容，程序没有重新判定历史词源或重新编写语义。数据没有提供可核验的短语搭配统计库，因此搭配范围限于人工提供或 NETEM 收录的词条，并只显示真题正文中实际匹配的例句。未匹配的组合不会推断为搭配。
"""
    REPORT.write_text(report, encoding="utf-8")
    LOG.write_text(f"roots={len(roots)} root_mapped_words={len(root_of)}\nsynonym_groups={len(groups)} synonym_mapped_words={len(synonym_of)}\nexam_collocations={len(collocations)} occurrences={sum(x['count'] for x in collocations.values())}\nno_exam_hits={', '.join(no_hits)}\noutput={OUT} bytes={OUT.stat().st_size}\n", encoding="utf-8")
    print(LOG.read_text(encoding="utf-8"), end="")


RUNTIME = r'''(function(){
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const data=window.WORD_EXTRA_DATA;
  const norm=s=>String(s||"").replace(/[’]/g,"'").trim().toLowerCase().replace(/\s+/g," ");
  const hit=(word,label)=>`<button class="word-hit" data-word="${esc(word)}">${esc(label||word)}</button>`;
  const section=(title,body)=>body?`<section class="word-extra-card"><h4>${title}</h4>${body}</section>`:"";
  window.wordExtras=function(value,seed=0,example){
    const rotate=items=>items.slice(seed%items.length).concat(items.slice(0,seed%items.length));
    if(!data)return "";
    const word=norm(value),lemma=(window.FORMS||{})[word]||word,dict=window.DICT||{};
    const rootIds=data.rootOf[lemma]||data.rootOf[word]||[];
    const roots=rootIds.slice(0,3).map(i=>data.roots[i]);
    const rootHtml=roots.map(r=>`<li><b>${esc(r.word)}</b> · ${esc(r.meaning)}${r.origin?` <small>${esc(r.origin)}</small>`:""}<div class="word-extra-related">${r.examples.filter(w=>w!==lemma&&dict[w]).slice(0,5).map(w=>`${hit(w)} <small>${esc(dict[w][0])}</small>`).join("　")}</div></li>`).join("");
    const variant=(data.forms[lemma]||[]).filter(w=>dict[w]).slice(0,8);
    const formsHtml=variant.length?`<p>${[lemma,...variant].map(w=>`${hit(w)} <small>${esc(dict[w][0])}</small>`).join("　")}</p>`:"";
    const synIds=(data.synonymOf[lemma]||data.synonymOf[word]||[]).slice(0,2);
    const synHtml=synIds.map(i=>{const g=data.synonyms[i];return `<div class="word-extra-syn">${g.words.map(w=>`${hit(w)} <small>${esc(dict[w]?dict[w][0]:"")}</small>`).join("　")}<details><summary>查看词义辨析</summary><p>${esc(g.note).replace(/\n/g,"<br>")}</p></details></div>`;}).join("");
    const phrases=rotate(data.phraseWords[lemma]||data.phraseWords[word]||[]).map(p=>[p,data.collocations[p]]).filter(([,v])=>v).slice(0,6);
    const phraseHtml=phrases.map(([phrase,p])=>`<article class="word-extra-phrase"><div>${dict[phrase]?hit(phrase,phrase):esc(phrase)} <span>${esc(p.meaning)}</span></div><small>考研英语一阅读真题 · ${p.years.length} 年出现 ${p.count} 次</small>${rotate(p.examples).slice(0,2).map(x=>example?example({sentence:x.sentence,source:x.year+" · "+x.section},lemma):esc(x.sentence)).join("")}</article>`).join("");
    return section("词形变化",formsHtml)+section("词根与构词关联",rootHtml?`<ul>${rootHtml}</ul>`:"")+section("近义词辨析",synHtml)+section("真题中的搭配",phraseHtml);
  };
})();
'''


if __name__ == "__main__":
    main()
