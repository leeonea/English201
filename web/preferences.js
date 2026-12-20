(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const bridge = window.Android;
  const theme = () => {
    const value = state.theme || 'auto';
    const dark = value === 'dark' || (value === 'auto' && (bridge?.isDarkMode?.() ?? system.matches));
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    document.querySelector('meta[name=theme-color]').content = dark ? '#101c26' : '#fbf9f4';
    bridge?.setDarkMode?.(dark);
  };
  system.addEventListener('change',theme);
  window.addEventListener('pageshow',theme);
  let serial=0, finish, repeatTimer, repeatToken=0, studying=false;
  let screenLock=false;
  const defaults={theme:'auto',autoPronounce:'auto',voiceRate:'1',keepScreenOn:'no',answerHaptics:'no',voiceRepeatCount:'1',voiceRepeatInterval:'500'};
  const setting=(key)=>state[key]||defaults[key];
  const releaseScreen=()=>{
    if(!screenLock)return;
    screenLock=false;
    bridge?.setKeepScreenOn?.(false);
  };
  const syncScreen=()=>{
    const active=studying&&setting('keepScreenOn')==='yes'&&!document.hidden;
    bridge?.setKeepScreenOn?.(active);
    screenLock=active;
  };
  window.studyEnvironment=active=>{studying=!!active;syncScreen();};
  window.answerHaptic=()=>{if(setting('answerHaptics')==='yes')bridge?.haptic?.();};
  window.cancelAutoSpeech=()=>{
    clearTimeout(repeatTimer);
    repeatTimer=null;
    repeatToken++;
  };
  window.stopVoice = () => {
    window.cancelAutoSpeech();
    serial++;
    finish=null;
    bridge?.stopSpeech?.();
  };
  window.onSpeechEnd = (id,ok) => {
    if(String(id)!==String(serial)) return;
    const done=finish;
    finish=null;
    if(!ok) toast('内置朗读失败，请重试。若持续失败，请重新打开应用');
    done?.(ok);
  };
  window.paperText=text=>String(text||'').replace(/⟦\s*\(\d+\)\s*/g,'').replace(/⟧/g,'');
  const speakOnce=(text,done)=>{
    const value = paperText(text).replace(/\s+/g,' ').trim();
    if(!value) return done?.(false);
    const id = String(++serial);
    finish=done;
    if(bridge?.speakWithId) return bridge.speakWithId(value,id);
    if(bridge?.speak) return bridge.speak(value);
    onSpeechEnd(id,false);
  };
  window.say = (text,done) => {
    window.cancelAutoSpeech();
    return speakOnce(text,done);
  };
  window.sayAuto = text => {
    window.cancelAutoSpeech();
    const value=String(text||'').replace(/\s+/g,' ').trim(),token=repeatToken;
    if(!value)return;
    const count=Math.max(1,Math.min(3,Number(setting('voiceRepeatCount'))||1));
    const delay=Math.max(250,Math.min(1000,Number(setting('voiceRepeatInterval'))||500));
    let played=0;
    const next=()=>{
      if(token!==repeatToken||document.hidden)return;
      played++;
      speakOnce(value,ok=>{
        if(ok&&played<count&&token===repeatToken)repeatTimer=setTimeout(next,delay);
      });
    };
    next();
  };
  window.applyPreferences = () => {
    theme();
    bridge?.setRate?.(Number(state.voiceRate)||1);
    syncScreen();
  };
  window.bindPreferences = () => {
    const updateInfo=()=>{
      const info=document.getElementById('voice-info');
      if(!info) return;
      if(!bridge?.getVoiceInfo) {info.textContent='浏览器预览';return;}
      const voice=JSON.parse(bridge.getVoiceInfo());
      info.textContent=voice.ready?'内置离线美音 · 已就绪':'内置离线美音 · 首次朗读需加载';
      if(voice.offlineUnavailable){info.textContent='内置语音中断，请重新打开应用';return;}
    };
    updateInfo();
    for(const el of document.querySelectorAll('[data-pref]')){
      const key=el.dataset.pref;
      el.value=setting(key);
      el.onchange=()=>{
        if(key==='voiceRepeatCount'||key==='voiceRepeatInterval')window.cancelAutoSpeech();
        if(key==='theme'||key==='voiceRate')stopVoice();
        state[key]=el.value;
        save();
        applyPreferences();
        setTimeout(updateInfo,100);
      };
    }
    document.getElementById('try-voice').onclick=()=>say('Every day, I learn something new.',updateInfo);
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopVoice();releaseScreen();}else{theme();syncScreen();}
  });
  window.addEventListener('pagehide',releaseScreen);
})();
