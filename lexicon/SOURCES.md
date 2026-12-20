# 词库构建来源

## NETEMVocabulary
- 仓库：https://github.com/exam-data/NETEMVocabulary
- 版本：commit 1ba76d1（2026-11-21）
- 输入：netem_full_list.json，完整词频表 5,530 词
- 许可：CC BY-NC-SA 4.0，完整文本随包放在 ../web/licenses.txt

## ECDICT
- 仓库：https://github.com/skywind3000/ECDICT
- 版本：commit 39cfb96（2026-11-02）
- 输入：ecdict.csv，从 770,611 条词目中筛选常用词、考试词以及 2010—2026 真题实际出现词形
- 许可：仓库标注 MIT，完整文本随包放在 ../web/licenses.txt
- 上游注明词典汇总自多个来源，未逐条提供释义权利记录，见随包许可说明

`window.DICT[word]` 的第 5 项保存词性缩写。先读取 ECDICT 中文释义行首的明确词性标签；未标注的词条只读取英文 definition 中带句点的 WordNet 标签，并通过 ECDICT 词形映射继承原形词性。没有明确标签的词保留空值，不按拼写词尾推测。`v.` 合并 `vi.`、`vt.`，`a.` 合并为 `adj.`，`ad.` 合并为 `adv.`；`s.` 合并为 `adj.`，`r.` 合并为 `adv.`。

NETEM 短语词性单独核对为 `according to`（`prep.`）、`air conditioning`（`n.`）、`ice cream`（`n.`）、`living room`（`n.`）、`ought to`（`aux.`）和 `owing to`（`prep.`）。核对参考：[according to](https://dictionary.cambridge.org/dictionary/english/according-to)、[air conditioning](https://dictionary.cambridge.org/dictionary/english/air-conditioning)、[ice cream](https://dictionary.cambridge.org/dictionary/english/ice-cream)、[living room](https://dictionary.cambridge.org/dictionary/english/living-room)、[ought](https://dictionary.cambridge.org/dictionary/english/ought)、[owing to](https://dictionary.cambridge.org/dictionary/english/owing-to)。

## 真题与常用词核对

[人工核对表](paper_usage.tsv)保存词条、用空格分隔的标签和可选的非大纲释义。核对范围包括高频功能词、缩约式、新闻中的机构缩写、人名和复合词。生成时验证词条存在、标签合法、词条不重复，并阻止该表覆盖大纲原释义。人工标记优先于自动抽取。专有名词使用 `prop.n.`，缩约式和后缀分别使用 `contr.` 和 `suf.` 说明形式。

功能词参考 [Cambridge 关于 to 的说明](https://dictionary.cambridge.org/grammar/british-grammar/to)及 [British Council 关于情态动词的说明](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/modal-verbs)。缩写按 [2010—2026 年题库](../web/papers.js)的原文和括号内全称核对。例如 DNT 指浏览器的 Do Not Track 选项。ECDICT 把 GPS 关联到了 GP，真题中的 GPS 指卫星定位系统，词形表排除这条映射。

## 生成
在项目环境中执行：
python lexicon/build_dict.py
脚本读取 papers/raw/*.docx，生成 web/dict.js 与 log/dict.log。

词根、近义词辨析与真题搭配扩展由 `python lexicon/build_extras.py` 生成 `web/extras.js`、`lexicon/extras_report.md` 与 `log/extras.log`。脚本从 ECDICT 仓库的 `wordroot.txt`、`resemble.txt` 及 `window.FORMS` 构建词条关联；人工搭配释义读取 `lexicon/phrases.json`。短语例句只从 `web/papers.js` 的阅读原文逐字匹配。
