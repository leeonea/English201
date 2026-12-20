import tempfile,subprocess
from pathlib import Path
with tempfile.TemporaryDirectory() as d:
 root=Path(d)
 def write(package,name,body):
  p=root/package.replace('.','/')/(name+'.java')
  p.parent.mkdir(parents=True,exist_ok=True)
  p.write_text('package '+package+';\n'+body)
 for name,body in {
 'Context':'public class Context {public static final int BIND_AUTO_CREATE=1; public int binds;public boolean bindService(Intent i,ServiceConnection c,int t){binds++;return true;}public void unbindService(ServiceConnection c){binds--;}}',
 'Intent':'public class Intent {public Intent(Context c,Class<?> t){}}',
 'ComponentName':'public class ComponentName {}',
 'ServiceConnection':'public interface ServiceConnection {void onServiceConnected(ComponentName c,android.os.IBinder b);void onServiceDisconnected(ComponentName c);void onBindingDied(ComponentName c);void onNullBinding(ComponentName c);}'
 }.items():write('android.content',name,body)
 for name,body in {
 'IBinder':'public interface IBinder {}',
 'RemoteException':'public class RemoteException extends Exception {}',
 'Looper':'public class Looper {public static Looper getMainLooper(){return null;}}',
 'Message':'public class Message {public int arg1,arg2,what; public Messenger replyTo; public static Message obtain(Handler h,int w){return obtain(h,w,0,0);}public static Message obtain(Handler h,int w,int a,int b){Message m=new Message();m.what=w;m.arg1=a;m.arg2=b;return m;}public Message getData(){return this;} public void putString(String k,String v){}public void putFloat(String k,float v){}}',
 'Handler':'public class Handler implements IBinder {public interface Callback{boolean run(Message m);}Callback cb; public Handler(Looper l,Callback c){cb=c;}public void removeCallbacks(Runnable r){}public void postDelayed(Runnable r,int t){}}',
 'Messenger':'public class Messenger {Handler h; public Messenger(IBinder b){h=(Handler)b;}public void send(Message m)throws RemoteException{h.cb.run(m);}}'
 }.items():write('android.os',name,body)
 pkg='cn.enstudy.english201'
 write(pkg,'VoiceService','class VoiceService {static final int SPEAK=1,STOP=2;}')
 write(pkg,'OfflineEnglishVoice','class OfflineEnglishVoice {interface Completion {void onFinished(boolean ok,boolean cancelled,String error);}}')
 write(pkg,'Test','''import android.os.*;import android.content.*;
class Test{
 static Message sent;static int pass,fail;
 public static void main(String[] args)throws Exception{
 Context c=new Context();VoiceClient v=new VoiceClient(c);
 OfflineEnglishVoice.Completion cb=(ok,cancelled,error)->{if(ok)pass++;else fail++;};
 v.warm();v.warm();assert c.binds==1&&sent==null;v.speak("one",1,cb);assert c.binds==1;v.stop();v.onServiceConnected(null,new Handler(null,m->{sent=m;return true;}));assert sent==null;
 v.speak("two",1,cb);Message old=sent;v.stop();v.speak("three",1,cb);
 old.replyTo.send(Message.obtain(null,1,old.arg1,1));assert pass==0;
 sent.replyTo.send(Message.obtain(null,1,sent.arg1,1));assert pass==1&&v.isReady();
 v.speak("four",1,cb);v.onServiceDisconnected(null);assert fail==1&&c.binds==0&&v.isUnavailable();
 v.speak("five",1,cb);assert fail==2&&c.binds==0;
 v.close();assert c.binds==0;
 System.out.println("通过 JVM 模拟预加载只绑定一次、不发音、连接、绑定前取消、忽略旧回调、断开回报失败、本次不重复绑定");
 }}''')
 subprocess.run(['javac','--release','8','-d',d,*map(str,root.rglob('*.java')),'android/src/main/java/cn/enstudy/english201/VoiceClient.java'],check=True)
 subprocess.run(['java','-ea','-cp',d,pkg+'.Test'],check=True)
