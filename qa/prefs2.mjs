import assert from 'node:assert/strict';

export default async function prefs2(page){
  await page.evaluate(()=>{
    go('me');
    window.__prefsCalls={awake:[],haptic:0,speech:[]};
    Android.setKeepScreenOn=value=>__prefsCalls.awake.push(value);
    Android.haptic=()=>__prefsCalls.haptic++;
    Android.speakWithId=(text,id)=>__prefsCalls.speech.push({text,id});
    state.keepScreenOn='yes';state.answerHaptics='yes';state.voiceRepeatCount='2';state.voiceRepeatInterval='250';
    bindPreferences();
  });
  await page.evaluate(()=>studyEnvironment(true));
  assert.deepEqual(await page.evaluate(()=>__prefsCalls.awake.at(-1)),true);
  await page.evaluate(()=>answerHaptic());
  assert.equal(await page.evaluate(()=>__prefsCalls.haptic),1);
  await page.selectOption('[data-pref=keepScreenOn]','no');
  assert.deepEqual(await page.evaluate(()=>__prefsCalls.awake.at(-1)),false);
  await page.evaluate(()=>studyEnvironment(false));
  assert.deepEqual(await page.evaluate(()=>__prefsCalls.awake.at(-1)),false);
  await page.evaluate(()=>sayAuto('review word'));
  let speech=await page.evaluate(()=>__prefsCalls.speech.slice());
  assert.equal(speech.length,1);
  await page.evaluate(id=>onSpeechEnd(id,true),speech[0].id);
  await page.waitForTimeout(300);
  speech=await page.evaluate(()=>__prefsCalls.speech.slice());
  assert.equal(speech.length,2,'自动朗读按设置重复一次');
  await page.evaluate(()=>{stopVoice();});
  assert.equal(await page.evaluate(()=>__prefsCalls.speech.length),2,'停止后不继续重复');
  await page.evaluate(()=>{
    go('home');
    delete window.__prefsCalls;
  });
  console.log('通过 专注屏幕常亮开关、答题触感开关、内置语音重复及停止取消');
}
