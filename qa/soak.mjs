import assert from 'node:assert/strict';

export default async function soak(page){
  page.setDefaultTimeout(10000);
  await page.evaluate(()=>{go('home');localStorage.clear();});
  await page.reload({waitUntil:'networkidle'});
  await page.evaluate(()=>{
    state.wordsNewDaily=10;state.wordsMode='round';
    state.wordsRoundStages=['pick-zh','cloze','flash'];
    go('words',{newWords:true});
  });
  const seen=new Set();
  for(const width of [320,360,320]){
    await page.setViewportSize({width,height:720});
    if(seen.size)await page.click('[data-vocab-action=next-batch]');
    const group=await page.evaluate(()=>state.wordsRound.words.slice());
    assert.equal(group.length,10);
    for(const word of group){assert(!seen.has(word),word);seen.add(word);}
    for(let i=0;i<31;i++){
      const [word,stage]=await page.evaluate(()=>{const r=state.wordsRound;return [r.words[r.index],r.round];});
      await page.locator(stage===0?'[data-right='+(i===1?'false':'true')+']':'[data-known=yes]').first().click();
      assert.equal(await page.locator('.vocab-round-detail h2').innerText(),word);
      if(i===5){
        await page.reload({waitUntil:'networkidle'});
        await page.click('#resume-study');
        assert.equal(await page.locator('.vocab-round-detail h2').innerText(),word);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      await page.click('[data-vocab-action=round-next]');
    }
    await page.waitForSelector('.vocab-round-done');
    const result=await page.evaluate(()=>{
      const r=state.wordsRound;
      return r.words.map(w=>{
        const item=state.reviews['word:'+w];
        return [r.answers['word:'+w].length,item.card.reps,item.history.length,item.lastGrade];
      });
    });
    assert.deepEqual(result,group.map((w,i)=>[3,1,1,i===1?1:3]));
  }
  assert.equal(seen.size,30);
  console.log('通过 候选包连续三组 30 个新词、93 次混合关卡，三次详情重载续学，错词重练后每词仅排期一次');
}
