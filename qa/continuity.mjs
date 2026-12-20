import assert from 'node:assert/strict';

export default async function continuity(page){
  page.setDefaultTimeout(7000);
  await page.setViewportSize({width:360,height:800});
  const click=sel=>page.locator(sel).first().click();
  const seed=async()=>{
    await page.evaluate(()=>{
      state.book={};state.reviews={};state.wordsRoundsBySource={};delete state.wordsRound;
      state.wordsMode='round';state.wordsRoundStages=['flash'];
      for(const w of ['apple','banana','orange']){
        showWord(w);document.querySelector('.vocab-save').click();closeWord();
      }
      const t=new Date(Date.now()-86400000),card=FSRS.fsrs().next(FSRS.createEmptyCard(t),t,3).card;
      Object.assign(state.reviews['word:orange'],{card,dueAt:Date.now()-60000,interval:0});
      save();go('words',{today:true});
    });
  };
  await seed();
  const mode=page.locator('[data-vocab-select=study-mode]');
  await mode.evaluate(el=>el.scrollIntoView({block:'center'}));
  const y=await page.evaluate(()=>scrollY);
  await mode.selectOption('flash');
  assert(y>100&&Math.abs(await page.evaluate(()=>scrollY)-y)<2,'切换学习模式不应跳顶');
  assert.equal(await page.locator('.vocab-results-count').innerText(),'1 个词');
  await click('[data-vocab-action=all-review]');
  assert.equal(await page.getAttribute('.vocab-review-card','data-word'),'orange');
  assert.match(await page.innerText('.vocab-card-top'),/剩余 1 词/);
  await click('[data-vocab-action=reveal]');await click('[data-rating=good]');
  assert.equal(await page.locator('.vocab-review-card').count(),0);
  assert.equal(await page.evaluate(()=>dailyWordList(1)[0]),'apple');
  console.log('通过 单项到期复习只练到期词、新收藏保留在新词队列、切换模式位置保持');
  for(const [action,skip] of [['remove','apple'],['mark-mastered','apple'],['remove','banana'],['mark-mastered','banana']]){
    await seed();await page.evaluate(()=>{state.reviews['word:orange'].dueAt=Date.now()+3600000;save()});
    await click('[data-vocab-action=filter][data-filter=all]');
    await click('[data-vocab-action=all-review]');
    const current=()=>page.innerText('.vocab-round-question h2');
    assert.equal(await current(),'apple');
    if(skip==='banana'){
      await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
      assert.equal(await current(),skip);
    }
    await click('[data-vocab-action=round-exit]');
    if(action==='remove')await click('[data-vocab-action=remove][data-word='+skip+']');
    else{
      await click('.vocab-row-main[data-word='+skip+']');
      await click('#vocab-modal [data-vocab-action=mark-mastered]');
      await click('.vocab-x');
    }
    await page.reload({waitUntil:'networkidle'});
    await click('#resume-study');
    for(const w of (skip==='apple'?['banana','orange']:['orange'])){
      assert.equal(await current(),w);
      await click('[data-known=yes]');await click('[data-vocab-action=round-next]');
    }
    assert.equal(await page.locator('.vocab-round-done .vocab-round-next-due span').count(),2);
    assert.deepEqual(await page.evaluate(()=>['apple','banana','orange'].map(w=>state.reviews['word:'+w]?.history?.length||0)),skip==='apple'?[0,1,1]:[1,0,1]);
  }
  console.log('通过 自选组中途移除和标记已掌握后重启续学，剩余词逐一作答并独立排期');
  await page.evaluate(()=>{
    state.book=Object.fromEntries(NETEM.slice(0,75).map(word=>['word:'+word,{word,manualSaved:true,addedAt:Date.now(),contexts:[]}]));
    state.reviews={};go('words',{book:true});
  });
  for(const source of ['word-list','library']){
    if(source==='library')await page.evaluate(()=>go('words',{library:true}));
    for(const step of [1,-1]){
      await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
      await click('[data-vocab-action='+source+'-page][data-step="'+step+'"]');
      const top=await page.evaluate(()=>document.querySelector('.vocab-row-main').getBoundingClientRect().top-document.querySelector('.topbar').getBoundingClientRect().bottom);
      assert(top>=0&&top<60,source+' 翻页后首行偏移 '+top);
    }
  }
  await page.setViewportSize({width:412,height:915});
  console.log('通过 生词本和词汇库翻页后直接看到新一页第一行');
}
