# 第三方语音组件说明

| 组件 | 版本或文件 | 许可 | 来源 |
|---|---|---|---|
| sherpa-onnx | 1.12.23 Android AAR | Apache-2.0 | https://github.com/k2-fsa/sherpa-onnx |
| Kotlin 标准库 | 1.7.20 | Apache-2.0 | https://github.com/JetBrains/kotlin |
| Piper Voices | en_US-ljspeech-medium | MIT | https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/medium |
| LJ Speech | LJSpeech corpus | Public Domain | https://keithito.com/LJ-Speech-Dataset/ |
| eSpeak NG data | 模型包中的 espeak-ng-data | GPL-3.0 | https://github.com/espeak-ng/espeak-ng |

全部许可文本见 `licenses/`，并会随安装包放入 `assets/voice/licenses/`。Piper Voices Hugging Face 仓库标注 MIT，LJ Speech 数据集主页标注录音、文本及标注为公有领域。模型包按上游发布的 LJSpeech medium VITS 模型使用。

GPL-3.0 组件对应源代码由 eSpeak NG 上游提供，数据目录用于该项目生成英文音素。
