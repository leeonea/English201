package cn.enstudy.english201;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;

final class VoiceClient implements ServiceConnection {
    private final Context context;
    private Messenger service;
    private boolean bound;
    private volatile boolean ready, unavailable;
    private int serial;
    private Message pending;
    private OfflineEnglishVoice.Completion completion;
    private final Handler handler = new Handler(Looper.getMainLooper(), reply -> {
        if (reply.arg1 == serial && completion != null) {
            ready = reply.arg2 == 1;
            finish(ready, ready ? null : "离线朗读失败");
        }
        return true;
    });
    private final Messenger replies = new Messenger(handler);
    private final Runnable timeout = this::failed;

    VoiceClient(Context context) { this.context = context; }
    boolean isReady() { return ready; }
    boolean isUnavailable() { return unavailable; }

    void speak(String text, float rate, OfflineEnglishVoice.Completion done) {
        completion = done;
        if (unavailable) { finish(false, "离线语音服务不可用"); return; }
        pending = Message.obtain(null, VoiceService.SPEAK, ++serial, 0);
        pending.replyTo = replies;
        pending.getData().putString("text", text);
        pending.getData().putFloat("rate", rate);
        if (service != null) { dispatch(); return; }
        handler.postDelayed(timeout, 10000);
        warm();
    }

    void warm() {
        if (bound || unavailable) return;
        try {
            bound = context.bindService(new Intent(context, VoiceService.class), this, Context.BIND_AUTO_CREATE);
        } catch (SecurityException ignored) { bound = false; }
        if (!bound) failed();
    }

    private void dispatch() {
        handler.removeCallbacks(timeout);
        if (pending == null) return;
        try { service.send(pending); pending = null; }
        catch (RemoteException error) { failed(); }
    }

    void stop() {
        handler.removeCallbacks(timeout);
        pending = null;
        completion = null;
        serial++;
        if (service == null) return;
        try { service.send(Message.obtain(null, VoiceService.STOP)); }
        catch (RemoteException error) { failed(); }
    }

    private void finish(boolean ok, String error) {
        OfflineEnglishVoice.Completion done = completion;
        completion = null;
        if (done != null) done.onFinished(ok, false, error);
    }

    private void failed() {
        // 本次使用期间不重复启动异常进程。
        unavailable = true;
        close();
        finish(false, "离线语音服务已断开");
    }

    void close() {
        handler.removeCallbacks(timeout);
        ready = false;
        pending = null;
        service = null;
        if (bound) { context.unbindService(this); bound = false; }
    }
    @Override public void onServiceConnected(ComponentName name, IBinder binder) {
        if (!bound) return;
        service = new Messenger(binder);
        dispatch();
    }
    @Override public void onServiceDisconnected(ComponentName name) { failed(); }
    @Override public void onBindingDied(ComponentName name) { failed(); }
    @Override public void onNullBinding(ComponentName name) { failed(); }
}
