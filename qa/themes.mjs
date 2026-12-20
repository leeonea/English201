import assert from 'node:assert/strict';
export default async function themes(page,shot){
 const go=(tab,arg)=>page.evaluate(([t,a])=>go(t,a),[tab,arg]);
 await page.setViewportSize({width:360,height:800});
 await go('me');
 for(const theme of ['light','dark']){
  await page.selectOption('[data-pref="theme"]',theme);
  await page.waitForLoadState("networkidle"); await page.waitForTimeout(250);
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.getAttribute('html','data-theme'),theme);
  for(const [name,t,arg] of [['home','home'],['exam','exam'],['words','words'],['grammar','grammar'],['reading','exam',{year:2026,section:1}],['me','me']]){
   await go(t,arg);
   await page.waitForTimeout(150);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
   await shot(theme+'-'+name);
  }
  console.log('通过',theme,'主题及六页布局');
 }
 await page.selectOption('[data-pref="theme"]','auto');
 await page.emulateMedia({colorScheme:'dark'});
 await page.waitForSelector('html[data-theme="dark"]');
 await page.waitForTimeout(250);
 await page.emulateMedia({colorScheme:'light'});
 await page.waitForSelector('html[data-theme="light"]');
 console.log('通过 跟随系统');
 await page.selectOption('[data-pref="voiceRate"]','0.75');
 await page.click('#try-voice');
 assert(await page.evaluate(()=>state.voiceRate==='0.75'&&__bridge.speeches.at(-1).includes('Every day')));
 console.log('通过 试听和设置');
 await page.evaluate(()=>{localStorage.clear();});
 await page.reload({waitUntil:'networkidle'});
 await page.setViewportSize({width:412,height:915});
}
