import assert from 'node:assert/strict';
export default async function course(page){
 const report=await page.evaluate(()=>{
   go('grammar');
   const count=GrammarModule.lessonCount;
   for(let i=0;i<count;i++){
     const show=()=>document.querySelector('[data-lesson="'+i+'"]').click();
     show();
     const choices=document.querySelectorAll('[data-option]').length;
     let correct=0;
     for(let j=0;j<choices;j++){
       show();
       document.querySelectorAll('[data-option]')[j].click();
       if(document.querySelector('.grammar-feedback.is-correct'))correct++;
       if(document.querySelectorAll('[data-option].is-correct').length!==1||!document.querySelector('.grammar-feedback p').textContent.trim())throw Error('语法反馈 '+i);
     }
     if(correct!==1)throw Error('语法题正确选项数量 '+i);
   }
   return Object.keys(state.lessons).length;
 });
 assert.equal(report,20);
 await page.setViewportSize({width:320,height:620});
 const bars=await page.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect();
   window.scrollTo({top:0,behavior:'instant'});
   const top=box('.grammar-footer').top;
   window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
   const bar=box('.grammar-footer');
   return [scrollY>0,top===bar.top,bar.bottom<=box('.bottom-nav').top+1,box('.grammar-feedback').bottom<=bar.top,
     [...document.querySelectorAll('.grammar-footer button')].every(b=>b.scrollWidth<=b.clientWidth),document.documentElement.scrollWidth<=innerWidth];
 });
 assert(bars.every(Boolean),JSON.stringify(bars));
 await page.click('[data-prev]');
 assert.equal(await page.locator('[data-next]').isEnabled(),true);
 await page.click('[data-next]');
 assert.equal(await page.locator('[data-next]').isDisabled(),true);
 await page.setViewportSize({width:412,height:915});
 console.log('通过 语法操作栏固定、320 像素末行可见与前后切课');
 await page.reload({waitUntil:'networkidle'});
 assert.equal(await page.evaluate(()=>Object.keys(state.lessons).length),20);
 console.log('通过 20 课语法全选项反馈、学习记录与重载');
 await page.evaluate(()=>{go('exam',{year:2026,section:0});});
 const option=page.locator('.ex-option').first();
 await option.locator('.ex-sentence-source').first().click();
 await option.locator('[data-action="listen"]').first().click();
 const word=await option.locator('.word-hit').first().innerText();
 assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),word);
 const count=await page.evaluate(()=>__bridge.speeches.length);
 await option.locator('.word-hit').first().click();
 assert.equal(await page.evaluate(()=>__bridge.speeches.length),count);
 assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),word);
 assert.equal(await page.evaluate(()=>Object.keys(state.answers).length),0);
 console.log('通过 完形选项单独朗读、点词发音与答题隔离');
}
