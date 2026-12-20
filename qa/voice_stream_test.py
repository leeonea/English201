from pathlib import Path
import subprocess,tempfile,re,zipfile
p=Path('android/src/main/java/cn/enstudy/english201').resolve()
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp)
 def add(package,name,body):
  d=root/package.replace('.','/')
  d.mkdir(exist_ok=True,parents=True)
  (d/(name+'.java')).write_text('package '+package+';\n'+body)
 add('android.content','Context','''import java.io.*;
 public class Context {
 public Context getApplicationContext(){return this;}
 public File getFilesDir(){return new File(".");}
 public android.content.res.AssetManager getAssets(){return null;}
 }''')
 add('android.os','Build','public class Build { public static class VERSION {public static int SDK_INT=23;} public static class VERSION_CODES {public static final int S=31;} }')
 add('android.os','SystemClock','public class SystemClock {static long n;public static long elapsedRealtime(){return n+=4000;}}')
 add('android.media','AudioAttributes','public class AudioAttributes {public static final int USAGE_MEDIA=1,CONTENT_TYPE_SPEECH=1; public static class Builder{public Builder setUsage(int i){return this;}public Builder setContentType(int i){return this;}public AudioAttributes build(){return null;}}}')
 add('android.media','AudioFormat','public class AudioFormat {public static final int CHANNEL_OUT_MONO=4,ENCODING_PCM_16BIT=2;public static class Builder{public Builder setSampleRate(int i){return this;}public Builder setChannelMask(int i){return this;}public Builder setEncoding(int i){return this;}public AudioFormat build(){return null;}}}')
 add('android.media','AudioTrack','''public class AudioTrack {
 public static final int MODE_STREAM=1, WRITE_BLOCKING=2,PLAYSTATE_PLAYING=3;
 public static int limit,frames,threshold;public static boolean fail;
 public static int getMinBufferSize(int r,int c,int e){return limit/2;}
 public static class Builder {public Builder setAudioAttributes(AudioAttributes at){return this;} public Builder setAudioFormat(AudioFormat f){return this;}public Builder setBufferSizeInBytes(int v){assert v==limit*2;return this;}public Builder setTransferMode(int m){return this;}public AudioTrack build(){frames=0;return new AudioTrack();}}
 public void play(){}public void stop(){}public void flush(){}public void pause(){}public void release(){}
 public int getSampleRate(){return 22050;}public int getPlayState(){return 3;}
 public int getStartThresholdInFrames(){if(android.os.Build.VERSION.SDK_INT<31)throw new AssertionError();if(fail)throw new IllegalStateException();return threshold;}
 public int getBufferSizeInFrames(){return limit;}
 public int write(short[] pcm,int offset,int count,int mode){
   int n=Math.min(1007,count);
   for(int i=offset;i<offset+n;i++)assert pcm[i]==(i<com.k2fsa.sherpa.onnx.OfflineTts.size?com.k2fsa.sherpa.onnx.OfflineTts.expected:0);
   frames+=n;return n;
 }
 public int getPlaybackHeadPosition(){return frames>=threshold?frames:0;}
 }''')
 add('com.k2fsa.sherpa.onnx','OfflineTts','''public class OfflineTts {
 public static int size,expected; public static String input; public static float speed;
 public OfflineTts(Object o,OfflineTtsConfig config){}public int sampleRate(){return 22050;}
 public OfflineTts generate(String t,int sid,float rate){
  String prompt=input.equals("the")?"The.":input.equals("of")?"Of.":input.equals("is")?"is!":input;
  assert prompt.equals(t) && rate==speed;
  return this;
 }
 public float[] getSamples(){float[] x=new float[size];java.util.Arrays.fill(x,.08f);return x;}
 public void release(){}
 }''')
 add('cn.enstudy.english201','Sim','''import android.media.AudioTrack;
 import android.os.Build;import java.util.concurrent.*;import com.k2fsa.sherpa.onnx.OfflineTts;
 public class Sim {
 public static void main(String[] args)throws Exception {
  int n=0,pad=0;
  for(int api:new int[]{23,30,31,35}){
   Build.VERSION.SDK_INT=api;
   AudioTrack.limit=api==23?4096:api==30?8192:12288;
   AudioTrack.fail=api==35; AudioTrack.threshold=api==31?6500:AudioTrack.limit;
   OfflineEnglishVoice v=new OfflineEnglishVoice(new android.content.Context());
   try{
    for(String a:args){
     String[] fields=a.split(":");
     OfflineTts.input=fields[0];
     OfflineTts.speed=Float.parseFloat(fields[1]);
     OfflineTts.size=Integer.parseInt(fields[2]);
     OfflineTts.expected=Math.round((fields[0].length()<=3?.16f:.08f)*32767f);
     CompletableFuture<Boolean> done=new CompletableFuture<>();
     v.speak(OfflineTts.input,OfflineTts.speed,(ok,stop,err)->done.complete(ok&&!stop));
     assert done.get(2,TimeUnit.SECONDS):"API "+api+" frames "+a;
     assert AudioTrack.frames==Math.max(OfflineTts.size,AudioTrack.threshold):a;
     pad+=AudioTrack.frames>OfflineTts.size?1:0;n++;
    }
   }finally{v.close();}
  }
  System.out.println("通过 JVM 调用 OfflineEnglishVoice.speak，模拟 API 23、30、31、35 的 AudioTrack、部分写入、阈值读取异常和播放完成回调。"+n+" 次中 "+pad+" 次需补帧，其余保持原长。");
 }
 }''')
 (root/'voice/vits-piper-en_US-ljspeech-medium').mkdir(parents=True)
 (root/'voice/vits-piper-en_US-ljspeech-medium/.ready').touch()
 cp=str(root)+':'+str(Path.home()/'.cache/en-android-sdk/platforms/android-35/android.jar')+':'+str(root/'sherpa.jar')+':'+str(Path('voice/vendor/kotlin-stdlib-1.7.20.jar').resolve())
 (root/'sherpa.jar').write_bytes(zipfile.ZipFile('voice/vendor/sherpa-onnx-1.12.23.aar').read('classes.jar'))
 rows=re.findall(r'通过 (\w+) · ([\d.]+) 倍 · (\d+) 帧',Path('log/voice-short-words.log').read_text())
 assert len(rows)==len({(w,r) for w,r,_ in rows})==70
 cases=[':'.join(fields) for fields in rows]
 print('词、语速和帧数取自 70 条实测短词，另含 43264 帧整句对照。模拟固定振幅，核对送入模型的文本、语速、短词增益和逐帧补零。',flush=True)
 subprocess.run(['javac','--release','8','-cp',cp,'-d',tmp,*map(str,root.rglob('*.java')),*[str(p/f) for f in ('VoiceText.java','VoiceAudio.java','OfflineEnglishVoice.java')]],check=True)
 subprocess.run(['java','-ea','-cp',cp,'cn.enstudy.english201.Sim',*cases,'The end of the day.:1:43264'],cwd=tmp,check=True)
