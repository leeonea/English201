package cn.enstudy.english201;

import android.app.Service;
import android.content.Intent;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;

public final class VoiceService extends Service {
    static final int SPEAK = 1, STOP = 2;
    private OfflineEnglishVoice engine;
    private final Messenger inbox = new Messenger(new Handler(Looper.getMainLooper(), message -> {
        if (message.what == STOP) {
            engine.stop();
        } else if (message.what == SPEAK) {
            int id = message.arg1;
            Messenger client = message.replyTo;
            String text = message.getData().getString("text");
            float rate = message.getData().getFloat("rate", 1f);
            engine.speak(text, rate, (ok, cancelled, error) -> {
                if (cancelled) return;
                try { client.send(Message.obtain(null, SPEAK, id, ok ? 1 : 0)); }
                catch (RemoteException ignored) { }
            });
        }
        return true;
    }));

    @Override public void onCreate() {
        super.onCreate();
        engine = new OfflineEnglishVoice(this);
    }
    @Override public IBinder onBind(Intent intent) { return inbox.getBinder(); }
    @Override public void onDestroy() {
        engine.close();
        super.onDestroy();
    }
}
