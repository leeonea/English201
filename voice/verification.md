# 离线语音验证记录

2026-12-20。正式包的设备测试进度见[验收报告](../../specs/review.md)。本记录区分 Linux 模型推理结果与尚未完成的设备验收。

| 项目 | 结果 | 依据 |
|---|---|---|
| Android 编译与 DEX | 通过 | `build.sh` 编译 `OfflineEnglishVoice`、MainActivity、sherpa-onnx 和 Kotlin 标准库 |
| 包版本和签名 | 通过 | 见[正式包构建日志](../log/build.log) |
| APK 对齐 | 通过 | zipalign 4 字节对齐通过 |
| ABI | 通过 | arm64-v8a、armeabi-v7a、x86、x86_64 各有 sherpa-onnx 与 ONNX Runtime 库 |
| 许可文件 | 通过 | sherpa、Kotlin、Piper、eSpeak NG 文本随 APK 写入 assets/voice/licenses |
| 离线模型推理 | 通过 | Linux sherpa-onnx 1.12.40、LJSpeech medium，22,050 Hz，生成 3.66 秒音频，双线程耗时约 0.60 秒 |
| 短词起播 | JVM 单元与模拟播放测试 | 流式 AudioTrack 的首段写入低于实际起播阈值时，仅在该首段后补零至阈值。阈值已满足时 PCM 原样转换。Android 12 及以上读取实际启动阈值，旧版本用缓冲帧数回退。长于阈值的原文不补帧 |
| 语速、停止和尾音等待 | 静态核对 | 0.5–1.5 倍速传给内置引擎。停止时取消后续分段并暂停 AudioTrack，并等播放头消费完已写帧，设置超时 |
| 系统语音依赖 | 通过 | [包内检查](../log/verify.log)核对 DEX、网页包均未引用系统语音。模拟旧系统偏好时复测例句和试听 |
| 长句 | 通过 | [分段测试](../log/voice-client.log)覆盖 1,344 句阅读和 85 个英译汉画线句，逐字回拼一致。[Linux 合成抽查](../log/voice-samples.log)覆盖 65、155、301、371 字符真题例句，以及 2011 年第 47 题、2022 年第 48 题和 2026 年第 46 题，检查采样率、分段音频非空、振幅及有限值 |
| 短词模型波形 | 通过 | [70 个短词样本](../log/voice-short-words.log)用模型在 0.5、0.75、0.9、1、1.1、1.25、1.5 倍速各合成 the、of、to、a、in、and、for、on、is、as，检查波形非空和非零幅度 |
| 按需加载与缓存 | 编译与接口核验 | 默认进入新词页时不自动播放，首次进入单词模块或请求朗读时加载模型。4 MiB 缓存按文本与语速区分，复习、听写和主动开启的自动发音仍会请求播放 |
| 服务断开 | JVM 模拟 | [客户端测试](../qa/voice_client_test.py)覆盖绑定期间取消、旧回调、异常断开和抑制重复绑定。APK 清单及 DEX 另作检查 |
| Android 真机行为 | 未验证 | 需要设备验证首用模型复制、JNI 初始化、播放与停止、系统栏深浅色 |


## 模型选择和启动延迟

短词排查使用项目内 LJSpeech 模型和 Linux sherpa-onnx 1.12.40，Android 绑定为 1.12.23。[Android AudioTrack 起播阈值说明](https://developer.android.com/reference/android/media/AudioTrack#getStartThresholdInFrames())指出，流式音频要达到最少帧数才会起播。旧版可能在短词未达到阈值时等待播放头超时。2.1.2 在写入第一段时补足帧数，原有语音样本放在前面，尾部按需补静音。

另一次 Linux 合成中，单读 `of` 在 0.5 倍速时曾只有 2,022 帧，约 0.092 秒。重复合成的长度和音量会变化。按实测结果，独立的 `of`、`the` 和 `is` 分别给模型传入 `Of.`、`The.`、`is!`，页面、原句和查询词保持原样。单独朗读一至三个英文字母组成的词时，峰值低于 0.16 才做音量补偿，增益上限为 3 倍，缓存保留补偿后的结果。完整句子不作这项处理。

[重新合成脚本](../qa/voice_short_words.py)使用 `sherpa-onnx==1.12.40` 和 NumPy。将输出保存至 [voice-short-words.log](../log/voice-short-words.log)，再运行 [JVM 模拟播放脚本](../qa/voice_stream_test.py)。该脚本读取 70 条样本的词形、语速和帧数，加入一条长音频对照，使用固定振幅模拟 PCM 数据。对 API 23、30、31、35 分别测试，覆盖短写、起播阈值读取异常和完成回调。[本轮 284 次模拟](../log/voice-stream.log)中 120 次需要补帧。常规发布流程还包含 [PCM 单元测试](../qa/voice_audio_test.py)及文本分段测试。

[Linux 测量记录](../log/voice-benchmark.log)使用本项目 Piper LJSpeech medium，sherpa-onnx 1.12.40，CPU 双线程。模型已解压，单次加载为 6057 毫秒。首次合成 education 为 263 毫秒，后续三个单词为 65、92、101 毫秒。数据未包含 Android 音频设备打开及扬声器延迟。APK 使用 1.12.23。测试机器负载和模型缓存影响耗时。

保留现有音色，参考 [sherpa-onnx 安卓语音引擎](https://github.com/k2-fsa/sherpa-onnx/blob/master/android/SherpaOnnxTtsEngine/app/src/main/java/com/k2fsa/sherpa/onnx/tts/engine/TtsEngine.kt)复用引擎实例。另核对 [KittenTTS Nano 0.8](https://huggingface.co/KittenML/kitten-tts-nano-0.8-fp32) 和 [Piper Lessac low](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/low/en_US-lessac-low.onnx)，候选模型未进行同机延迟或听感对比。
