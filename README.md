# 研读英语 · 考研英语一（201）

面向英语基础薄弱考生的 Android 离线学习应用。从真题阅读开始，逐句查看翻译和词语解释，把生词连同原句收藏下来，再通过分阶段回忆和复习巩固。应用也提供基础语法、英译汉、作文练习和整卷模考。

**Android · v2.1.3 · 无需注册 · 无需自建服务器 · 无需 AI API 密钥**

[下载 v2.1.3 APK](https://github.com/leeonea/English201/releases/download/v2.1.3/English201.apk) · [GitHub Release](https://github.com/leeonea/English201/releases/tag/v2.1.3) · [源码仓库](https://github.com/leeonea/English201)


## 演示视频

https://github.com/user-attachments/assets/2b202df1-8859-4bba-a2d5-c96b937f0563

## 界面预览

<p align="center">
  <img src="docs/screenshots/home.png" width="31%" alt="首页显示每日各模块学习时间和继续学习入口">
  <img src="docs/screenshots/reading.png" width="31%" alt="逐句精读页面展示原文与句子翻译">
  <img src="docs/screenshots/words.png" width="31%" alt="单词学习页面展示分阶段回忆">
</p>

## 怎么开始

1. 在「真题」中选择年份、题型和篇目。先按试卷原貌读英文，遇到困难时点开句子查看译文和逐词拆分；题干和选项也能查词。
2. 点词语可查看词性、释义、发音和考研大纲标记。选择「加入生词本」后，应用会保存该词及其原句和出处。
3. 进入「单词」学习。刚收藏的生词优先进入当天计划；系统词库可选大纲词汇或真题拓展词汇，并可调整每日新词量和关卡。
4. 在「待复习」中回忆到期词。想重读原文时，从「精读夹」回到收藏句子。

## 功能一览

| 学习场景 | 功能 |
| --- | --- |
| 真题练习 | 选择 2010—2026 年真题、题型和篇目；覆盖完形填空、阅读理解、新题型、英译汉、小作文和大作文。未作答也可查看解析 |
| 真题精读 | 逐句显示译文和逐词拆分，查看词性、释义和发音；收藏生词与原句、记录笔记。支持字号、行距、深色和专注模式 |
| 词汇记忆 | 分开管理大纲词汇、真题拓展词汇和生词本；支持自选关卡、拼写、听写、标记已掌握和撤销上一步 |
| 基础语法 | 20 节课程，从词性、句子成分和基本句型开始，逐步练习长难句 |
| 限时模考 | 180 分钟整卷练习。暂停后保留答题位置、答案、草稿和剩余时间，之后可以继续 |
| 翻译与写作 | 自动保存作答草稿，可一键复制题目和作答，再交给自己选择的外部工具批改 |
| 学习记录 | 按天查看各模块用时、历次作答、错题和单词复习记录 |

## 复习如何安排

新词三关全对后，次日仍会安排一次无提示回忆。近期词义答错的单词会在组末优先巩固：通常在 10 分钟后再练，反复出错时提前到 5 分钟后。只拼错时，应用单独安排拼写练习，并保留词义复习进度。

长期复习由 [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) 根据每个词的作答记录动态排期。进入「单词 → 今日学习 → 复习安排」可查看下次复习时间，并调整每日新词量和复习强度。

## 数据与隐私

- 学习记录保存在当前设备，不会自动上传。日常查词、真题练习、复习和英语朗读可离线使用。
- 换机前，在「我的 → 备份学习数据」导出 JSON，再在新设备恢复。备份包含答题记录、作文草稿、生词、复习进度、设置和已导入真题。
- 应用自动保留最近 5 份本机备份，并在重置进度前另存快照。卸载应用或清除应用数据会清除设备上的学习数据。
- 后续年份可通过 JSON 题包导入；新增题目会保留本机已有的学习记录。

## 内容范围与版本

当前个人学习版收录 **2010—2026 年的 17 套英语一试卷，共 884 道题**。大纲词表来自 NETEMVocabulary 2024 版，原始 5,530 行，规范化后 5,528 个条目，其中 5,522 个单词和 6 个短语。离线词典包含 39,454 条。词表版本与真题年份分别维护。

答案检查覆盖 765 道客观题，重点比较答案对应的选项或段落内容。

## 项目架构

研读英语是 Android 原生容器与本地 WebView 的混合应用：题库、词典、句译和句法提示在构建前整理，运行时页面、学习状态与朗读在设备端执行。[web/index.html](web/index.html) 定义脚本顺序；[qa/bundle.mjs](qa/bundle.mjs) 使用 esbuild 生成学习模块包；[build.sh](build.sh) 编译 Java 并把 Web 页面和离线语音资源装入 APK。

```mermaid
flowchart TB
  subgraph build["构建期"]
    src["预处理后的题库与词典"] --> apk["build.sh · APK 打包"]
    js["业务脚本"] --> bundle["esbuild · study.bundle.js"] --> apk
  end
  subgraph main["Android 主进程"]
    apk --> web["WebView 页面与题库"]
    web <--> state["localStorage state"]
    web <--> db["IndexedDB years / copies"]
    web <--> bridge["MainActivity Android.*"]
  end
  subgraph voice["独立 :voice 进程"]
    service["VoiceService"] --> tts["sherpa-onnx / Piper"]
    tts --> audio["AudioTrack 输出"]
  end
  bridge -->|"Messenger 朗读请求"| service
  service -->|"Messenger 完成 ID"| bridge
  bridge -->|"window.onSpeechEnd"| web
```

### 运行时协作

**查词与复习。** [web/words.js](web/words.js) 在查词弹层保留原句和出处；收藏写入 `state.book`。评分保存到 `state.reviews`：FSRS 按轻、标准、强度的目标保留率 0.86、0.90、0.94 计算长期间隔；错词约 10 分钟后巩固，多次出错时缩短到 5 分钟，拼写另行排期。单步撤销只保留在当前页面内存中。

**朗读请求。** [web/preferences.js](web/preferences.js) 调用 `Android.speakWithId`；[MainActivity.java](android/src/main/java/cn/enstudy/english201/MainActivity.java) 通过 [VoiceClient.java](android/src/main/java/cn/enstudy/english201/VoiceClient.java) 经 Messenger 向 [VoiceService.java](android/src/main/java/cn/enstudy/english201/VoiceService.java) 发送请求。[VoiceService.java](android/src/main/java/cn/enstudy/english201/VoiceService.java) 回传请求 ID 和结果，页面由 `window.onSpeechEnd` 接收。语音引擎由 [OfflineEnglishVoice.java](android/src/main/java/cn/enstudy/english201/OfflineEnglishVoice.java) 从 APK 内资源加载 Piper 模型。

**访问边界。** [AndroidManifest.xml](android/AndroidManifest.xml) 未声明网络权限；[MainActivity.java](android/src/main/java/cn/enstudy/english201/MainActivity.java) 禁止 WebView 网络、文件和内容访问，只从 APK 的 `appassets` 路径提供页面。Android 桥接供本地页面调用，提供用户主动的文件导入、导出、剪贴板、朗读和系统界面接口。

### 状态与恢复

| 存储 | 职责与时机 |
| --- | --- |
| APK 资源 | `web/` 页面、静态题库、词典、句译与语法数据；`voice/` 模型。构建时打包，语音引擎首次初始化时复制模型到应用私有目录。 |
| `localStorage` 的 `state` | 当前学习状态；`save()` 写入，JSON 超过 180 万字符时压缩，启动时读取并校验。见 [web/app.js](web/app.js)。 |
| `yanjiu-english` / `years` | 用户导入的年度题包；启动时加载，导入时校验并只新增尚不存在的年份。 |
| `english201-progress` / `copies` | 自动快照、重置或恢复前快照；自动快照最多 5 份，状态写入后排程，页面隐藏或离开时尝试补写。见 [web/autosave.js](web/autosave.js)、[web/progress.js](web/progress.js)。 |

JSON 备份包含 `state` 和已导入题包，应用层导入、导出上限为 20 MB。恢复前先校验并保存当前快照，再分别更新题库数据库与 `localStorage`；失败时尝试回滚，两处不共享单一事务。状态损坏时页面暂停写入并提供恢复入口；WebView 渲染进程退出时由 Android 重建页面，15 秒内再次退出则显示手动重开按钮。

### 仓库导航

| 路径 | 职责 |
| --- | --- |
| [android/](android/) | Android Manifest、Java 源码、WebView 容器和系统接口 |
| [web/](web/) | 页面、业务逻辑、样式、离线运行数据和第三方前端组件 |
| [voice/](voice/) | 离线语音依赖、语音说明和第三方许可 |
| [papers/](papers/) | 真题原始文件、结构化题包、来源记录和题面核验工具 |
| [explanations/](explanations/) | 解析与译文资料、结构化内容及提取和对齐工具 |
| [check_answers/](check_answers/) | 答案来源、交叉核对数据和检查脚本 |
| [lexicon/](lexicon/) | NETEMVocabulary、ECDICT、来源许可和词库构建工具 |
| [syntax/](syntax/) | 生成句法提示的工具 |
| [qa/](qa/) | 自动化测试、内容核验和网页打包工具 |
| [docs/](docs/) | 项目演示视频和界面截图 |
| [build.sh](build.sh) | Android APK 构建入口 |
| [CONTRACT.md](CONTRACT.md) | Web 模块、Android JavaScript 接口和本地存储约定 |

## 资料来源与核验

### 真题、解析与译文

| 来源 | 在项目中的用途 |
| --- | --- |
| [懒笔记 · 考研英语一](https://english-exam.lazynote.cn/kaoyan/english-one/) | 真题题面和作文图表；答案、解析及译文来源记录见 [papers/SOURCES.md](papers/SOURCES.md) |
| [Anki Pipeline · 历年真题](https://chnragdoll.github.io/anki-pipeline/english/) | 使用另一套试卷与答案资料独立核对客观题答案指向 |
| [得意英语](https://english.deyideyi.com/downloads/) 与 [structured-kaoyan-english](https://github.com/LIziak112/structured-kaoyan-english/tree/ce0e9ac7c48e74738ffaeb04ff7033e69ea314c9) | 抽查题型、资料格式和结构化题目示例 |

核对时先按年份和题号匹配，再比较答案对应的选项或段落内容，避免选项顺序变化造成误判。

### 词汇、语法与复习

- [NETEMVocabulary 2024 词表](https://github.com/exam-data/NETEMVocabulary/tree/1ba76d1410375fc1d86b9cec29145ab865212c5c) 提供考研大纲词条、简短释义、英式音标和词频信息；项目保留 CC BY-NC-SA 4.0 许可说明。
- [ECDICT](https://github.com/skywind3000/ECDICT/tree/39cfb9672c0906b63569e0453c2e6abfb9ab182a) 用于离线词典，包含释义、音标、词形变化和近义词。上游仓库标注 MIT，汇编释义的逐条来源记录不完整。
- Cambridge Grammar 的[限定与非限定从句](https://dictionary.cambridge.org/uk/grammar/british-grammar/clauses-finite-and)和[不定式](https://dictionary.cambridge.org/grammar/british-grammar/infinitives)用于校订语法课程。
- [spaCy 英语模型 3.8.0](https://github.com/explosion/spacy-models/releases/tag/en_core_web_sm-3.8.0)用于预生成句法提示；复杂长句可能出现自动拆分错误。
- [ts-fsrs 5.4.1](https://github.com/open-spaced-repetition/ts-fsrs/tree/v5.4.1)用于计算长期复习间隔。组内错词巩固和次日复核由应用自身逻辑安排。

### 交互参考与第三方组件

| 项目或产品 | 参考内容 |
| --- | --- |
| [exam-app](https://github.com/tafirnat/exam-app/tree/c64eb544d78a88df9bd59c1e96fbe8539cba5851) 与 [TestBox](https://github.com/ItsAkhb/TestBox/tree/7a26c2aaed3dbd4ede2afc9b275143e846ebafb2) | 题型规则、朗读文本处理、练习与模考记录分离 |
| [不背单词](https://www.bbdc.cn/) 与 [AnkiDroid](https://github.com/ankidroid/Anki-Android) | 例句记词、分阶段回忆和按记忆表现安排复习 |
| [Qwerty Learner](https://github.com/RealKai42/qwerty-learner) 与 [Anki 拼写反馈说明](https://docs.ankiweb.net/templates/fields.html) | 听写、拼写练习和输入反馈 |
| [Readwise Reader](https://docs.readwise.io/reader/docs/faqs) | 原句收藏、标注、笔记和返回原文位置 |
| [Karpicke 与 Roediger](https://pubmed.ncbi.nlm.nih.gov/18276894/)、[Rawson 与 Dunlosky](https://pubmed.ncbi.nlm.nih.gov/21707204/) | 主动回忆与分次重学研究 |

应用实际集成 [sherpa-onnx 1.12.23](https://github.com/k2-fsa/sherpa-onnx/releases/tag/v1.12.23)、[Piper LJSpeech medium](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/medium)、Kotlin 标准库 1.7.20 和 [fflate 0.8.4](https://github.com/101arrowz/fflate)。第三方许可见 [voice/THIRD_PARTY_NOTICES.md](voice/THIRD_PARTY_NOTICES.md)、[voice/licenses/](voice/licenses/) 和 [web/licenses.txt](web/licenses.txt)。

### 资料授权

题面、作文图表和相关网站原创解析内容的再分发授权情况记录在 [papers/SOURCES.md](papers/SOURCES.md)；目前没有这些材料的再分发授权记录。词表、词典、语音模型和软件组件按各自许可证说明，仓库没有统一项目许可证。

## 本地构建

准备 Linux、JDK 11、Node.js 22、Android SDK 35 和 Build Tools 35.0.0，在仓库根目录运行：

```bash
npm --prefix qa ci
bash build.sh
```

默认 APK 输出到 `result/English201.apk`。首次构建会在本机配置目录创建签名密钥；自行构建的 APK 使用本机密钥，不能直接覆盖安装使用另一密钥签名的发布版。`qa/` 包含交互测试、内容检查和旧版数据迁移检查，`qa/release.sh` 提供本地发布检查入口。
