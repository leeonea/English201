# 英语一真题答案与选项原文核对

独立来源为 check_answers/english1_papers.pdf 与同系列答案册派生的 answers.json；应用数据为 web/papers.js。脚本逐年分段读取原始试卷 PDF 的可检索文本，将 1—40 题独立答案标签对应到独立版选项文字，再与应用答案标签对应的选项文字逐字归一化比较。41—45 题按答案字母比较填入段落原文。逐题记录、选项全集和所选内容见 crosscheck.csv；解析页块覆盖情况见 crosscheck_coverage.json。

## 分类

- CONTENT_MATCH：答案字母相同，且所选选项或段落内容一致。
- OPTION_ORDER_EQUIVALENT：答案字母不同，但独立答案对应的选项原文与应用答案对应的内容完全一致，属于选项顺序变化。
- TEXT_VARIANT_EQUIVALENT：所选内容有英美拼写、重音、标点或编辑异文，逐题解释见 review_note。
- ANSWER_DISPUTE：不同答案来源选择不同内容，须明确保留争议状态。
- ANSWER_CONTENT_CONFLICT：原文完整但所选内容不一致，且没有已核实的版本解释。

## 结果

共比较 765 题，答案册 PDF 重提取结果与 answers.json 完全一致。分类计数：`{"ANSWER_DISPUTE": 1, "CONTENT_MATCH": 612, "OPTION_ORDER_EQUIVALENT": 140, "TEXT_VARIANT_EQUIVALENT": 12}`。

2013 和 2021 新题型存在选项顺序变化，逐题以所选段落原文配对，字段 independent_label_to_app_label 保存对应关系。141 个答案字母差异均以所选选项内容重核，不能按字母直接判错。

2023 年第 33 题在题面选项顺序相同的情况下答案册与应用解析答案相异。Anki 答案册和 [BrushUP 解析](https://bu.cnies.org/posts/graduate-entrance/english/real/en1/2023-en1/)选 B；[启航参考答案 PDF](https://www.scqihangky.com/zb_users/upload/2022/12/202212261672021764860928.pdf#page=11)与应用内懒笔记解析选 A。保留争议状态，不对该题自动扣分。

12 个跨版选项文字差异逐条记载在 crosscheck.csv 的 review_note 中，区分英美拼写、标点/重音、轻微编辑差异、来源文字错漏。所有 765 题均有来源选项与应用选择对应，自动抽取覆盖 2010—2026 各年每题 1—40 共 160 个选项，及每年新题型全部共享选项。

本核对覆盖题目答案、选项及答案指向。文章理解、解析推理和中译文质量需另做内容审校。
