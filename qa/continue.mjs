import assert from 'node:assert/strict';
export default async function testContinue(page,shot){
  page.setDefaultTimeout(8000);
  const click=sel=>page.locator(sel).first().click();
  const resume=async()=>{
    await page.reload({waitUntil:'networkidle'});
    await click('#resume-study');
  };
  await page.setViewportSize({width:320,height:650});
  await page.evaluate(()=>{
    state.wordsMode='round';state.wordsNewDaily=3;
    state.wordsRoundStages=['flash'];
    go('words',{newWords:true});
  });
  const first=await page.innerText('.vocab-round-question h2');
  await resume();
  assert.equal(await page.innerText('.vocab-round-question h2'),first);
  await click('[data-known=yes]');
  await resume();
  assert.equal(await page.innerText('.vocab-round-detail h2'),first);
  await click('.study-word-log');
  await click('.vocab-learning-history summary');
  assert.equal(await page.locator('.vocab-learning-history li').count(),1);
  await click('.vocab-x');
  await click('[data-vocab-action=round-next]');
  const next=await page.innerText('.vocab-round-question h2');
  assert.notEqual(next,first);
  assert.equal(await page.evaluate(()=>state.resumeStudy.word),next);
  await page.evaluate(()=>{
    state.wordsMode='flash';
    for(const word of ['education','example','understand']){
      state.book['word:'+word]={word,manualSaved:true,addedAt:Date.now(),contexts:[]};
      state.reviews['word:'+word]={dueAt:0,lapses:0,interval:0};
    }
    go('words',{book:true});
  });
  await click('[data-vocab-action=all-review]');
  const current=()=>page.getAttribute('.vocab-review-card','data-word');
  const a=await current();
  await click('[data-vocab-action=reveal]');
  await click('[data-rating=good]');
  const b=await current();
  assert.notEqual(a,b);
  assert.equal(await page.evaluate(()=>state.resumeStudy.word),b);
  await click('[data-vocab-action=undo]');
  assert.equal(await current(),a);
  assert.equal(await page.evaluate(w=>state.reviews['word:'+w]?.card?.reps||0,a),0);
  await click('[data-vocab-action=reveal]');
  await click('[data-rating=good]');
  await resume();
  assert.equal(await current(),b);
  await click('[data-vocab-action=reveal]');
  await click('[data-rating=again]');
  assert.equal(await page.evaluate(w=>state.reviews['word:'+w].lastGrade,b),1);
  await click('[data-vocab-action=undo]');
  assert.equal(await current(),b);
  assert.equal(await page.evaluate(w=>state.reviews['word:'+w].history?.length||0,b),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:412,height:915});
  console.log('通过 新词首屏、详情和单项练习重启续学，单项撤销还原复习卡和学习历史');
}
