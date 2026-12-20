# 研读英语

面向考研英语一学习的 Android 离线学习应用，包含真题练习、精读翻译、词汇背诵、基础语法、学习记录和内置英文朗读。

## 仓库内容

| 目录或文件 | 内容 |
| --- | --- |
| `android/` | Android 原生外壳、WebView、离线语音服务和图标资源 |
| `web/` | 页面代码、样式、图片、第三方前端库，以及题目、解析、词汇和句法等运行时数据 |
| `papers/` | 2010—2026 年原始题目文件、结构化题包、来源记录和题面核验脚本 |
| `explanations/` | 解析与译文相关材料、PDF/TXT、结构化内容、提取和对齐脚本 |
| `check_answers/` | 参考答案来源、交叉核验数据、争议记录和检查脚本 |
| `lexicon/` | 词库来源文件、许可说明、词性标记和词库构建脚本 |
| `syntax/` | 根据题库生成句法数据的脚本 |
| `voice/` | 离线语音模型、运行库、许可证和语音说明 |
| `qa/` | 自动化测试、内容核验及网页脚本打包工具 |
| `build.sh` | Android 安装包构建脚本 |
| `CONTRACT.md` | 网页模块、Android 接口和本地学习数据约定 |

项目根目录 `.gitignore` 排除 `result/`、APK/AAB、日志、Node.js 安装目录、密钥文件和本地配置。`qa/.gitignore` 也排除该目录下的 `node_modules/` 和日志。因此仓库不包含已构建的安装包或本地签名密钥。语音模型及第三方运行库位于 `voice/vendor/`，按当前目录规则随项目公开。

## 构建

构建环境需要 Linux、Node.js、npm、Java 和 Android SDK。脚本使用 Android 35 平台与 Build Tools 35.0.0。缺少 SDK 或固定版本的语音依赖时，脚本会下载并核验所需文件。

```bash
npm --prefix qa ci
bash build.sh
```

默认 APK 输出位置为 `result/English201.apk`，该目录被 Git 忽略。首次构建会在用户配置目录创建发布签名密钥，密钥不会写入本仓库。

## 资料来源和许可提示

真题来源、题库使用范围及再分发情况见 [`papers/SOURCES.md`](papers/SOURCES.md)。该记录说明项目尚未取得真题题面、作文图表和懒笔记原创内容的再分发授权。当前公开仓库包含相关原始材料，也包含已编入 `web/` 的题目与解析运行时数据。仓库公开可见不构成这些资料的再分发授权。

词汇资料来源和许可记录见 [`lexicon/SOURCES.md`](lexicon/SOURCES.md) 与 [`web/licenses.txt`](web/licenses.txt)。NETEMVocabulary 标注 CC BY-NC-SA 4.0。ECDICT 仓库标注 MIT，汇编内容的逐条来源权利没有完整记录。其他第三方组件的来源和许可证见 [`voice/THIRD_PARTY_NOTICES.md`](voice/THIRD_PARTY_NOTICES.md)、`voice/licenses/` 和 `web/vendor/`。

本仓库没有统一的项目许可证。第三方组件的许可证只适用于对应组件，不能据此推定题库、解析、词典或项目其他内容的再分发权限。
