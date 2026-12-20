所有页面使用经典脚本，模块用 IIFE 并挂 window，禁止外网。网页资源加载顺序见 web/index.html，业务模块顺序见 qa/bundle.mjs，app 在 DOMContentLoaded 后启动。每个模块自行绑定事件并避免重复。适配 Android 8+ 新版 WebView。
shell 提供全局 window：
- view(html) 替换 main#main 内容、滚至顶部；go(tab,arg) tab 为 home/exam/words/grammar/me，调用 renderExam(arg)、renderWords(arg)、renderGrammar(arg)。页面内部跳转也用 go(tab,arg)，shell 维护历史栈和安卓系统返回 backApp()，底栏切换清空历史。arg 为 JSON 可序列化对象。无参数为列表。
- esc(s) HTML 转义，toast(s)，copyText(s)，state 普通对象，save() 持久化 state 至 localStorage。state.answers['2026-21']='A'或草稿字符串，state.wrong['2026-21']=true，state.lastExam={year:2026,section:0}，state.attempts 按题号保存作答版本，state.book 按 manualSaved 和 autoAdded 区分个人收藏与系统学习词，state.reviews 记忆对象，state.lessons 已学课ID对象。shell 初始化以上对象（lastExam 默认 null）。每完成一题/一词/一节调用 tick('exam'|'words'|'grammar') 由 shell 记录当日任务。本机快照存入独立的 english201-progress 数据库，恢复前必须完成备份事务。各模块可自增字段，保证导入备份后仍正常。
- 用 go('exam',{year:2026,section:0}) 进入具体文章，go('exam',{mistakes:true}) 错题本，go('exam',{readingShelf:true}) 精读夹，go('words',{book:true}) 生词本，go('words',{review:true}) 背诵，go('grammar',{next:true}) 下一课。
- words 提供 wordHTML(text,source) 返回已转义、可点击英文词的HTML，source为 '2026 · 阅读理解 · Text 1' 这种纯文本，保留换行，内部用 document 事件委托，查词时自动提取上下句。closeWord() 关闭弹层返回是否已处理，shell 的 backApp 优先调用。Android.speak(text)。考试模块和语法模块直接用 wordHTML。
- CSS shell 提供 --ink:#183b32;--green:#17634f;--muted:#687973;--accent:#c35632;--bg:#f7f7f1;--line:#dce4dc; .card 白底16px圆角16px内边距 .btn 主按钮 .muted 次要文本。#main 自带左右18px内边距和底部导航避让，各模块自行提供标题，样式避免全局冲突。
- shell 对接 Android.save(name,text)、Android.pick()、window.onImport(text)、Android.copy(text)，导入年度数据 {year,sections,notes?}，notes为NOTES同构。数据结构见项目 README。任何用户输入均须转义。大图用本地img/或受限图片data URL。


## 2.1.3 的状态和接口

- `examSession` 在旧版的年份、起始时间、答案和提交状态之外保存 `section`、`left`、`y`、`pausedAt` 和 `pausedMs`。时间以毫秒计。旧数据缺省按第一部分、无暂停处理。暂停期间停止学习时长统计，试卷和练习的断点独立保存。
- Android 11 起通过 WindowInsets 读取输入法状态，旧系统使用窗口可见区域估计。页面以 `body.keyboard-visible` 控制底栏。回归用例见 [mock213](qa/mock213.mjs) 和 [keyboard213](qa/keyboard213.mjs)。

## 既有状态和接口

- `DICT[word]` 的前四项仍为释义、音标、大纲标记和词频。第五项为以空格分隔的词性或用法标记。未提供第五项的旧记录仍可显示。修改词典、[词性核对表](lexicon/paper_usage.tsv)后，先执行 `python lexicon/build_dict.py`。原文分词与词表统计共用 `wordTokens`，查词时保留原文写法。
- `master-skip` 与词条中的手动掌握共用 `reviews[key].mastered`。在练习中先捕获撤销状态，再跳过此词。循环关卡的 `masteredCount` 和 `skippedSteps` 缺省为零。跳过不提交虚拟评分，恢复后仍按原卡片排期。
- 只对独立短词处理模型输入和弱音量，已缓存的波形不重复放大。流式写入不足起播阈值时仅补首段末尾，播放完成以实写帧数为准。独立语音服务和页面接口保持兼容。

- `web/pairs.js` 为内置 17 年新题型和英译汉的句译数据源。`PAPER_ZH[年份-篇目索引][英文原句]` 供正文和新题型候选段落使用。更新原文、切分规则或译文时同步运行 `qa/reader21.mjs` 与 `qa/coverage.mjs`。保留旧分句的笔记编号，整篇译文只由整篇入口使用。排序题由 `explanations/passages.py` 按原文逐段匹配句译，更新时同步执行 `explanations/merge.py`。英译汉的原始画线标记保留在句译键中，展示时转为题号与下划线，`paperText` 在朗读、复制和例句展示时去掉标记和题号。
- 今日列表和生词本共用 `entriesForFilter` 和 `filteredEntries`。仅有记忆卡且已到期的词进入日常复习。续学时遇到已移除或掌握的单词，按原顺序恢复剩余队列。系统学习词参与到期统计，手动收藏使用 `manualSaved` 和 `autoAdded` 区分。自选循环组使用 `wordsRoundsBySource.all`，与词书新词组及到期组分开。单项自选练习的剩余词保存在 `resumeStudy.words`。
- `returnFromBackups` 按管理按钮的屏幕位置恢复视图。恢复进度引发页面重载时，通过 `sessionStorage.backupAnchor` 一次性传递位置。该值不进入备份。日历浏览的年月和选择日期不写入学习记录。

- `study.js` 通过 `rememberStudy(tab,fields)` 保存最近一个学习位置，`finishStudy(tab,source)` 结束对应练习。真题和语法位置按滚动高度保存，循环关卡从 `wordsRoundsBySource` 恢复。
- `readingNotes` 保存原句、年份、篇目、收藏、标记和笔记。`mistakeRedoHistory` 单独保存每题最近 20 条订正，沿用原题号键。原卷数据决定题型统计。
- `reviews` 保留 FSRS 卡片并增加 `mastered` 和最近 20 条 `history`。单步撤销只在内存中保留。复习强度由 `reviewIntensity` 在评分时读取。
- `writeState` 成功后调用 `autoBackup.schedule(state)`。自动记录用 `kind=auto` 标识，按写入顺序轮换并验证校验值。以自增主键顺序读取恢复点，自动备份在同一事务内比较最近的内容并去重。异常原件用 `kind=damaged` 标识，仅可导出或删除。备份数据库与年度题库独立。文件导入会验证学习状态与题包结构。
- `say` 单次朗读，`sayAuto` 按设置重复，`stopVoice` 取消。Android 侧继续使用独立语音服务。`studyEnvironment` 负责学习状态常亮，`answerHaptic` 按偏好触发触感。
