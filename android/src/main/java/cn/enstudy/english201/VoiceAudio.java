package cn.enstudy.english201;

final class VoiceAudio {
    static void liftQuietWord(float[] samples) {
        float peak = 0;
        for (float value : samples) peak = Math.max(peak, Math.abs(value));
        if (peak == 0 || peak >= 0.16f) return;
        float gain = Math.min(3f, 0.16f / peak);
        for (int i = 0; i < samples.length; i++) samples[i] *= gain;
    }

    static short[] toPcm(float[] samples, int minimumFrames) {
        short[] pcm = new short[Math.max(samples.length, minimumFrames)];
        for (int i = 0; i < samples.length; i++) pcm[i] = (short) Math.round(Math.max(-1f, Math.min(1f, samples[i])) * 32767f);
        return pcm;
    }
}
