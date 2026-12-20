# 离线英语语音

全部朗读使用 sherpa-onnx 1.12.23 和 Piper en_US-ljspeech-medium。进入单词模块或首次播放时加载模型。语速可调为 0.5 至 1.5 倍。系统朗读入口及自动回退已移除，旧版引擎偏好不再生效。

VoiceClient 绑定未导出的独立进程服务 VoiceService。每次合成最多 240 个 UTF-16 代码单元，优先在标点或空白处分段，沿用同一音轨播放。取消后停止写入并跳过后续段。服务中断后会提示重新打开应用。

## 依赖及来源

- sherpa-onnx Android AAR 1.12.23，Apache License 2.0，四种 ABI。
- Kotlin 标准库 1.7.20，Apache License 2.0。
- Piper Voices `en_US-ljspeech-medium`，上游模型仓库标注 MIT。
- LJ Speech 录音及文本为公有领域。LJ Speech 主页说明材料可自由使用。
- eSpeak NG 数据采用 GPL-3.0。随模型包提供的 `espeak-ng-data` 供离线英语音素处理。

协议文本见 `licenses/`，构建时一并放入 APK 的 `assets/voice/`。GPL 组件的源码地址列在第三方说明中。模型包、AAR 与 Kotlin JAR 的 SHA-256 固定在 `build.sh`，缺少文件时构建脚本从上游取得并校验。

## 宿主接口

- `speak(text)` 普通朗读。
- `speakWithId(text, id)` 朗读结束或失败时调用 `window.onSpeechEnd(id, success)`。
- `stopSpeech()` 停止当前发音。
- `setRate(rate)` 设置 0.5 至 1.5 倍语速。
- `warmVoice()` 提前加载内置模型，不生成音频。
- `getVoiceInfo()` 返回 JSON 字符串，报告内置引擎状态、速率及错误。
- `isDarkMode()` 和 `setDarkMode(boolean)` 读取系统夜间模式及更新系统栏颜色。

ONNX 模型约 63.5 MB，完整模型包约 65 MB，解包后约 79 MB。APK 同时包含模型和四 ABI 原生库，首次进入单词模块或请求朗读时会把模型复制到应用私有目录。Linux 模型合成已验证，Android 真机听感、耗时、内存占用仍需验收，记录见 `verification.md`。
