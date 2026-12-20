import assert from 'node:assert/strict';
export default async function storage(page){
 const size=await page.evaluate(()=>{
   for(const w of NETEM){
    state.book['word:'+w]={word:w,meaning:DICT[w][0],autoAdded:true,contexts:[{sentence:'A long example with English and Chinese. 词汇例句。'.repeat(8),source:'2026 · 阅读'}]};
    state.reviews['word:'+w]={card:FSRS.createEmptyCard(),dueAt:Date.now()};
   }
   state.answers['2026-52']='作文内容 · preserve the draft';
   save();return [localStorage.state.slice(0,2),localStorage.state.length];
 });
 assert.equal(size[0],'z:');
 await page.reload({waitUntil:'networkidle',timeout:30000});
 assert(await page.evaluate(()=>Object.keys(state.book).length===5528&&state.answers['2026-52']==='作文内容 · preserve the draft'));
 await page.evaluate(()=>{go('words',{today:true})});
 await page.waitForSelector('.book-plan');
 await page.click('[data-vocab-action=start-review]');
 await page.waitForSelector('.vocab-round-question');
 assert.equal(await page.evaluate(()=>state.wordsRound.words.length),5528);
 console.log('通过 5528 条学习记录及双语语境压缩保存、重载',size[1]);
}
