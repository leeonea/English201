import assert from 'node:assert/strict';
export default async function content(page,shot) {
 const stats=await page.evaluate(()=>{
  const requireOk=(x,reason)=>{if(!x) throw new Error(reason)};
  const outline=new Set(NETEM);
  requireOk(outline.size===5528&&NETEM.filter(w=>w.includes(' ')).length===6,'考纲数量');
  requireOk(NETEM.every(w=>DICT[w][2]&&!FORMS[w])&&Object.keys(DICT).filter(w=>DICT[w][2]).length===5528,'考纲归类');
  requireOk(DICT.it[1].includes('ɪt'),'it 音标');
  let correct=0, disputed=0;
  for(const p of PAPERS) for(const [section,s] of p.sections.entries()){
    if(section>5) continue;
    const year=p.year;
    go('exam',{year,section});
    for(const q of s.questions) state.answers[year+'-'+q.id]=q.answer;
    document.querySelector('[data-action=submit-section]').click();
    for(const q of s.questions) {
      const k=year+'-'+q.id;
      requireOk(state.checked[k]&&(q.disputed?state.wrong[k]===undefined:state.wrong[k]===false),k);
      if(q.disputed) disputed++;else correct++;
      if(!q.disputed)state.answers[k]=q.answer==='A'?'B':'A';
    }
    document.querySelector('[data-action=submit-section]').click();
    for(const q of s.questions) if(!q.disputed)requireOk(state.wrong[year+'-'+q.id]===true,'错答 '+year+'-'+q.id);
  }
  return {correct,disputed};
 });
 assert.deepEqual(stats,{correct:764,disputed:1});
 console.log('通过 大纲标记、音标、764 道双向实际判分与 1 道免判');
 await page.evaluate(()=>{go('home');localStorage.clear()});
 await page.reload({waitUntil:'networkidle'});
 await page.evaluate(()=>{showWord('went')});
 await page.getByLabel('播放当前词形').click();
 await page.getByLabel('播放原形').click();
 assert.deepEqual(await page.evaluate(()=>__bridge.speeches.slice(-2)),['went','go']);
 await page.evaluate(()=>{closeWord();state.wordsMode='flash';go('words',{newWords:true})});
 await page.waitForSelector('.vocab-review-card');
 await shot('review');
 await page.click('[data-vocab-action=reveal]');
 await shot('review-answer');
 assert(await page.evaluate(()=>state.wordsNewBatch.every(w=>NETEM.includes(w))));
 for(const mode of ['meaning','listen','cloze','spell','pick-zh','pick-en','flash']){
  await page.selectOption('[data-vocab-select=mode]',mode);
  if(mode.startsWith('pick-')){
    assert.equal(await page.locator('[data-vocab-action=pick]').count(),4);
    await page.click('[data-vocab-action=pick][data-right=true]');
    await page.waitForSelector('.vocab-answer');
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 console.log('通过 词形及原形发音传参、每日新词和七种训练模式');
 await page.evaluate(()=>{go('home');localStorage.clear()});
 await page.reload({waitUntil:'networkidle'});
}
