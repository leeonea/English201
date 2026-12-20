import assert from 'node:assert/strict';
export default async function mixed(page,shot){
 page.setDefaultTimeout(6000);
 const click=selector=>page.locator(selector).first().click();
 const act=name=>click('[data-vocab-action="'+name+'"]');
 const next=()=>act('round-next');
 const get=()=>page.evaluate(()=>{const r=state.wordsRound;return [r.words[r.index],r.round]});
 const dock=async()=>{
   const layout=()=>page.evaluate(()=>{
     const rect=s=>document.querySelector(s).getBoundingClientRect();
     const bar=rect('.vocab-round-detail-actions'),nav=rect('.bottom-nav');
     return [bar.top,bar.bottom,nav.top,innerWidth,document.documentElement.scrollWidth];
   });
   const a=await layout();
   assert(a[0]>0&&a[1]<=a[2]+1&&a[3]===a[4],JSON.stringify(a));
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   assert.deepEqual(await layout(),a);
   await page.evaluate(()=>scrollTo(0,0));
 };
 await page.setViewportSize({width:320,height:620});
 await page.evaluate(()=>{
   window.prepared=[];Android.prepareWord=w=>prepared.push(w);
   window.__bridge.speeches.length=0;
   state.wordsNewDaily=8;state.wordsMode='round';state.wordsRoundStages=['pick-zh','cloze','flash'];state.wordsFirstRound='sentence';
   go('words',{newWords:true});
 });
 const group=await page.evaluate(()=>state.wordsNewBatch);
 assert.equal(group.length,8);assert.equal(new Set(group).size,8);
 assert.deepEqual(await page.evaluate(()=>[prepared.length,__bridge.speeches.length]),[0,0]);
 const events=[];
 for(let n=0;n<30;n++){
   if(await page.locator('.vocab-round-done').count())break;
   const [word,stage]=await get();events.push([word,stage]);
   if(n===0||stage===1&&n===3){
     const sample=page.locator('.vocab-example').first();
     await sample.locator('[data-vocab-action=example-zh]').click();
     assert(await sample.locator('.vocab-round-translation').isVisible());
     await sample.locator('[data-example-audio]').click();
     assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),await sample.locator('.word-sentence').getAttribute('data-sentence'));
     const hit=sample.locator('.word-hit').last(),raw=await hit.getAttribute('data-word');
     await page.evaluate(()=>state.autoPronounce='yes');
     await hit.click();
     await page.evaluate(()=>state.autoPronounce='auto');
     assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),raw);
     await click('.vocab-x');assert.deepEqual(await get(),[word,stage]);
     if(n===3)await shot('mixed-context');
   }
   if(stage===0)await click('[data-right="'+(n===1?'false':'true')+'"]');
   else await click('[data-known=yes]');
   if(n===0){
     await dock();await shot('mixed-detail');
     const sample=page.locator('.vocab-round-detail .vocab-example').first();
     const before=await page.evaluate(()=>__bridge.speeches.length);
     await sample.locator('[data-vocab-action=example-zh]').click();
     await sample.locator('[data-vocab-action=example-zh]').click();
     assert(await sample.locator('.vocab-round-translation').isVisible());
     const target=sample.locator('.word-hit.vocab-target').first();
     await target.click();
     assert.equal(await sample.locator('.vocab-inline').count(),1);
     assert.equal(await page.locator('.vocab-scrim,.vocab-sheet,.vocab-context').count(),0);
     assert.equal(await sample.locator('.vocab-save').count(),0);
     await shot('detail-inline');
     await act('round-save');
     assert(await page.evaluate(w=>isSavedWord(w),word));
     assert.equal(await page.locator('[data-vocab-action=round-save]').innerText(),'已加入生词本');
     await sample.locator('.vocab-save').click();
     await page.evaluate(()=>backApp());
     assert.equal(await page.locator('.vocab-inline').count(),0);
     for(let i=0;i<3;i++){
       const hit=sample.locator('.word-hit').nth(i);
       await hit.click();
       assert(await page.locator('#vocab-modal .vocab-meaning').isVisible());
       assert.equal(await page.evaluate(()=>__bridge.speeches.length),before);
       if(await sample.locator('.vocab-save').count())assert.match(await sample.locator('.vocab-save').innerText(),/^收藏 /);
       if(i===2){
         const audio=page.locator('#vocab-modal .vocab-audio').first();
         await audio.click();
         assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),await audio.getAttribute('data-word'));
       }
       await click('.vocab-x');
       assert.deepEqual(await get(),[word,stage]);
     }
     console.log('通过 详情页收展译文、连续查词默认静音、主动发音、关卡保持');
     await page.reload({waitUntil:'networkidle'});await page.evaluate(()=>go('words',{newWords:true}));
     assert.deepEqual(await get(),[word,stage]);await page.waitForSelector('.vocab-round-detail');
   }
   await next();
 }
 assert.deepEqual(events.slice(0,4),[[group[0],0],[group[1],0],[group[2],0],[group[0],1]]);
 assert.deepEqual(events.filter(([w])=>w===group[1]).map(x=>x[1]),[0,0,1,2]);
 assert.equal(events.length,25);
 assert(await page.evaluate(()=>state.wordsRound.words.every(w=>state.reviews['word:'+w].card.reps===1)));
 const first=page.locator('.vocab-round-next-due b').first(),original=await first.textContent();
 await first.evaluate(el=>el.textContent='interdisciplinary');
 await dock();
 await first.evaluate((el,text)=>el.textContent=text,original);
 await shot('mixed-done');
 await page.setViewportSize({width:412,height:915});
 await page.evaluate(()=>{
   const baseline=state.reviews['word:'+state.wordsNewBatch[0]].card;
   for(const [i,w] of state.wordsNewBatch.entries()){
     const r=state.reviews['word:'+w];
     r.card={...baseline,last_review:new Date(Date.now()-3*86400000)};
     r.dueAt=Date.now()+(i<3?-5000:86400000);r.card.due=new Date(r.dueAt);r.lastReviewed=Date.now()-86400000;
     r.lastGrade=3;r.interval=3;r.lastMistakes=0;r.recentMistakes=0;r.pendingMistakes=0;r.spellMistakes=0;r.spellDueAt=0;
   }
   save();go('words',{review:true});
 });
 const chosen=[];
 for(let n=0;n<10;n++){
   if(await page.locator('.vocab-round-done').count())break;
   const [word,stage]=await get();chosen.push([word,stage]);
   if(n===0)await shot('mixed-recall');
   if(stage===1)await click('[data-right=true]');
   else await click('[data-known='+(['yes','hard','no'][n]||'yes')+']');
   await next();
 }
 assert.equal(chosen.length,7);
 assert.deepEqual(await page.evaluate(()=>state.wordsRound.words.map(w=>state.reviews["word:"+w].lastMistakes)),[0,0,1]);
 const grades=await page.evaluate(()=>state.wordsRound.words.map(w=>[state.reviews['word:'+w].lastGrade,state.reviews['word:'+w].card.reps]));
 assert.deepEqual(grades,[[3,2],[2,2],[1,2]]);
 const delays=await page.evaluate(()=>state.wordsRound.words.map(w=>{const r=state.reviews['word:'+w];return [r.dueAt-r.lastReviewed,reviewAt(r)]}));
 const tomorrow=new Date(await page.evaluate(()=>state.reviews['word:'+state.wordsRound.words[1]].lastReviewed));tomorrow.setDate(tomorrow.getDate()+1);tomorrow.setHours(0,0,0,0);
 assert(delays[0][0]>0&&delays[0][0]>delays[1][0],'答对后由 FSRS 延长间隔');
 assert.equal(delays[1][1],tomorrow.getTime(),'模糊后次日当地零点复习');
 assert.equal(delays[2][0],10*60000,'不认识后十分钟复习');
 assert.equal(delays[2][1],delays[2][0]+(await page.evaluate(()=>state.reviews['word:'+state.wordsRound.words[2]].lastReviewed)),'短时遗忘复习按分钟开放');
 console.log('通过 FSRS 长期复习、模糊次日复习、不认识十分钟后复习',delays.map(x=>Math.round(x[0]/60000)));
 assert.equal(await page.locator('[data-vocab-action=next-batch]').count(),0);
 console.log('通过 八词穿插、错词重学、断点、点读查词、320 像素布局、三档复习和单次排期');
}
