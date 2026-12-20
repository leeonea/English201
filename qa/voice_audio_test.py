import subprocess
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as work:
    test = Path(work) / 'VoiceAudioTest.java'
    test.write_text('''package cn.enstudy.english201;
class VoiceAudioTest {
    public static void main(String[] args) {
        float[] quiet = {0.04f, -0.02f}, normal = {0.2f, -0.3f}, silent = {0f};
        VoiceAudio.liftQuietWord(quiet);
        VoiceAudio.liftQuietWord(normal);
        VoiceAudio.liftQuietWord(silent);
        assert quiet[0] == 0.12f && quiet[1] == -0.06f;
        assert normal[0] == 0.2f && normal[1] == -0.3f && silent[0] == 0;
        short[] padded = VoiceAudio.toPcm(new float[] {0.5f, -0.5f}, 4);
        assert padded.length == 4 && padded[0] == 16384 && padded[1] == -16383 && padded[2] == 0 && padded[3] == 0;
        short[] unchanged = VoiceAudio.toPcm(new float[] {0.25f, -0.25f}, 1);
        assert unchanged.length == 2 && unchanged[0] == 8192 && unchanged[1] == -8192;
        short[] clipped = VoiceAudio.toPcm(new float[] {2f, -2f}, 0);
        assert clipped.length == 2 && clipped[0] == 32767 && clipped[1] == -32767;
    }
}''')
    subprocess.run(['javac', '--release', '8', '-d', work, str(test), 'android/src/main/java/cn/enstudy/english201/VoiceAudio.java'], check=True)
    subprocess.run(['java', '-ea', '-cp', work, 'cn.enstudy.english201.VoiceAudioTest'], check=True)
print('通过 短词增益上限、静音和正常电平、起播阈值补帧、已满足阈值不改音频、PCM 振幅转换与裁剪')
