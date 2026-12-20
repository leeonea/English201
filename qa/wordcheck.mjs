import assert from 'node:assert/strict';
export default async function wordcheck(page){
 page.setDefaultTimeout(10000);
 const tap=async selector=>page.locator(selector).first().click();
 const shot=name=>page.screenshot({path:'../specs/ui/v2.1/'+name+'.jpg',quality:90});
 await page.setViewportSize({width:360,height:780});
 await page.evaluate(()=>{
   showWord('education',{sentence:'Education is important for everyone.',translation:'教育对每一个人都很重要。'});
   document.querySelector('.vocab-save').click();closeWord();
   state.wordsNewDaily=1;state.wordsMode='round';state.wordsRoundStages=['pick-zh','cloze','flash'];go('words',{newWords:true});
 });
 for(let i=0;i<3;i++){
   await tap(i?'[data-known=yes]':'[data-right=true]');
   await tap('[data-vocab-action=round-next]');
 }
 const scheduled=await page.evaluate(()=>{const r=state.reviews['word:education'],tomorrow=new Date(r.lastReviewed);tomorrow.setDate(tomorrow.getDate()+1);return [r.lastGrade,r.card.reps,r.interval,reviewAt(r),r.dueAt,tomorrow.setHours(0,0,0,0)]});
 assert.deepEqual(scheduled.slice(0,3),[3,1,1]);assert.equal(scheduled[3],scheduled[5]);assert.equal(scheduled[4],scheduled[3]);
 await page.reload({waitUntil:'networkidle'});
 await page.evaluate(()=>go('words',{today:true}));
 await tap('.review-plan summary');
 await page.waitForSelector('.review-list [data-word=education]');
 assert.equal(await page.locator('[data-vocab-action=start-review]').count(),0);
 await shot('review-plan');
 await page.evaluate(at=>{Date.now=()=>at-1;refreshReviews()},scheduled[3]);
 assert.equal(await page.locator('[data-vocab-action=start-review]').count(),0);
 await page.evaluate(at=>{Date.now=()=>at;refreshReviews()},scheduled[3]);
 assert.equal(await page.locator('.vocab-daily-results .vocab-row-main[data-word=education]').count(),1);
 await tap('[data-vocab-action=start-review]');
 assert.equal(await page.locator('.vocab-round-question h2').innerText(),'education');
 await tap('[data-known=yes]');await tap('[data-vocab-action=round-next]');
 const later=await page.evaluate(()=>{const r=state.reviews['word:education'];return [r.card.reps,r.interval,r.dueAt===new Date(r.card.due).getTime()]});
 assert.equal(later[0],2);assert(later[1]>1&&later[2]);
 console.log('通过 三关全对次日复习、重载、当地零点开放、再次答对后转入 FSRS',later[1]);
 await page.evaluate(()=>{go('home');localStorage.clear()});await page.reload({waitUntil:'networkidle'});
 await page.setViewportSize({width:320,height:620});
 await page.evaluate(()=>{state.wordsMode='spell';state.wordsNewDaily=4;go('words',{newWords:true})});
 const card=page.locator('.vocab-review-card');
 const word=await card.getAttribute('data-word');
 for(const mode of ['spell','dictation','meaning','listen','cloze','pick-zh','pick-en','flash']){
   await page.selectOption('[data-vocab-select=mode]',mode);
   const before=await page.evaluate(()=>__bridge.speeches.length);
   const rect=await card.boundingBox();
   await page.touchscreen.tap(rect.x+6,rect.y+140);
   assert.deepEqual(await page.evaluate(()=>[__bridge.speeches.length,__bridge.speeches.at(-1)]),[before+1,word],mode);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),mode);
   if(mode==='spell'||mode==='dictation'){
     const field=page.locator('#vocab-spell');
     await field.fill('mistak');
     assert.equal(await page.evaluate(()=>__bridge.speeches.length),before+1);
     assert(await field.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=18));
     await page.setViewportSize({width:320,height:360});
     await field.scrollIntoViewIfNeeded();
     await field.press('Enter');
     assert.equal(await page.locator('.spell-panel del').innerText(),'mistak');
     assert.equal(await page.locator('.spell-panel strong').innerText(),word);
     await page.setViewportSize({width:320,height:620});
   }
 }
 await page.setViewportSize({width:390,height:830});
 await page.selectOption('[data-vocab-select=mode]','spell');
 await shot('spelling');
 await page.fill('#vocab-spell',word);
 await page.press('#vocab-spell','Enter');
 assert.equal(await page.locator('.vocab-spell-result').innerText(),'拼写正确');
 console.log('通过 8 种单项模式空白点读、320 像素排版、输入隔离、回车提交和正误对照');
 await tap('[data-rating=easy]');
 assert.deepEqual(await page.evaluate(w=>{const r=state.reviews['word:'+w];return [r.lastGrade,r.lastMistakes,r.card.reps,r.spellMistakes,r.spellDueAt-r.lastReviewed]},word),[4,0,1,2,300000]);
 console.log('通过 普通拼写与听写各错一次，词义保留，自评后五分钟单独补拼写');
 await page.evaluate(()=>{go('home');localStorage.clear()});await page.reload({waitUntil:'networkidle'});
 const group=await page.evaluate(()=>{
   const noon=new Date().setHours(12,0,0,0);Date.now=()=>noon;state.wordsNewDaily=3;state.wordsMode='round';state.wordsRoundStages=['flash'];go('words',{newWords:true});return state.wordsRound.words;
 });
 const counts={};
 for(let i=0;i<5;i++){
   const w=await page.evaluate(()=>state.wordsRound.words[state.wordsRound.index]);
   counts[w]=(counts[w]||0)+1;
   await tap('[data-known='+(counts[w]<=group.indexOf(w)?'no':'yes')+']');
   await tap('[data-vocab-action=round-next]');
 }
 await page.reload({waitUntil:'networkidle'});
 const results=await page.evaluate(ws=>ws.map(w=>{const r=state.reviews['word:'+w];return [r.lastMistakes,r.card.reps,r.dueAt-r.lastReviewed]}),group);
 assert.deepEqual(results,[[0,1,43200000],[1,1,600000],[2,1,300000]]);
 await page.evaluate(w=>{const at=state.reviews['word:'+w].dueAt;Date.now=()=>at;go('words',{review:true})},group[2]);
 assert.equal(await page.evaluate(()=>state.wordsRound.words[state.wordsRound.index]),group[2]);
 await tap('[data-known=yes]');await tap('[data-vocab-action=round-next]');
 assert.deepEqual(await page.evaluate(w=>{const r=state.reviews['word:'+w];return [r.recentMistakes,r.card.reps,r.interval]},group[2]),[1,2,1]);
 console.log('通过 同组全对、错一次、错两次，重载后为 次日零点、10 分钟、5 分钟，重复错误只计一轮，再答对次日复习');
 await page.evaluate(w=>{const at=state.reviews['word:'+w].dueAt;Date.now=()=>at;go('words',{review:true})},group[1]);
 for(const selector of ['[data-known=no]','[data-right=false]','[data-known=no]']){
   await tap(selector);await tap('[data-vocab-action=round-next]');
 }
 assert.deepEqual(await page.evaluate(w=>{const r=state.reviews['word:'+w];return [r.lastMistakes,r.card.reps,r.dueAt-r.lastReviewed]},group[1]),[3,2,300000]);
 await page.evaluate(ws=>{
   const at=reviewAt(state.reviews['word:'+ws[2]]);
   state.reviews['word:'+ws[1]].dueAt=at+86400000;
   state.reviews['word:'+ws[0]].dueAt=at+86400000;
   Date.now=()=>at;go('words',{review:true});
 },group);
 await tap('[data-known=yes]');await tap('[data-vocab-action=round-next]');
 assert.deepEqual(await page.evaluate(w=>{const r=state.reviews['word:'+w];return [r.recentMistakes,r.card.reps,r.dueAt===new Date(r.card.due).getTime()]},group[2]),[0,3,true]);
 console.log('通过 三关复习连续失误只计一轮、5 分钟后巩固，两轮答稳后恢复模型间隔');
 await page.evaluate(()=>{go('home');localStorage.clear()});await page.reload({waitUntil:'networkidle'});
 await page.setViewportSize({width:320,height:620});
 const stages=['pick-zh','pick-en','listen','cloze','flash','meaning','spell','dictation'];
 const target=await page.evaluate(stages=>{
   state.wordsNewDaily=1;state.wordsMode='round';state.wordsRoundStages=stages;go('words',{newWords:true});return state.wordsNewBatch[0];
 },stages);
 for(const [i,stage] of stages.entries()){
   assert.equal(await page.evaluate(()=>state.wordsRound.round),i);
   const front=await page.locator('.vocab-front').boundingBox();
   const count=await page.evaluate(()=>__bridge.speeches.length);
   await page.touchscreen.tap(front.x+5,front.y+100);
   assert.deepEqual(await page.evaluate(()=>[__bridge.speeches.length,__bridge.speeches.at(-1)]),[count+1,target],stage);
   if(['spell','dictation'].includes(stage)){
     await page.fill('#vocab-round-spell',target);
     await page.press('#vocab-round-spell','Enter');
   }else if(i<3)await tap('[data-right=true]');
   else await tap('[data-known=yes]');
   await tap('[data-vocab-action=round-next]');
 }
 assert.equal(await page.evaluate(w=>state.reviews['word:'+w].card.reps,target),1);
 console.log('通过 自定义八关联练、逐关空白点读、拼写和听写提交、按词一次排期');
 await page.setViewportSize({width:412,height:915});
}
