import assert from 'node:assert/strict';
export default async function relearn(page){
  page.setDefaultTimeout(8000);
  const next=()=>page.click('[data-vocab-action=round-next]');
  const word=await page.evaluate(()=>{
    state.wordsNewDaily=1;state.wordsMode='round';state.wordsRoundStages=['flash','spell'];
    go('words',{newWords:true});return state.wordsNewBatch[0];
  });
  await page.click('[data-known=yes]');await next();
  await page.fill('#vocab-round-spell','xxxxxx');await page.press('#vocab-round-spell','Enter');
  await page.evaluate(()=>{
    const r=state.wordsRound;
    r.date=state.wordsNewBatchDate='2000-01-01';save();
  });
  await page.reload({waitUntil:'networkidle'});
  await page.evaluate(()=>go('words',{newWords:true}));
  assert(await page.locator('.vocab-round-detail').isVisible());
  await next();
  assert.deepEqual(await page.evaluate(w=>{
    const r=state.reviews['word:'+w];
    return [r.card.reps,r.lastMistakes,r.spellMistakes,r.spellDueAt-r.lastReviewed,r.interval];
  },word),[1,0,1,600000,1]);
  await page.evaluate(w=>{
    const r=state.reviews['word:'+w],late=Math.max(r.dueAt,r.spellDueAt)+3*86400000;
    r.spellDueAt=r.dueAt-300000;
    Date.now=()=>late;go('words',{review:true});
  },word);
  await page.fill('#vocab-round-spell',word);await page.press('#vocab-round-spell','Enter');await next();
  assert.deepEqual(await page.evaluate(w=>{
    const r=state.reviews['word:'+w];return [r.card.reps,r.spellDueAt,reviewSchedule().due.length];
  },word),[1,0,1]);
  await page.click('[data-vocab-action=start-review]');
  assert.equal(await page.locator('.vocab-round-question h2').innerText(),word);
  await page.click('[data-known=yes]');await next();
  assert.deepEqual(await page.evaluate(w=>{
    const r=state.reviews['word:'+w];return [r.card.reps,reviewSchedule().due.length,r.dueAt===new Date(r.card.due).getTime()];
  },word),[2,0,true]);
  console.log('通过 单词小组跨日恢复、只拼错不清词义、漏学三日后补拼写与词义分别结算');
}
