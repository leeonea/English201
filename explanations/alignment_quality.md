# 阅读逐句译文对齐记录

核验对象为 2010—2026 年 68 篇阅读理解原文及 `explanations/passages.json` 中同篇译文。

## 来源配对

依据年份和阅读题首题号匹配原文与译文，再按原段落顺序一一配对。共 425 段，段落数全部相符。英文段落以 `web/papers.js` 为准，中文译文以解析来源转录为准。英文用 ICU `Intl.Segmenter` 切句，中文按句末标点切分。

| 范围 | 数量 |
|---|---:|
| 阅读文章 | 68 |
| 中英段落对应 | 425 / 425 |
| 英文句子 | 1,344 |
| 中文句子 | 1,346 |
| 模型代理分批复核段落 | 425 / 425 |
| 最终逐句译文映射 | 1,344 条 |
| 句数不同、经人工重分的段落 | 8 |

逐句对齐由模型代理分四批复核，覆盖 425 段原文。8 段中英文句数不同的内容按原译文重新切分，使每句对应英文原句。重分过程保留原译文全部文字信息，只调整句边界和标点。脚本核对每段译文的字符内容，除 2010 年阅读理解 Text 1 第 3 段将 “unfocused” 的译文从“不拘一格”改为“缺乏明确重点”外，没有增删文字。该处按英文原义修订。已处理 U.S.、人名首字母、头衔、法律案件名缩写及引号中的句末标点，并将 425 段预处理分句编入 `web/sentences.js`。应用运行时按整段原文查预处理分句，不依赖设备 WebView 版本。各批逐句复核记录保存在 `review1.json` 至 `review4.json`，可用 `node explanations/align_sentences.mjs` 检查并生成应用字典。

## 复现

从 `01_android` 运行 `node explanations/align_sentences.mjs`。产物为 `alignment_batch1.json` 至 `alignment_batch4.json`、`alignment_candidates.json` 和 `web/sentences.js`。人工复核结果写入 `review1.json` 至 `review4.json` 后重新运行，脚本会核对每段译句数，并检查重复英文句的译文冲突。发生冲突的英文句不会进入应用字典。
