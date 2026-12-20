# 考研词条词义与音标核查记录

2026-12-18，主代理词库复核。原始资料为 NETEMVocabulary 2024 考研英语（一）词频排序表，记录释义经人工初步校对，英式音标来源说明见 [NETEM 数据来源说明](netem/docs/sources.md)。

## 全表自动核查

| 检查内容 | 核查结果 |
|---|---:|
| 原表记录 | 5,530 |
| 规范化后唯一词条 | 5,528 |
| 独立单词和短语 | 5,522 个单词，6 个短语 |
| 缺失原始释义/音标 | 0 / 0 |
| 音标斜线格式异常 | 0 |
| 明显非英语音标读法候选 | 1 项：`it` /aɪ ti/ |

每条原始记录均检查了词条、释义、音标存在性及以 `/.../` 表示的字段结构，并核对规范化重复。所有 5,530 条均有释义和音标，结构性格式异常为 0。重复的小写拼写为 may 与 march，分别对应大写月份释义，已在应用条目中合并保留。六条互为别名的冲突（cheque/check、storey/story、dove/dive）不建立词形映射，避免将独立考纲词折叠到另一词条。`window.NETEM` 保留 5,528 个规范化唯一项，包含 5,522 个单词和 6 个短语；考研标记与该列表严格一致。

## 高频词复核与修正

核对了词频排序前 250 条的显示释义，并与本地 ECDICT 词条和 NETEM 真题用例比对。基础功能词优先补足初学者需要的语法功能和常见义项。下表列出生成脚本中的全部人工释义覆盖项，每个词链接到 Cambridge Dictionary 对应词头，便于继续复核。重要的直接核验包括 [it](https://dictionary.cambridge.org/dictionary/english/it)、[the](https://dictionary.cambridge.org/dictionary/english/the)、[to](https://dictionary.cambridge.org/dictionary/english/to)、[of](https://dictionary.cambridge.org/dictionary/english/of)、[in](https://dictionary.cambridge.org/dictionary/english/in)、[with](https://dictionary.cambridge.org/dictionary/english/with)、[by](https://dictionary.cambridge.org/dictionary/english/by)、[people](https://dictionary.cambridge.org/dictionary/english/people)、[there](https://dictionary.cambridge.org/dictionary/english/there)、[lead](https://dictionary.cambridge.org/dictionary/english/lead)。

| 词条 | 应用显示释义 | 复核词典 |
|---|---|---|
| the | 定冠词，表示特指；这（个）、那（个）；这些、那些 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/the) |
| a | 一个；某一；（用于名词前表示一类） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/a) |
| be | 是；成为；处于（某种状态）；存在 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/be) |
| to | 到、向、往；给；不定式标记（to do） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/to) |
| of | ……的；属于……的；含有、由……组成；关于 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/of) |
| and | 和、与；并且；然后 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/and) |
| in | 在……内；在……期间；处于某种状态；从事、参加 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/in) |
| have | 有、拥有；进行、经历；使、让；（助动词）已经 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/have) |
| that | 那个；那件事；（引导从句）……的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/that) |
| it | 它；（作形式主语或宾语）；（指时间、天气、距离等） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/it) |
| for | 为了；给；代替；持续；因为 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/for) |
| on | 在……上；关于；继续；处于开启或运转状态 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/on) |
| they | 他们；她们；它们；（单数用法）某人 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/they) |
| you | 你；你们；（泛指）任何人 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/you) |
| with | 和……一起；带有；用、以；由于 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/with) |
| as | 作为；像、如同；当……时；因为；随着 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/as) |
| their | 他们的；她们的；它们的；（单数用法）某人的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/their) |
| by | 由、被；通过；在……旁边；不迟于 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/by) |
| from | 从；来自；由于；根据 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/from) |
| at | 在（地点、时间）；以（速度、价格）；处于（状态） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/at) |
| will | 将、会；愿意；意愿；遗嘱 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/will) |
| do | 做；进行；完成；（助动词）构成疑问、否定或强调 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/do) |
| this | 这个；这件事、这种情况；这（指刚提到的事） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/this) |
| or | 或、或者；否则 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/or) |
| can | 能够；可以；罐头（名词） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/can) |
| one | 一；一个；某人、某物；（代词）一个 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/one) |
| but | 但是、可是；除……之外；仅仅 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/but) |
| people | 人；人们；人民；民族 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/people) |
| what | 什么；什么事、什么东西；……的事物（what 从句） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/what) |
| there | 那里；在那边；（there be）有、存在 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/there) |
| well | 好；健康；井；涌出；嗯（语气词） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/well) |
| about | 关于；大约；在周围；四处 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/about) |
| make | 做、制造；使……成为；导致；安排 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/make) |
| which | 哪一个、哪些；（引导定语从句）……的那个、那些 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/which) |
| when | 什么时候；当……时；那时 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/when) |
| should | 应该；理应；（表示推测）可能、会 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/should) |
| your | 你的；你们的；（泛指）自己的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/your) |
| use | 使用；用途；用法；习惯 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/use) |
| all | 全部；所有；每一个；完全（地） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/all) |
| each | 每个；各自；每一个 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/each) |
| some | 一些；若干；某个；大约 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/some) |
| other | 其他的；另一个；其余的人或物 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/other) |
| if | 如果；是否；即使 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/if) |
| word | 词、单词；话语；诺言 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/word) |
| may | 可以；可能；愿（表示祝愿）；五月（May） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/may) |
| take | 拿、取；带去；接受；花费（时间）；乘坐 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/take) |
| most | 大多数（的）；最多；非常 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/most) |
| up | 向上；在上方；起床；完成；增强 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/up) |
| her | 她；她的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/her) |
| would | 将会、会；愿意；过去常常；（假设）会 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/would) |
| like | 喜欢；像、如同；例如；相似的人或物 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/like) |
| through | 通过；穿过；从头到尾；凭借 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/through) |
| man | 男人；成年男子；人类（泛指，旧用法） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/man) |
| work | 工作；作品；起作用；运转 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/work) |
| good | 好的；善；好处；有益之处 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/good) |
| over | 在……上方；越过；超过；结束；遍及 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/over) |
| live | 居住；生活；活的；现场直播的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/live) |
| long | 长的；长时间的；渴望（动词） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/long) |
| line | 线；路线；队列；排队；台词 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/line) |
| even | 甚至；即使；平坦的；偶数的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/even) |
| mean | 意思是；意味着；打算；刻薄的；平均的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/mean) |
| letter | 信；字母；字面、字面意义 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/letter) |
| state | 州；国家；状态；陈述、说明 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/state) |
| book | 书；预订；记账 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/book) |
| second | 第二；秒；支持（某项提议）；次要的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/second) |
| right | 正确的；右边的；权利；恰当的 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/right) |
| call | 称呼；打电话；叫、喊；召集；呼吁 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/call) |
| cause | 原因；事业；导致；造成 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/cause) |
| few | 少数；很少的；几个（a few 表示一些） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/few) |
| while | 当……时；而、然而；尽管；一会儿 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/while) |
| point | 点；要点；观点；指出；指向 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/point) |
| last | 最后的；上一个；最近的；持续 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/last) |
| place | 地方；放置；名次 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/place) |
| still | 仍然；静止的；然而 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/still) |
| change | 改变；变化；零钱；更换 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/change) |
| lead | 带领、引导；导致；领先；铅（名词） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/lead) |
| off | 离开；关闭；停止；不在原处 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/off) |
| spend | 花费（金钱或时间）；度过 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/spend) |
| back | 背部；后面；回去；支持 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/back) |
| early | 早期；早的；提早（地） | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/early) |
| little | 小的；少的；很少；一点 | [Cambridge Dictionary](https://dictionary.cambridge.org/dictionary/english/little) |

## 音标修正

Cambridge Dictionary 将 it 的英式发音标为 `/ɪt/`，原始数据写成 `/aɪ ti/`，即字母 I、T 的名称读法，已替换为单词 it 的读音。the 的词典条目显示强读 `/ðiː/` 和弱读 `/ðə/`，已据此统一显示。参见 [Cambridge it](https://dictionary.cambridge.org/dictionary/english/it) 与 [Cambridge the 发音页](https://dictionary.cambridge.org/pronunciation/english/the)。

## 词性数据

2.1.2 在 `window.DICT[word][4]` 增加词性或用法标记。词典中有 37,596 / 39,454 条带标记。内置考研大纲 5,528 / 5,528 条和真题拓展 2,667 / 2,667 条均有标记。[核对脚本](verify_dict.py)检查结构、标签、高频功能词和六个短语，[页面测试](../qa/vocabulary212.mjs)按实际界面调用的词书与词频统计重复核对。两本词书之外的词条若缺少可靠依据则留空。

[核对表](paper_usage.tsv)记录 350 个词条，含 195 条补充或更正的非大纲释义。重点检查了 GDP、GPS、DNT、TSA、GPA 和真题人名等语境。按当前释义确定 `the` 为冠词、`of` 为介词、`to` 有介词和不定式标记两种常见用法。缩约式直接列出展开形式，如 `wasn’t` 对应 `was not`。分词时保留重音字母，`cafés` 对应大纲原形 `cafe`。这些标记表示词典常见用法，未对每次出现的语法角色单独标注。

核心功能词复核参考 [Cambridge be](https://dictionary.cambridge.org/dictionary/english/be)、[Cambridge auxiliary verbs](https://dictionary.cambridge.org/grammar/british-grammar/auxiliary-verbs)、[Cambridge the](https://dictionary.cambridge.org/dictionary/english/the)、[Cambridge a](https://dictionary.cambridge.org/dictionary/english/a) 和 [Cambridge to](https://dictionary.cambridge.org/dictionary/english/to)。短语来源和复核链接见 [词库来源](SOURCES.md)。

## 复现与限制

运行 `python lexicon/build_dict.py` 重新生成词典，再运行 `python lexicon/verify_dict.py` 执行断言。自检确认：原始 5,530 行归一化为 5,528 个唯一词条，5,528 项均在 `window.DICT` 中并带精确考纲标记，考纲词形映射不会覆盖词条本身。

本次没有逐一查验 5,528 个词条的每个义项、例句及所有变体读音。除已登记的 `it`、`the` 外，其他音标沿用 NETEM 提供的英式音标来源；释义范围为高频筛查和明确问题修订。剩余词条应结合具体真题语境学习。

## 1.1 发布复核

词形映射仅排除独立大纲词，其他词形可保留词典记录并关联原形。按 ECDICT 的 0 字段从变形指到原形，过滤方向错误及环路。补核 am、are、does，补充 saw、being、found、better 的常见兼类或变形义。自动测试覆盖 went → go、accepted → accept、children → child 等实际发音入口及词典映射，词形关系和英语音标仍会受多义词和词典来源影响。
