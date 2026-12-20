import assert from 'node:assert/strict';

export default async function background(page){
  const visibility=hidden=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
    Object.defineProperty(document,'visibilityState',{value:hidden?'hidden':'visible',configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await page.evaluate(()=>{
    state.keepScreenOn='yes';
    state.voiceRepeatCount='3';
    state.voiceRepeatInterval='250';
    window.activityTest={locks:[],spoken:[],stops:0};
    Android.setKeepScreenOn=on=>activityTest.locks.push(on);
    Android.stopSpeech=()=>activityTest.stops++;
    Android.speakWithId=(text,id)=>activityTest.spoken.push(id);
    go('exam',{year:2026,section:8});
  });
  await page.locator('.ex-writing').first().fill('My essay before switching apps');
  await page.evaluate(()=>{sayAuto('example');onSpeechEnd(activityTest.spoken[0],true);});
  const initial=await page.evaluate(()=>activityTest.stops);
  await visibility(true);
  const seconds=()=>page.evaluate(()=>Object.values(state.days).reduce((n,d)=>n+(d.studySeconds||0),0));
  const paused=await seconds();
  await page.waitForTimeout(1600);
  assert.equal(await seconds(),paused);
  assert(await page.evaluate(n=>activityTest.locks.at(-1)===false&&activityTest.spoken.length===1&&activityTest.stops>n,initial));
  await visibility(false);
  assert(await page.evaluate(()=>activityTest.locks.at(-1)));
  await page.reload({waitUntil:'networkidle'});
  await page.click('#resume-study');
  assert.equal(await page.locator('.ex-writing').first().inputValue(),'My essay before switching apps');
  console.log('通过 模拟切后台暂停学习计时、取消重复朗读、解除常亮，恢复前台和重载保留作文草稿');
}
