package cn.enstudy.english201;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Build;
import android.os.SystemClock;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsVitsModelConfig;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicBoolean;

final class OfflineEnglishVoice {
    interface Completion {
        void onFinished(boolean success, boolean cancelled, String error);
    }

    private static final String MODEL_DIR = "vits-piper-en_US-ljspeech-medium";
    private static final int CACHE_BYTES = 4 * 1024 * 1024;
    private final Context context;
    private volatile Runnable activeTask;
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>());
    private final Object cacheLock = new Object();
    private final LinkedHashMap<String, float[]> cache = new LinkedHashMap<>(16, .75f, true);
    private int cacheBytes;
    private volatile OfflineTts tts;
    private volatile Request active;
    private volatile AudioTrack track;
    private volatile boolean closed;

    OfflineEnglishVoice(Context context) {
        this.context = context.getApplicationContext();
        worker.execute(() -> {
            try { getTts(new Request(null)); }
            catch (IOException | RuntimeException | LinkageError ignored) { }
        });
    }


    void speak(String text, float rate, Completion completion) {
        stop();
        if (closed) { completion.onFinished(false, true, null); return; }
        Request request = new Request(completion);
        active = request;
        Runnable job = () -> {
            try {
                if (request.cancelled.get()) {
                    finish(request, false, true, null);
                    return;
                }
                OfflineTts engine = getTts(request);
                if (request.cancelled.get()) {
                    finish(request, false, true, null);
                    return;
                }
                AudioTrack audio = createTrack(engine.sampleRate());
                request.track = audio;
                track = audio;
                audio.play();
                boolean success = true;
                for (int start = 0; start < text.length();) {
                    if (request.cancelled.get()) { success = false; break; }
                    int end = VoiceText.end(text, start);
                    String part = text.substring(start, end).trim();
                    start = end;
                    if (part.isEmpty()) continue;
                    String key = cacheKey(part, rate);
                    float[] samples = cached(key);
                    if (samples == null) {
                        boolean shortWord = text.length() <= 3 && text.matches("[A-Za-z]+");
                        samples = engine.generate(shortWord ? VoiceText.standalone(part) : part, 0, rate).getSamples();
                        if (shortWord) VoiceAudio.liftQuietWord(samples);
                        if (samples.length > 0 && part.length() <= 128) putCache(key, samples);
                    }
                    if (samples.length == 0 || !writeSamples(samples, audio, request)) {
                        success = false;
                        break;
                    }
                }
                if (success) success = awaitPlayback(request, audio.getSampleRate());
                finish(request, success, request.cancelled.get(), null);
            } catch (Throwable error) {
                finish(request, false, request.cancelled.get(), error.getMessage());
            }
        };
        activeTask = job;
        worker.execute(job);
    }

    private boolean writeSamples(float[] samples, AudioTrack audio, Request request) {
        if (request.cancelled.get()) return false;
        short[] pcm = VoiceAudio.toPcm(samples, request.framesWritten.get() == 0 ? startupFrames(audio) : 0);
        int offset = 0;
        while (offset < pcm.length && !request.cancelled.get()) {
            int written = audio.write(pcm, offset, pcm.length - offset, AudioTrack.WRITE_BLOCKING);
            if (written <= 0) throw new IllegalStateException("AudioTrack write failed: " + written);
            offset += written;
            request.framesWritten.addAndGet(written);
        }
        return !request.cancelled.get();
    }

    private String cacheKey(String text, float rate) { return Float.toString(rate) + '\u0000' + text; }
    private float[] cached(String key) { synchronized (cacheLock) { return cache.get(key); } }
    private void putCache(String key, float[] samples) {
        synchronized (cacheLock) {
            int bytes = samples.length * 4;
            if (bytes > CACHE_BYTES) return;
            float[] old = cache.remove(key);
            if (old != null) cacheBytes -= old.length * 4;
            cache.put(key, samples);
            cacheBytes += bytes;
            java.util.Iterator<Map.Entry<String, float[]>> entries = cache.entrySet().iterator();
            while (cacheBytes > CACHE_BYTES && entries.hasNext()) {
                float[] removed = entries.next().getValue();
                cacheBytes -= removed.length * 4;
                entries.remove();
            }
        }
    }

    private boolean awaitPlayback(Request request, int sampleRate) throws InterruptedException {
        AudioTrack audio = request.track;
        long expected = request.framesWritten.get();
        long deadline = SystemClock.elapsedRealtime() + Math.max(3000, expected * 1000 / sampleRate + 2500);
        while (!request.cancelled.get() && (audio.getPlaybackHeadPosition() & 0xffffffffL) < expected) {
            if (SystemClock.elapsedRealtime() >= deadline) return false;
            Thread.sleep(10);
        }
        return !request.cancelled.get();
    }

    void stop() {
        Request request = active;
        if (request != null) {
            request.cancelled.set(true);
            active = null;
            Runnable pending = activeTask;
            if (pending != null) worker.remove(pending);
            AudioTrack audio = request.track;
            if (audio != null) {
                try { audio.pause(); audio.flush(); } catch (IllegalStateException ignored) { }
            }
            request.complete(false, true, null);
        }
    }

    void close() {
        closed = true;
        stop();
        worker.getQueue().clear();
        worker.execute(() -> {
            OfflineTts engine = tts;
            tts = null;
            if (engine != null) engine.release();
        });
        worker.shutdown();
    }

    private OfflineTts getTts(Request request) throws IOException {
        OfflineTts engine = tts;
        if (engine != null) return engine;
        synchronized (this) {
            if (tts != null) return tts;
            if (closed) throw new IllegalStateException("Voice engine is closed");
            if (request != null && request.cancelled.get()) throw new IOException("Voice setup cancelled");
            File dir = new File(context.getFilesDir(), "voice/" + MODEL_DIR);
            File marker = new File(dir, ".ready");
            if (!marker.isFile()) {
                copyAssets("voice/" + MODEL_DIR, dir, request);
                if (request != null && request.cancelled.get()) throw new IOException("Voice setup cancelled");
                if (!marker.createNewFile()) throw new IOException("Could not mark voice model ready");
            }
            OfflineTtsVitsModelConfig vits = new OfflineTtsVitsModelConfig();
            vits.setModel(new File(dir, "en_US-ljspeech-medium.onnx").getAbsolutePath());
            vits.setTokens(new File(dir, "tokens.txt").getAbsolutePath());
            vits.setDataDir(new File(dir, "espeak-ng-data").getAbsolutePath());
            OfflineTtsModelConfig model = new OfflineTtsModelConfig();
            model.setVits(vits);
            model.setNumThreads(2);
            model.setDebug(false);
            model.setProvider("cpu");
            OfflineTtsConfig config = new OfflineTtsConfig();
            config.setModel(model);
            config.setMaxNumSentences(1);
            config.setSilenceScale(0.2f);
            tts = new OfflineTts(null, config);
            return tts;
        }
    }

    private AudioTrack createTrack(int sampleRate) {
        int minimum = AudioTrack.getMinBufferSize(sampleRate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        if (minimum <= 0) throw new IllegalStateException("Unsupported audio output");
        return new AudioTrack.Builder()
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(new AudioFormat.Builder().setSampleRate(sampleRate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
            .setBufferSizeInBytes(Math.max(minimum * 4, 8192))
            .setTransferMode(AudioTrack.MODE_STREAM)
            .build();
    }

    private int startupFrames(AudioTrack audio) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                int threshold = audio.getStartThresholdInFrames();
                if (threshold > 0) return threshold;
            } catch (IllegalStateException ignored) { }
        }
        return audio.getBufferSizeInFrames();
    }

    private void copyAssets(String asset, File destination, Request request) throws IOException {
        String[] children = context.getAssets().list(asset);
        if (children != null && children.length > 0) {
            if (!destination.isDirectory() && !destination.mkdirs()) throw new IOException("Could not prepare voice model directory");
            for (String child : children) copyAssets(asset + "/" + child, new File(destination, child), request);
            return;
        }
        if (request.cancelled.get()) return;
        File parent = destination.getParentFile();
        if (!parent.isDirectory() && !parent.mkdirs()) throw new IOException("Could not prepare voice model files");
        try (InputStream in = context.getAssets().open(asset); FileOutputStream out = new FileOutputStream(destination)) {
            byte[] buffer = new byte[32768];
            int count;
            while ((count = in.read(buffer)) != -1) {
                if (request.cancelled.get()) return;
                out.write(buffer, 0, count);
            }
        }
    }

    private void finish(Request request, boolean success, boolean cancelled, String error) {
        if (track == request.track) track = null;
        if (active != request) {
            release(request.track);
            return;
        }
        active = null;
        activeTask = null;
        release(request.track);
        request.complete(success, cancelled, error);
    }

    private static void release(AudioTrack audio) {
        if (audio == null) return;
        try { if (audio.getPlayState() == AudioTrack.PLAYSTATE_PLAYING) audio.stop(); } catch (IllegalStateException ignored) { }
        audio.release();
    }

    private static final class Request {
        final AtomicBoolean cancelled = new AtomicBoolean();
        final Completion completion;
        final AtomicLong framesWritten = new AtomicLong();
        volatile AudioTrack track;
        private final AtomicBoolean completed = new AtomicBoolean();
        Request(Completion completion) { this.completion = completion; }
        void complete(boolean success, boolean cancelled, String error) {
            if (completed.compareAndSet(false, true) && completion != null) completion.onFinished(success, cancelled, error);
        }
    }
}
